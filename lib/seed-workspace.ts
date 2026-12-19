import "server-only"

import { subDays, subHours, subMinutes } from "date-fns"

import { prisma } from "@/lib/prisma"
import { FLOW_TEMPLATES, stepsFromTemplate } from "@/lib/flows"
import { STARTER_MACROS } from "@/lib/macros"
import type {
  AiTone,
  Channel,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TicketType,
  UseCase,
} from "@/lib/generated/prisma/enums"

const TEAMMATES = [
  { name: "Priya Nair", email: "priya.nair" },
  { name: "Marcus Lee", email: "marcus.lee" },
  { name: "Elena Rossi", email: "elena.rossi" },
]

const EMPLOYEES = [
  {
    name: "Aarav Mehta",
    email: "aarav.mehta",
    department: "Engineering",
    title: "Backend Engineer",
    location: "Pune",
  },
  {
    name: "Sofia Martins",
    email: "sofia.martins",
    department: "Design",
    title: "Product Designer",
    location: "Lisbon",
  },
  {
    name: "Daniel Okafor",
    email: "daniel.okafor",
    department: "Sales",
    title: "Account Executive",
    location: "London",
  },
  {
    name: "Mei Chen",
    email: "mei.chen",
    department: "Finance",
    title: "FP&A Analyst",
    location: "Singapore",
  },
  {
    name: "Lucas Silva",
    email: "lucas.silva",
    department: "Marketing",
    title: "Growth Marketer",
    location: "São Paulo",
  },
  {
    name: "Hannah Weber",
    email: "hannah.weber",
    department: "People",
    title: "Recruiter",
    location: "Berlin",
  },
  {
    name: "Rohan Kulkarni",
    email: "rohan.kulkarni",
    department: "Engineering",
    title: "Engineering Manager",
    location: "Pune",
  },
  {
    name: "Grace Kim",
    email: "grace.kim",
    department: "Customer Success",
    title: "CSM",
    location: "Seoul",
  },
  {
    name: "Omar Haddad",
    email: "omar.haddad",
    department: "Legal",
    title: "Counsel",
    location: "Dubai",
  },
  {
    name: "Isla Thompson",
    email: "isla.thompson",
    department: "Operations",
    title: "Office Manager",
    location: "Sydney",
  },
]

type ArticleSeed = { title: string; category: TicketCategory; body: string }

const IT_ARTICLES: ArticleSeed[] = [
  {
    title: "How to connect to the VPN",
    category: "IT",
    body: 'Open the GlobalProtect app from your menu bar and sign in with your Okta credentials. Choose the gateway closest to you (for example "India West" or "EU Central"). If the VPN keeps disconnecting, quit the app, restart your laptop and try again. Still stuck? Reply to this ticket with a screenshot of the error.',
  },
  {
    title: "Reset your Okta password",
    category: "IT",
    body: 'Go to the Okta sign-in page and select "Forgot password". Enter your work email and follow the reset link sent to your inbox. The link expires in 30 minutes. If your account is locked after too many attempts, wait 15 minutes or ask the AI agent to unlock it for you.',
  },
  {
    title: "Setting up a new laptop",
    category: "IT",
    body: "Power on the laptop and connect to office Wi-Fi. Sign in with your Okta account; device management will install Slack, Chrome, Zoom and security tools automatically within about 20 minutes. Keep the laptop plugged in and don't close the lid until setup finishes.",
  },
  {
    title: "Printer and Wi-Fi troubleshooting",
    category: "FACILITIES",
    body: 'Connect to the "Corp-Secure" Wi-Fi network using your Okta credentials. Printers appear automatically once you\'re on the network: choose "Follow-Me Print" and release your job at any printer with your badge. If a printer shows offline, try another floor and let Facilities know.',
  },
  {
    title: "Requesting new software",
    category: "IT",
    body: "Most approved apps (Figma, Jira, Notion, Tableau) can be requested from the AI agent in Slack or Teams. Your manager gets an approval request, and once approved the app appears in your Okta dashboard within 10 minutes. For apps not on the approved list, IT security will review the request within 3 business days.",
  },
]

