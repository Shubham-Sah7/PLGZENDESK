import { cn } from "@/lib/utils"

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7", className)}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path
        d="M10 22V10h6.5a4 4 0 0 1 0 8H13m3.5 0L22 22"
        fill="none"
        className="stroke-primary-foreground"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Workspace mark used inside the agent workspace of this concept prototype.
 * Not affiliated with or endorsed by Zendesk. Public-facing auth pages keep
 * the Relay logo.
 */
export function WorkspaceMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 24"
      role="img"
      aria-label="Support workspace (concept prototype)"
      className={cn("h-5 w-auto text-[#2f3941] dark:text-white", className)}
    >
      <title>Concept prototype, not affiliated with Zendesk</title>
      <path d="M1 2h14a7 7 0 0 1-14 0Z" fill="currentColor" />
      <path d="M17 2h14L17 20Z" fill="currentColor" />
      <path d="M15 4v18H1Z" fill="currentColor" />
      <path d="M17 22a7 7 0 0 1 14 0Z" fill="currentColor" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-lg font-semibold tracking-tight",
        className
      )}
    >
      <LogoMark />
      Relay
    </span>
  )
}
