export type MacroContext = {
  requesterName: string
  agentName: string
  ticketNumber: number
  workspaceName: string
}

export const MACRO_PLACEHOLDERS = [
  { token: "{{requester.first_name}}", label: "Requester's first name" },
  { token: "{{requester.name}}", label: "Requester's full name" },
  { token: "{{agent.first_name}}", label: "Your first name" },
  { token: "{{ticket.number}}", label: "Ticket number" },
  { token: "{{workspace.name}}", label: "Workspace name" },
] as const

/** Fill {{placeholders}} in a macro body. Unknown tokens are left as-is. */
export function renderMacro(body: string, ctx: MacroContext) {
  const first = (name: string) => name.trim().split(/\s+/)[0] ?? name
  const values: Record<string, string> = {
    "requester.first_name": first(ctx.requesterName),
    "requester.name": ctx.requesterName,
    "agent.first_name": first(ctx.agentName),
    "agent.name": ctx.agentName,
    "ticket.number": String(ctx.ticketNumber),
    "workspace.name": ctx.workspaceName,
  }
  return body.replace(/\{\{\s*([a-z_.]+)\s*\}\}/gi, (match, key: string) =>
    key.toLowerCase() in values ? values[key.toLowerCase()]! : match
  )
}

export const STARTER_MACROS: {
  title: string
  body: string
  setStatus: "PENDING" | "SOLVED" | null
  addTags: string[]
}[] = [
  {
    title: "Ask for more details",
    body: "Hi {{requester.first_name}},\n\nThanks for reaching out. Could you share a screenshot and the exact error message you see? That will help us fix this faster.\n\nThanks,\n{{agent.first_name}}",
    setStatus: "PENDING",
    addTags: ["needs-info"],
  },
  {
    title: "Password reset sent",
    body: "Hi {{requester.first_name}},\n\nI've sent a password reset link to your work email. It expires in 30 minutes. Let me know if it doesn't arrive.\n\n{{agent.first_name}}",
    setStatus: "SOLVED",
    addTags: ["password"],
  },
  {
    title: "Access request approved",
    body: "Hi {{requester.first_name}},\n\nYour access has been approved and should be active within 15 minutes. Sign out and back in if you don't see it.\n\n{{agent.first_name}}",
    setStatus: "SOLVED",
    addTags: ["access"],
  },
  {
    title: "Escalated to specialist team",
    body: "Hi {{requester.first_name}},\n\nI've passed request #{{ticket.number}} to our specialist team. They'll follow up here, usually within one business day.\n\n{{agent.first_name}}",
    setStatus: null,
    addTags: ["escalated"],
  },
]
