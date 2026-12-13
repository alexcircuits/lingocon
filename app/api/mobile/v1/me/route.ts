import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { HttpError, mobileRoute } from "@/lib/mobile-api"

export const dynamic = "force-dynamic"

/** GET /api/mobile/v1/me — the signed-in user. */
export const GET = mobileRoute(async ({ userId }) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, image: true },
  })
  if (!user) throw new HttpError(404, "User not found")
  return NextResponse.json({ user })
})
