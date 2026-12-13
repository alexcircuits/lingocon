import { NextResponse } from "next/server"
import { LLMS_FULL_TXT } from "@/lib/llms"

// Constant text: build it once (GET handlers are dynamic by default since Next 15).
export const dynamic = "force-static"

export async function GET() {
  return new NextResponse(LLMS_FULL_TXT, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  })
}
