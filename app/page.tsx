import { redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"

/**
 * No marketing site: the root goes straight into the product.
 * Signed-in users land in their workspace (the agent layout sends new users
 * to onboarding); everyone else goes to sign in.
 */
export default async function RootPage() {
  const { userId } = await auth()
  redirect(userId ? "/agent/home" : "/sign-in")
}
