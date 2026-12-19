import type { TicketCategory, TicketPriority } from "@/lib/generated/prisma/enums"

/**
 * Action Flows: a trigger (phrases an employee might say) followed by an
 * ordered list of steps that the AI agent runs in a conversation.
 */

export const STEP_TYPES = [
  "MESSAGE",
  "ASK",
  "LOOKUP",
  "APPROVAL",
  "CREATE_TICKET",
  "NOTIFY",
] as const

export type StepType = (typeof STEP_TYPES)[number]

export type FlowStep =
  | { id: string; type: "MESSAGE"; text: string }
  | { id: string; type: "ASK"; question: string; field: string; options: string[] }
  | { id: string; type: "LOOKUP"; system: string; action: string }
  | { id: string; type: "APPROVAL"; approver: string; reason: string }
  | { id: string; type: "CREATE_TICKET"; subject: string; priority: TicketPriority }
  | { id: string; type: "NOTIFY"; channel: "SLACK" | "TEAMS"; target: string; text: string }

export const STEP_META: Record<StepType, { label: string; description: string }> = {
  MESSAGE: { label: "Send message", description: "Reply to the employee with a message" },
  ASK: { label: "Ask a question", description: "Collect a detail and save it to a field" },
  LOOKUP: { label: "Look up / update a system", description: "Call a connected system like Okta or Workday" },
  APPROVAL: { label: "Request approval", description: "Pause until a manager or admin approves" },
  CREATE_TICKET: { label: "Create ticket", description: "Hand off to the service team with full context" },
  NOTIFY: { label: "Notify a channel", description: "Post an update to Slack or Microsoft Teams" },
}

export const LOOKUP_SYSTEMS = ["Okta", "Google Workspace", "Microsoft Entra ID", "Workday", "BambooHR", "Jira"]
export const APPROVERS = ["Requester's manager", "IT admin", "HR business partner", "Finance"]

export function newStepId() {
  return Math.random().toString(36).slice(2, 10)
}

export function createStep(type: StepType): FlowStep {
  const id = newStepId()
  switch (type) {
    case "MESSAGE":
      return { id, type, text: "" }
    case "ASK":
      return { id, type, question: "", field: "", options: [] }
    case "LOOKUP":
      return { id, type, system: LOOKUP_SYSTEMS[0]!, action: "" }
    case "APPROVAL":
      return { id, type, approver: APPROVERS[0]!, reason: "" }
    case "CREATE_TICKET":
      return { id, type, subject: "", priority: "NORMAL" }
    case "NOTIFY":
      return { id, type, channel: "SLACK", target: "#it-help", text: "" }
  }
}

const str = (v: unknown, fallback = "") => (typeof v === "string" ? v.slice(0, 2000) : fallback)

/** Validates untrusted JSON (from the DB or a form) into a list of steps. */
export function parseSteps(value: unknown): FlowStep[] {
  if (!Array.isArray(value)) return []
  const steps: FlowStep[] = []
  for (const raw of value.slice(0, 30)) {
    if (!raw || typeof raw !== "object") continue
    const r = raw as Record<string, unknown>
    const id = str(r.id) || newStepId()
    switch (r.type) {
      case "MESSAGE":
        steps.push({ id, type: "MESSAGE", text: str(r.text) })
        break
      case "ASK":
        steps.push({
          id,
          type: "ASK",
          question: str(r.question),
          field: str(r.field),
          options: Array.isArray(r.options) ? r.options.map((o) => str(o)).filter(Boolean).slice(0, 8) : [],
        })
        break
      case "LOOKUP":
        steps.push({ id, type: "LOOKUP", system: str(r.system, LOOKUP_SYSTEMS[0]), action: str(r.action) })
        break
      case "APPROVAL":
        steps.push({ id, type: "APPROVAL", approver: str(r.approver, APPROVERS[0]), reason: str(r.reason) })
        break
      case "CREATE_TICKET": {
        const p = r.priority
        const priority: TicketPriority =
          p === "LOW" || p === "HIGH" || p === "URGENT" ? p : "NORMAL"
        steps.push({ id, type: "CREATE_TICKET", subject: str(r.subject), priority })
        break
      }
      case "NOTIFY":
        steps.push({
          id,
          type: "NOTIFY",
          channel: r.channel === "TEAMS" ? "TEAMS" : "SLACK",
          target: str(r.target, "#it-help"),
          text: str(r.text),
        })
        break
    }
  }
  return steps
}

