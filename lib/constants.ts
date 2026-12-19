import type {
  AiTone,
  Channel,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TicketType,
} from "@/lib/generated/prisma/enums"

export const APP_NAME = "Relay"
export const TRIAL_DAYS = 14

export const STATUS_LABEL: Record<TicketStatus, string> = {
  NEW: "New",
  OPEN: "Open",
  PENDING: "Pending",
  ON_HOLD: "On-hold",
  SOLVED: "Solved",
  CLOSED: "Closed",
}

/** Tailwind classes for the small status pill. */
export const STATUS_STYLE: Record<TicketStatus, string> = {
  NEW: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  OPEN: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
  PENDING: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  ON_HOLD: "bg-zinc-200 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-300",
  SOLVED:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  CLOSED: "bg-zinc-100 text-zinc-500 dark:bg-zinc-500/10 dark:text-zinc-400",
}

export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
  URGENT: "Urgent",
}

export const PRIORITY_STYLE: Record<TicketPriority, string> = {
  LOW: "text-muted-foreground",
  NORMAL: "text-foreground",
  HIGH: "text-orange-600 dark:text-orange-400",
  URGENT: "text-red-600 dark:text-red-400 font-semibold",
}

export const TYPE_LABEL: Record<TicketType, string> = {
  QUESTION: "Question",
  INCIDENT: "Incident",
  PROBLEM: "Problem",
  TASK: "Task",
}

export const CATEGORY_LABEL: Record<TicketCategory, string> = {
  IT: "IT",
  HR: "HR",
  FACILITIES: "Facilities",
  FINANCE: "Finance",
  OTHER: "Other",
}

export const CHANNEL_LABEL: Record<Channel, string> = {
  EMAIL: "Email",
  SLACK: "Slack",
  TEAMS: "Teams",
  WEB: "Web form",
  AI_AGENT: "AI agent",
}

export const TONE_LABEL: Record<AiTone, string> = {
  FRIENDLY: "Friendly",
  PROFESSIONAL: "Professional",
  CONCISE: "Concise",
}

export const TONE_DESCRIPTION: Record<AiTone, string> = {
  FRIENDLY: "Warm and conversational, uses first names",
  PROFESSIONAL: "Polished and neutral, good for regulated teams",
  CONCISE: "Short answers, straight to the steps",
}

export const UNSOLVED_STATUSES: TicketStatus[] = [
  "NEW",
  "OPEN",
  "PENDING",
  "ON_HOLD",
]

export const TICKET_VIEWS = [
  { id: "your-unsolved", label: "Your unsolved tickets", group: "main" },
  { id: "unassigned", label: "Unassigned tickets", group: "main" },
  { id: "ai-resolved", label: "AI agent tickets", group: "main" },
  { id: "software-connection", label: "Software connection tickets", group: "main" },
  { id: "generic-error", label: "Generic error tickets", group: "main" },
  { id: "login-issues", label: "Login issues tickets", group: "main" },
  { id: "negative-sentiment", label: "Negative sentiment tickets", group: "main" },
  { id: "all-unsolved", label: "All unsolved tickets", group: "main" },
  { id: "pending", label: "Pending tickets", group: "main" },
  { id: "recently-solved", label: "Recently solved tickets", group: "main" },
  { id: "all", label: "All tickets", group: "main" },
  { id: "suspended", label: "Suspended tickets", group: "footer" },
  { id: "deleted", label: "Deleted tickets", group: "footer" },
] as const

export type TicketViewId = (typeof TICKET_VIEWS)[number]["id"]

export function isTicketView(value: string | undefined): value is TicketViewId {
  return TICKET_VIEWS.some((v) => v.id === value)
}