const HR_ARTICLES: ArticleSeed[] = [
  {
    title: "Leave and time-off policy",
    category: "HR",
    body: "Full-time employees receive 24 days of paid leave per year plus local public holidays. Request time off in Workday at least two weeks ahead for anything longer than three days. Unused leave carries over up to 5 days into the next year. Sick leave doesn't require advance notice; just let your manager know.",
  },
  {
    title: "Payroll dates and payslips",
    category: "FINANCE",
    body: "Salaries are paid on the last working day of every month. Payslips are available in Workday under Pay > Payslips two days before payday. If your payslip looks wrong, raise a ticket before the 5th of the following month so payroll can correct it in the next cycle.",
  },
  {
    title: "Submitting expenses",
    category: "FINANCE",
    body: "Submit expenses in Expensify within 30 days of purchase. Attach a receipt for anything over $25. Meals while travelling are covered up to the daily per diem for that city. Reimbursements are paid with the next payroll after your manager approves them.",
  },
  {
    title: "Health insurance and benefits enrollment",
    category: "HR",
    body: "You can enroll in or change your health plan during the first 30 days after joining, during open enrollment each November, or within 30 days of a life event such as marriage or a new child. Compare plans and add dependents in Workday under Benefits.",
  },
  {
    title: "Updating your personal details",
    category: "HR",
    body: "Update your address, bank details, emergency contacts and preferred name in Workday under Personal Information. Changes to bank details take effect from the next payroll cycle if submitted before the 20th of the month.",
  },
]

type TicketSeed = {
  subject: string
  category: TicketCategory
  type: TicketType
  priority: TicketPriority
  status: TicketStatus
  channel: Channel
  tags: string[]
  employee: number
  assignee: "me" | number | null
  ageHours: number
  aiResolved?: boolean
  conversation: {
    from: "requester" | "agent" | "ai" | "note"
    body: string
    afterMinutes: number
  }[]
}

const IT_TICKETS: TicketSeed[] = [
  {
    subject: "VPN keeps disconnecting every few minutes",
    category: "IT",
    type: "INCIDENT",
    priority: "HIGH",
    status: "OPEN",
    channel: "SLACK",
    tags: ["vpn", "network"],
    employee: 0,
    assignee: "me",
    ageHours: 3,
    conversation: [
      {
        from: "requester",
        body: "Hey, my VPN drops every 5 minutes or so since this morning. I'm working from home and can't reach the staging servers. Is something down?",
        afterMinutes: 0,
      },
      {
        from: "ai",
        body: "Sorry about that! I couldn't fix this automatically, so I've passed it to the IT team with your details. Someone will reply here shortly.",
        afterMinutes: 1,
      },
    ],
  },
  {
    subject: "Need Figma editor access for the onboarding redesign",
    category: "IT",
    type: "TASK",
    priority: "NORMAL",
    status: "NEW",
    channel: "TEAMS",
    tags: ["access-request", "figma"],
    employee: 1,
    assignee: null,
    ageHours: 1,
    conversation: [
      {
        from: "requester",
        body: "Hi! I've joined the onboarding squad and need an editor seat in Figma. My manager Rohan already said yes.",
        afterMinutes: 0,
      },
    ],
  },
  {
    subject: "Laptop won't boot after macOS update",
    category: "IT",
    type: "INCIDENT",
    priority: "URGENT",
    status: "OPEN",
    channel: "EMAIL",
    tags: ["hardware", "macos"],
    employee: 2,
    assignee: "me",
    ageHours: 6,
    conversation: [
      {
        from: "requester",
        body: "My MacBook installed an update overnight and now it's stuck on the Apple logo. I have a client demo at 3pm. Please help!",
        afterMinutes: 0,
      },
      {
        from: "agent",
        body: "Hi Daniel, sorry to hear that. Can you hold the power button for 10 seconds, then press it again while holding Shift? That boots into safe mode.",
        afterMinutes: 20,
      },
      {
        from: "requester",
        body: "Tried it, same thing. Still stuck.",
        afterMinutes: 45,
      },
      {
        from: "note",
        body: "If safe mode fails, we have a loaner MacBook Air at the London desk. Checking with Isla.",
        afterMinutes: 50,
      },
    ],
  },
  {
    subject: "Locked out of Okta after password change",
    category: "IT",
    type: "QUESTION",
    priority: "NORMAL",
    status: "SOLVED",
    channel: "SLACK",
    tags: ["okta", "password"],
    employee: 3,
    assignee: null,
    ageHours: 26,
    aiResolved: true,
    conversation: [
      {
        from: "requester",
        body: "I changed my password and now Okta says my account is locked",
        afterMinutes: 0,
      },
      {
        from: "ai",
        body: "I've unlocked your Okta account and sent a fresh reset link to your work email. It expires in 30 minutes.",
        afterMinutes: 1,
      },
      { from: "requester", body: "That worked, thanks!", afterMinutes: 6 },
    ],
  },
  {
    subject: "Printer on 4th floor shows offline",
    category: "FACILITIES",
    type: "PROBLEM",
    priority: "LOW",
    status: "PENDING",
    channel: "WEB",
    tags: ["printer"],
    employee: 9,
    assignee: 0,
    ageHours: 30,
    conversation: [
      {
        from: "requester",
        body: "The printer near the kitchen on floor 4 has said offline since Monday.",
        afterMinutes: 0,
      },
      {
        from: "agent",
        body: "Thanks Isla. Could you check whether the network cable at the back is plugged in, and send me a photo of the status screen?",
        afterMinutes: 90,
      },
    ],
  },
  {
    subject: "Request: second monitor for home office",
    category: "IT",
    type: "TASK",
    priority: "LOW",
    status: "ON_HOLD",
    channel: "EMAIL",
    tags: ["hardware", "procurement"],
    employee: 4,
    assignee: 1,
    ageHours: 72,
    conversation: [
      {
        from: "requester",
        body: "Could I get a second monitor shipped to my home? I'm full-time remote.",
        afterMinutes: 0,
      },
      {
        from: "agent",
        body: "Approved! We're waiting on stock from the vendor; I'll update you when it ships.",
        afterMinutes: 240,
      },
    ],
  },
  {
    subject: "Jira is extremely slow for the whole team",
    category: "IT",
    type: "PROBLEM",
    priority: "HIGH",
    status: "NEW",
    channel: "SLACK",
    tags: ["jira", "performance"],
    employee: 6,
    assignee: null,
    ageHours: 0.5,
    conversation: [
      {
        from: "requester",
        body: "Jira boards are taking 20+ seconds to load for everyone in engineering. Sprint planning is in an hour.",
        afterMinutes: 0,
      },
    ],
  },
  {
    subject: "How do I set up email on my phone?",
    category: "IT",
    type: "QUESTION",
    priority: "NORMAL",
    status: "SOLVED",
    channel: "TEAMS",
    tags: ["mobile"],
    employee: 7,
    assignee: 2,
    ageHours: 50,
    conversation: [
      {
        from: "requester",
        body: "What's the right way to get work email on my iPhone?",
        afterMinutes: 0,
      },
      {
        from: "agent",
        body: "Install the Okta Verify app first, then the Gmail app, and sign in with your work account. Security policies apply automatically.",
        afterMinutes: 35,
      },
      { from: "requester", body: "All set, thank you!", afterMinutes: 60 },
    ],
  },
  {
    subject: "Wi-Fi password for visitors?",
    category: "FACILITIES",
    type: "QUESTION",
    priority: "LOW",
    status: "SOLVED",
    channel: "SLACK",
    tags: ["wifi"],
    employee: 8,
    assignee: null,
    ageHours: 100,
    aiResolved: true,
    conversation: [
      {
        from: "requester",
        body: "We have clients coming in tomorrow, what's the guest Wi-Fi?",
        afterMinutes: 0,
      },
      {
        from: "ai",
        body: 'Guests can join "Corp-Guest". The front desk prints a daily password when visitors check in.',
        afterMinutes: 1,
      },
    ],
  },
]

