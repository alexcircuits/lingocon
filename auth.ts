/**
 * Auth.js (NextAuth v5) configuration for LingoCon.
 *
 * - Production: GitHub + Google OAuth and email/password credentials; JWT sessions; Prisma adapter.
 * - Local: set `DEV_MODE="true"` to skip OAuth setup — `auth()` returns a synthetic session for the
 *   fixture user in `lib/constants/dev-user.ts` (see `lib/dev-auth.ts` and `docs/DEVELOPMENT.md`).
 *
 * Route surface: `app/api/auth/[...nextauth]/route.ts` re-exports `handlers`.
 */
import NextAuth, { CredentialsSignin } from "next-auth"
import type { Session, User } from "next-auth"
import type { JWT } from "next-auth/jwt"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import GitHub from "next-auth/providers/github"
import Google from "next-auth/providers/google"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { getDevUserId } from "@/lib/dev-auth"
import { PHASE_PRODUCTION_BUILD } from "next/constants"
import { rateLimit } from "@/lib/rate-limit"
import { clientIpFromHeaders, normalizeEmail } from "@/lib/request-ip"
import { isUserSuspended } from "@/lib/suspension"

/**
 * Reaches the login form as `signIn(...).code`. Auth.js v5 reports any other thrown
 * error as a generic "Configuration" failure, so a plain `Error("EMAIL_NOT_VERIFIED")`
 * never told the form to send the user to /verify-email.
 */
class EmailNotVerifiedError extends CredentialsSignin {
  code = "email_not_verified"
}

// `next build` sets NODE_ENV=production while still reading local `.env` (often with DEV_MODE). Skip
// the guard only for that phase; `next start` / hosting must never run with DEV_MODE enabled.
if (
  process.env.NODE_ENV === "production" &&
  process.env.DEV_MODE === "true" &&
  process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD
) {
  throw new Error(
    'DEV_MODE must not be "true" in production — it bypasses real authentication.'
  )
}

const isDevMode = process.env.DEV_MODE === "true"

/**
 * Synthetic session when `DEV_MODE` is enabled.
 * Reuses `getDevUserId()` so we do not run a duplicate find/create path on every request.
 */
async function devAuth() {
  if (!isDevMode) return null

  try {
    const id = await getDevUserId()
    const devUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, image: true },
    })

    if (!devUser) {
      console.error("[devAuth] Dev user row missing after getDevUserId(); check the database.")
      return null
    }

    return {
      user: {
        id: devUser.id,
        email: devUser.email,
        name: devUser.name,
        image: devUser.image,
      },
      expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    }
  } catch (error) {
    console.error("[devAuth] Failed to resolve dev session:", error)
    return null
  }
}

export const nextAuthConfig = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" as const },
  // Auth.js refuses to serve `/api/auth/*` without a secret. DEV_MODE (never allowed in production,
  // see the guard above) falls back to a fixed local-only value so a fresh `.env.example` works.
  secret: process.env.AUTH_SECRET ?? (isDevMode ? "lingocon-dev-mode-local-only-secret" : undefined),
  // Do not set `allowDangerousEmailAccountLinking` on a provider. OAuth sign-ins are matched by
  // provider account, never by email, and changing an account's email (app/actions/email-change.ts)
  // relies on that: otherwise whoever controls a mailbox could sign in to the account using it.
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials?.password) return null
        const email = normalizeEmail(String(credentials.email))

        // Brute-force guard: per client IP and per account.
        const ip = clientIpFromHeaders(request.headers)
        if (
          !rateLimit(`login:ip:${ip}`, 30, 15 * 60_000).ok ||
          !rateLimit(`login:email:${email}`, 10, 15 * 60_000).ok
        ) {
          return null
        }

        // Emails were stored as typed; match case-insensitively.
        const user = await prisma.user.findFirst({
          where: { email: { equals: email, mode: "insensitive" } },
        })

        if (!user || !user.password) return null

        const isPasswordValid = await bcrypt.compare(
          credentials.password as string,
          user.password
        )

        if (!isPasswordValid) return null

        // Suspended accounts get no new session (getUserId also ignores existing ones).
        // Checked after the password so suspension is not revealed to a guesser.
        if (user.isSuspended) return null

        if (!user.emailVerified) {
          throw new EmailNotVerifiedError()
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          termsAcceptedVersion: user.termsAcceptedVersion,
        }
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    jwt: async ({ token, user, trigger }: { token: JWT; user?: User | null; trigger?: string }) => {
      if (user?.id) {
        token.id = user.id
        token.name = user.name
        token.image = user.image
        // OAuth users come from the adapter (the whole row); password users from authorize().
        token.termsVersion = user.termsAcceptedVersion ?? null
      }
      
      // Re-fetch from DB when session is updated (e.g. after profile edit)
      if (trigger === "update" && token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { name: true, image: true, email: true, termsAcceptedVersion: true },
        })
        if (dbUser) {
          token.name = dbUser.name
          token.image = dbUser.image
          // Auth.js builds session.user.email from `token.email` (set at sign-in): keep it in
          // step after a confirmed email change.
          token.email = dbUser.email
          // Auth.js builds session.user.image from `picture` (set at sign-in): keep it in step.
          token.picture = dbUser.image
          token.termsVersion = dbUser.termsAcceptedVersion
        }
      }
      return token
    },
    session: async ({
      session,
      token,
    }: {
      session: Session
      token: JWT
    }) => {
      // `token.id` is only set after sign-in; guard avoids assigning `undefined` to `session.user.id`.
      const userId = token.id
      if (session.user && userId) {
        session.user.id = userId as string
        if (token.name) session.user.name = token.name as string
        // A removed avatar is null and must clear the picture; tokens without `image` keep theirs.
        if (token.image !== undefined) session.user.image = token.image as string | null
        // Sessions issued before the field existed have no value: unknown, not "never accepted".
        if (token.termsVersion !== undefined) session.user.termsVersion = token.termsVersion
      }
      return session
    },
  },
}

// `unstable_update` re-issues the session cookie server-side (the jwt "update" trigger
// re-reads name, image and email), e.g. right after a profile save or an email change.
export const { handlers, signIn, signOut, auth: nextAuth, unstable_update } = NextAuth(nextAuthConfig)

/**
 * The session for server code. A suspended account's still-valid session cookie counts
 * as signed out here, so every page, layout and action that reads `auth()` (not only
 * those using `getUserId()`) stops serving it the moment the account is suspended.
 */
export async function auth() {
  if (isDevMode) {
    return await devAuth()
  }
  const session = await nextAuth()
  if (session?.user?.id && (await isUserSuspended(session.user.id))) return null
  return session
}
