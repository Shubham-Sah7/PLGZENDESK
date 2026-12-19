import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server"
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"

const isProtectedRoute = createRouteMatcher(["/agent(.*)", "/onboarding(.*)"])

const isProduction = process.env.NODE_ENV === "production"
// In development Clerk runs in keyless mode, so a missing key is fine there.
const clerkReady =
  !isProduction || Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)
const databaseReady = !isProduction || Boolean(process.env.DATABASE_URL)

const withClerk = clerkMiddleware(async (auth, req) => {
  if (!isProtectedRoute(req)) return

  if (!databaseReady) return setupPage(["DATABASE_URL"])

  const { userId } = await auth()
  if (!userId) {
    const signInUrl = new URL("/sign-in", req.url)
    signInUrl.searchParams.set(
      "redirect_url",
      `${req.nextUrl.pathname}${req.nextUrl.search}`
    )
    return NextResponse.redirect(signInUrl)
  }
})

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl

  // The case study is a static page: it never needs sign-in.
  if (pathname === "/case-study" || pathname.startsWith("/case-study/")) {
    return NextResponse.next()
  }

  if (!clerkReady) {
    // Without sign-in keys, send visitors to the case study instead of an error.
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/case-study", req.url))
    }
    const missing = ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"]
    if (!databaseReady) missing.push("DATABASE_URL")
    return setupPage(missing)
  }

  return withClerk(req, event)
}

/** A plain page that explains what's missing, instead of a 500 error. */
function setupPage(missing: string[]) {
  const items = missing.map((name) => `<li><code>${name}</code></li>`).join("")
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relay · Setup needed</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fefbf4;color:#18181b;font:14px/1.6 ui-sans-serif,system-ui,sans-serif}main{max-width:440px;padding:32px;background:#fff;border:1px solid #e8e4da}h1{font:400 22px/1.3 Georgia,serif;margin:0 0 8px}p{color:#52525c;margin:0 0 12px}ul{margin:0 0 16px;padding-left:18px}code{font-size:12.5px}a{display:inline-block;background:#09090b;color:#fff;padding:8px 12px;text-decoration:none;font-size:13px}</style></head><body><main><h1>The prototype isn't connected yet</h1><p>This deployment is missing these settings in Vercel → Settings → Environment Variables:</p><ul>${items}</ul><p>Add them, then redeploy. The case study works in the meantime.</p><a href="/case-study">Read the case study →</a></main></body></html>`
  return new NextResponse(html, {
    status: 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  })
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for Clerk's auto-proxy path
    "/__clerk/(.*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
}