/** Returns a list of human-readable problems, empty when the flow can go live. */
export function validateFlow(flow: { name: string; triggers: string[]; steps: FlowStep[] }) {
  const problems: string[] = []
  if (!flow.name.trim()) problems.push("Give the flow a name.")
  if (flow.triggers.filter((t) => t.trim()).length === 0)
    problems.push("Add at least one trigger phrase so the AI agent knows when to run it.")
  if (flow.steps.length === 0) problems.push("Add at least one step.")
  flow.steps.forEach((s, i) => {
    const n = i + 1
    if (s.type === "MESSAGE" && !s.text.trim()) problems.push(`Step ${n}: the message is empty.`)
    if (s.type === "ASK" && !s.question.trim()) problems.push(`Step ${n}: write the question to ask.`)
    if (s.type === "ASK" && !s.field.trim()) problems.push(`Step ${n}: name the field to save the answer to.`)
    if (s.type === "LOOKUP" && !s.action.trim()) problems.push(`Step ${n}: describe what to do in ${s.system}.`)
    if (s.type === "CREATE_TICKET" && !s.subject.trim()) problems.push(`Step ${n}: add a ticket subject.`)
    if (s.type === "NOTIFY" && !s.target.trim()) problems.push(`Step ${n}: choose a channel to notify.`)
  })
  return problems
}

/** Replaces {{field}} placeholders with collected answers. */
export function fillTemplate(text: string, fields: Record<string, string>) {
  return text.replace(/\{\{\s*([\w-]+)\s*\}\}/g, (_, key: string) => fields[key] ?? `{{${key}}}`)
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

export type FlowTemplate = {
  key: string
  name: string
  description: string
  category: TicketCategory
  triggers: string[]
  steps: DistributiveOmit<FlowStep, "id">[]
}

export const FLOW_TEMPLATES: FlowTemplate[] = [
  {
    key: "password-reset",
    name: "Reset a password",
    description: "Verify the employee and send a reset link without involving IT.",
    category: "IT",
    triggers: ["reset my password", "forgot password", "locked out", "can't log in"],
    steps: [
      { type: "ASK", question: "Which account do you need to reset?", field: "account", options: ["Okta", "Google Workspace", "VPN"] },
      { type: "LOOKUP", system: "Okta", action: "Send a password reset link to the employee's verified email" },
      { type: "MESSAGE", text: "Done! I sent a reset link for {{account}} to your work email. It expires in 30 minutes." },
    ],
  },
  {
    key: "software-access",
    name: "Request software access",
    description: "Collect the app and reason, get manager approval, then provision.",
    category: "IT",
    triggers: ["need access to", "request access", "install software", "get a license"],
    steps: [
      { type: "ASK", question: "Which app do you need access to?", field: "app", options: ["Figma", "Jira", "Salesforce", "Tableau"] },
      { type: "ASK", question: "What will you use it for?", field: "reason", options: [] },
      { type: "APPROVAL", approver: "Requester's manager", reason: "Access to {{app}}: {{reason}}" },
      { type: "LOOKUP", system: "Okta", action: "Assign the {{app}} app to the employee" },
      { type: "MESSAGE", text: "You now have access to {{app}}. It can take up to 10 minutes to appear in your Okta dashboard." },
    ],
  },
  {
    key: "leave-balance",
    name: "Check leave balance",
    description: "Answer PTO questions instantly from the HR system.",
    category: "HR",
    triggers: ["leave balance", "how many vacation days", "pto balance", "days off left"],
    steps: [
      { type: "LOOKUP", system: "Workday", action: "Fetch the employee's current leave balance" },
      { type: "MESSAGE", text: "You have 12 days of paid leave and 3 sick days remaining this year. Want me to help you request time off?" },
    ],
  },
  {
    key: "new-hire",
    name: "New hire equipment",
    description: "Gather laptop preferences for a new hire and open a task for IT.",
    category: "IT",
    triggers: ["new hire", "new joiner laptop", "onboard a new employee", "equipment for new starter"],
    steps: [
      { type: "ASK", question: "What's the new hire's name?", field: "new_hire", options: [] },
      { type: "ASK", question: "Which laptop do they need?", field: "laptop", options: ["MacBook Pro 14\"", "MacBook Air", "ThinkPad X1"] },
      { type: "CREATE_TICKET", subject: "Prepare {{laptop}} for {{new_hire}}", priority: "HIGH" },
      { type: "NOTIFY", channel: "SLACK", target: "#it-onboarding", text: "New hire setup requested for {{new_hire}} ({{laptop}})" },
      { type: "MESSAGE", text: "Thanks! IT will have the {{laptop}} ready for {{new_hire}} on day one." },
    ],
  },
]

export function stepsFromTemplate(template: FlowTemplate): FlowStep[] {
  return parseSteps(template.steps.map((s) => ({ ...s, id: newStepId() })))
}
