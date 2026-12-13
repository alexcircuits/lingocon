/**
 * Shared plumbing for the mobile app API (`/api/mobile/v1/*`): bearer-token auth (ExtensionTokens
 * of kind "mobile" only; the browser extension's tokens stay read-only) and mapping of service errors to HTTP statuses.
 * Writes go through the same services as the studio's Server Actions, so validation and
 * permission checks are identical.
 */
import { NextRequest, NextResponse } from "next/server"
import { AppError } from "@/lib/errors"
import { StaleRevisionError } from "@/lib/services/document-revision"
import { canEditLanguage, canViewLanguage } from "@/lib/auth-helpers"
import { extractBearer, validateExtensionToken } from "@/lib/services/extension-token"

export type RouteContext<P> = { params: Promise<P> }

type Handler<P> = (args: { request: NextRequest; userId: string; params: P }) => Promise<Response>

export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message)
  }
}

export function mobileRoute<P = Record<string, never>>(handler: Handler<P>) {
  return async (request: NextRequest, context: RouteContext<P>) => {
    const raw = extractBearer(request.headers.get("Authorization"))
    const userId = raw ? await validateExtensionToken(raw, "mobile") : null
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    try {
      const params = (await context?.params) ?? ({} as P)
      return await handler({ request, userId, params })
    } catch (error) {
      return toErrorResponse(error)
    }
  }
}

export function toErrorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status })
  }
  if (error instanceof StaleRevisionError) {
    return NextResponse.json({ error: error.message, code: "STALE_REVISION" }, { status: 409 })
  }
  if (error instanceof AppError) {
    const status =
      error.code === "UNAUTHORIZED" ? 403
      : error.code === "NOT_FOUND" ? 404
      : error.code === "CONFLICT" ? 409
      : 400
    return NextResponse.json({ error: error.message, code: error.code }, { status })
  }
  if ((error as { name?: string })?.name === "ZodError") {
    const issues = (error as { issues?: { message: string; path?: unknown[] }[] }).issues ?? []
    return NextResponse.json(
      { error: issues[0]?.message || "Validation failed", code: "VALIDATION_ERROR" },
      { status: 400 }
    )
  }
  const code = (error as { code?: unknown } | null)?.code
  if (code === "P2002") return NextResponse.json({ error: "That already exists", code: "CONFLICT" }, { status: 409 })
  if (code === "P2025") return NextResponse.json({ error: "Not found", code: "NOT_FOUND" }, { status: 404 })
  console.error("[mobile-api]", error)
  return NextResponse.json({ error: "Internal error" }, { status: 500 })
}

/** Private languages are visible to owner and collaborators only; 404 hides their existence. */
export async function assertCanView(languageId: string, userId: string) {
  if (!(await canViewLanguage(languageId, userId))) throw new HttpError(404, "Language not found")
}

export async function canEdit(languageId: string, userId: string) {
  return canEditLanguage(languageId, userId)
}

export async function readJson(request: NextRequest): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Expected a JSON object body")
  }
  return body as Record<string, unknown>
}

export function pageParams(request: NextRequest, defaultSize = 50, maxSize = 200) {
  const sp = request.nextUrl.searchParams
  const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1)
  const size = Math.min(maxSize, Math.max(1, parseInt(sp.get("pageSize") ?? String(defaultSize), 10) || defaultSize))
  return { page, size, skip: (page - 1) * size }
}
