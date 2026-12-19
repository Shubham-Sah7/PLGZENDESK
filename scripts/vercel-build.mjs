// Build used by Vercel: generate the Prisma client, apply migrations when a
// database is configured, then build Next.js.
import { execSync } from "node:child_process"

const run = (cmd) => execSync(cmd, { stdio: "inherit" })

run("prisma generate")

if (process.env.DATABASE_URL) {
  run("prisma migrate deploy")
} else {
  console.warn(
    "\n⚠ DATABASE_URL is not set: skipping database migrations.\n" +
      "  The case study works, but the app needs a database. Add Neon under\n" +
      "  Vercel → Storage, then redeploy.\n"
  )
}

run("next build")
