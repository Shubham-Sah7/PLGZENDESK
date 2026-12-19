import { prisma } from "@/lib/prisma"
import { getCurrentAgent } from "@/lib/session"

// Types a browser may render inline. Everything else downloads, so an
// uploaded HTML or SVG file can never run script on this origin.
const INLINE = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "application/pdf",
  "text/plain",
])

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const agent = await getCurrentAgent()
  if (!agent) return new Response("Not found", { status: 404 })
  const { id } = await ctx.params

  const file = await prisma.attachment.findFirst({
    where: { id, message: { ticket: { workspaceId: agent.workspaceId } } },
  })
  if (!file) return new Response("Not found", { status: 404 })

  const inline = INLINE.has(file.contentType)
  const safeName = file.filename.replace(/["\\\r\n]/g, "_")
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": inline ? file.contentType : "application/octet-stream",
      "Content-Length": String(file.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy":
        "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "Cache-Control": "private, max-age=3600",
    },
  })
}