const HR_TICKETS: TicketSeed[] = [
  {
    subject: "Payslip shows the wrong tax code",
    category: "FINANCE",
    type: "PROBLEM",
    priority: "HIGH",
    status: "OPEN",
    channel: "EMAIL",
    tags: ["payroll"],
    employee: 5,
    assignee: "me",
    ageHours: 8,
    conversation: [
      {
        from: "requester",
        body: "My November payslip has an emergency tax code. I submitted my P45 when I joined in October. Can payroll fix this?",
        afterMinutes: 0,
      },
    ],
  },
  {
    subject: "How many vacation days do I have left?",
    category: "HR",
    type: "QUESTION",
    priority: "LOW",
    status: "SOLVED",
    channel: "SLACK",
    tags: ["leave"],
    employee: 0,
    assignee: null,
    ageHours: 20,
    aiResolved: true,
    conversation: [
      {
        from: "requester",
        body: "how many vacation days do I have left this year",
        afterMinutes: 0,
      },
      {
        from: "ai",
        body: "You have 12 days of paid leave and 3 sick days remaining this year.",
        afterMinutes: 1,
      },
    ],
  },
  {
    subject: "Adding my newborn to health insurance",
    category: "HR",
    type: "TASK",
    priority: "NORMAL",
    status: "PENDING",
    channel: "TEAMS",
    tags: ["benefits"],
    employee: 6,
    assignee: 0,
    ageHours: 40,
    conversation: [
      {
        from: "requester",
        body: "My daughter was born last week 🎉 How do I add her to my insurance?",
        afterMinutes: 0,
      },
      {
        from: "agent",
        body: "Congratulations Rohan! You can add her in Workday under Benefits > Life events within 30 days. Could you upload the birth certificate when you have it?",
        afterMinutes: 60,
      },
    ],
  },
  {
    subject: "Expense reimbursement not received",
    category: "FINANCE",
    type: "QUESTION",
    priority: "NORMAL",
    status: "NEW",
    channel: "WEB",
    tags: ["expenses"],
    employee: 2,
    assignee: null,
    ageHours: 2,
    conversation: [
      {
        from: "requester",
        body: "I submitted travel expenses for the Berlin offsite 6 weeks ago and haven't been paid yet.",
        afterMinutes: 0,
      },
    ],
  },
]

export async function seedWorkspace(input: {
  workspaceName: string
  subdomain: string
  useCase: UseCase
  teamSize: string
  preferredChannels: string[]
  trialEndsAt: Date
  owner: { clerkUserId: string; name: string; email: string }
  aiAgent: { name: string; tone: AiTone }
}) {
  const domain = `${input.subdomain}.example.com`
  const now = new Date()

  return prisma.$transaction(
    async (tx) => {
      const workspace = await tx.workspace.create({
        data: {
          name: input.workspaceName,
          subdomain: input.subdomain,
          useCase: input.useCase,
          teamSize: input.teamSize,
          preferredChannels: input.preferredChannels,
          trialEndsAt: input.trialEndsAt,
          onboardingCompletedAt: now,
        },
      })

      const owner = await tx.agent.create({
        data: {
          workspaceId: workspace.id,
          clerkUserId: input.owner.clerkUserId,
          name: input.owner.name,
          email: input.owner.email,
          role: "ADMIN",
        },
      })

      const teammates = await Promise.all(
        TEAMMATES.map((t) =>
          tx.agent.create({
            data: {
              workspaceId: workspace.id,
              name: t.name,
              email: `${t.email}@${domain}`,
              role: "AGENT",
            },
          })
        )
      )

      const defaultOrg = await tx.organization.create({
        data: {
          workspaceId: workspace.id,
          name: input.workspaceName,
          domain,
          tags: ["internal"],
        },
      })

      const employees = await Promise.all(
        EMPLOYEES.map((e) =>
          tx.requester.create({
            data: {
              workspaceId: workspace.id,
              organizationId: defaultOrg.id,
              name: e.name,
              email: `${e.email}@${domain}`,
              department: e.department,
              title: e.title,
              location: e.location,
            },
          })
        )
      )

      const articles =
        input.useCase === "IT"
          ? IT_ARTICLES
          : input.useCase === "HR"
            ? HR_ARTICLES
            : [...IT_ARTICLES, ...HR_ARTICLES]
      await tx.macro.createMany({
        data: STARTER_MACROS.map((m) => ({ ...m, workspaceId: workspace.id })),
      })

      await tx.knowledgeArticle.createMany({
        data: articles.map((a, i) => ({
          workspaceId: workspace.id,
          title: a.title,
          body: a.body,
          category: a.category,
          views: 40 + ((i * 37) % 160),
        })),
      })

      const templates = FLOW_TEMPLATES.filter((t) =>
        input.useCase === "BOTH"
          ? true
          : input.useCase === "HR"
            ? t.category === "HR" || t.key === "new-hire"
            : t.category === "IT"
      )
      await tx.actionFlow.createMany({
        data: templates.map((t) => ({
          workspaceId: workspace.id,
          name: t.name,
          description: t.description,
          category: t.category,
          triggers: t.triggers,
          steps: stepsFromTemplate(t),
          status: "DRAFT" as const,
        })),
      })

      await tx.aiAgent.create({
        data: {
          workspaceId: workspace.id,
          name: input.aiAgent.name,
          tone: input.aiAgent.tone,
          greeting: `Hi! I'm ${input.aiAgent.name}, ${input.workspaceName}'s service assistant. Ask me about IT, HR or anything else you need help with.`,
          escalationMessage:
            "I couldn't solve this one on my own, so I've passed it to the service team with everything you told me. They'll reply right here.",
          conversations: 0,
          resolved: 0,
        },
      })

      const ticketSeeds =
        input.useCase === "IT"
          ? IT_TICKETS
          : input.useCase === "HR"
            ? HR_TICKETS
            : [...IT_TICKETS, ...HR_TICKETS]

      let number = 1
      for (const seed of ticketSeeds) {
        const createdAt = subMinutes(subHours(now, seed.ageHours), 0)
        const requester = employees[seed.employee]!
        const assignee =
          seed.assignee === "me"
            ? owner
            : seed.assignee === null
              ? null
              : teammates[seed.assignee]!
        const lastMinutes = seed.conversation.at(-1)?.afterMinutes ?? 0
        const updatedAt = new Date(createdAt.getTime() + lastMinutes * 60_000)
        const solved = seed.status === "SOLVED" || seed.status === "CLOSED"

        await tx.ticket.create({
          data: {
            workspaceId: workspace.id,
            number: number++,
            subject: seed.subject,
            status: seed.status,
            priority: seed.priority,
            type: seed.type,
            category: seed.category,
            channel: seed.aiResolved ? "AI_AGENT" : seed.channel,
            tags: seed.tags,
            requesterId: requester.id,
            assigneeId: assignee?.id ?? null,
            aiResolved: seed.aiResolved ?? false,
            solvedAt: solved ? updatedAt : null,
            createdAt,
            updatedAt,
            messages: {
              create: seed.conversation.map((m) => ({
                authorType:
                  m.from === "requester"
                    ? "REQUESTER"
                    : m.from === "ai"
                      ? "AI"
                      : ("AGENT" as const),
                requesterId: m.from === "requester" ? requester.id : null,
                agentId:
                  m.from === "agent" || m.from === "note"
                    ? (assignee ?? owner).id
                    : null,
                isInternal: m.from === "note",
                body: m.body,
                createdAt: new Date(
                  createdAt.getTime() + m.afterMinutes * 60_000
                ),
              })),
            },
          },
        })
      }

      // Historical solved tickets so reports have a trend to show.
      const history: {
        subject: string
        category: TicketCategory
        ai: boolean
      }[] =
        input.useCase === "HR"
          ? [
              {
                subject: "When is payday this month?",
                category: "FINANCE",
                ai: true,
              },
              { subject: "Update my bank details", category: "HR", ai: true },
              {
                subject: "Parental leave policy question",
                category: "HR",
                ai: false,
              },
              {
                subject: "Per diem for Mumbai trip",
                category: "FINANCE",
                ai: true,
              },
            ]
          : [
              { subject: "Reset VPN token", category: "IT", ai: true },
              { subject: "Zoom audio not working", category: "IT", ai: false },
              { subject: "Request Notion access", category: "IT", ai: true },
              {
                subject: "Badge not opening door",
                category: "FACILITIES",
                ai: false,
              },
            ]
      for (let day = 13; day >= 1; day--) {
        const count = 1 + ((day * 7) % 3)
        for (let k = 0; k < count; k++) {
          const h = history[(day + k) % history.length]!
          const createdAt = subHours(subDays(now, day), 2 + k * 3)
          const solvedAt = subHours(createdAt, -(h.ai ? 0.05 : 3 + k))
          const requester = employees[(day + k) % employees.length]!
          await tx.ticket.create({
            data: {
              workspaceId: workspace.id,
              number: number++,
              subject: h.subject,
              status: day > 4 ? "CLOSED" : "SOLVED",
              priority: "NORMAL",
              type: "QUESTION",
              category: h.category,
              channel: h.ai ? "AI_AGENT" : k % 2 ? "SLACK" : "EMAIL",
              tags: [],
              requesterId: requester.id,
              assigneeId: h.ai ? null : teammates[k % teammates.length]!.id,
              aiResolved: h.ai,
              solvedAt,
              createdAt,
              updatedAt: solvedAt,
              messages: {
                create: [
                  {
                    authorType: "REQUESTER",
                    requesterId: requester.id,
                    body: h.subject,
                    createdAt,
                  },
                  {
                    authorType: h.ai ? "AI" : "AGENT",
                    agentId: h.ai ? null : teammates[k % teammates.length]!.id,
                    body: h.ai
                      ? "Resolved automatically by the AI agent."
                      : "Fixed. Closing this out!",
                    createdAt: solvedAt,
                  },
                ],
              },
            },
          })
        }
      }

      const aiCount = await tx.ticket.count({
        where: { workspaceId: workspace.id, channel: "AI_AGENT" },
      })
      const aiResolved = await tx.ticket.count({
        where: { workspaceId: workspace.id, aiResolved: true },
      })
      await tx.aiAgent.update({
        where: { workspaceId: workspace.id },
        data: { conversations: aiCount + 6, resolved: aiResolved },
      })

      return tx.workspace.update({
        where: { id: workspace.id },
        data: { nextTicketNumber: number },
      })
    },
    { timeout: 60_000, maxWait: 20_000 }
  )
}
