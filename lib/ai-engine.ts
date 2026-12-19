import type { AiTone } from "@/lib/generated/prisma/enums"
import { fillTemplate, type FlowStep } from "@/lib/flows"

/**
 * Relay's AI agent engine. Deterministic and explainable: it answers from
 * published knowledge articles, runs live Action Flows, and hands off to a
 * human when it isn't confident. Every reply says *why* it was chosen so
 * admins can tune content from the test playground.
 */

export type EngineArticle = { id: string; title: string; body: string }
export type EngineFlow = { id: string; name: string; triggers: string[]; steps: FlowStep[] }

export type EngineConfig = {
  name: string
  tone: AiTone
  greeting: string
  escalationMessage: string
  useKnowledge: boolean
  useFlows: boolean
}

export type FlowState = {
  flowId: string
  stepIndex: number
  fields: Record<string, string>
}

export type Reply =
  | { kind: "text"; text: string }
  | { kind: "action"; text: string }
  | { kind: "options"; options: string[] }
  | { kind: "source"; title: string; articleId: string }

export type Outcome = "answered" | "flow_in_progress" | "flow_completed" | "escalated" | "clarify"

export type EngineResult = {
  replies: Reply[]
  state: FlowState | null
  outcome: Outcome
  reasoning: string
}

const STOP_WORDS = new Set(
  "a an and are as at be but by can could do does for from get got have help hi hello hey how i i'm im in is it its me my need of on or please so that the this to up want was what when where which who why will with would you your can't cant dont don't".split(
    " ",
  ),
)

function stem(word: string) {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3)
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2)
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1)
  return word
}

export function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP_WORDS.has(w))
    .map(stem)
}

const HANDOFF = /\b(human|real person|someone|talk to (an? )?(agent|person)|speak to|live agent|representative)\b/i

export function matchFlow(message: string, flows: EngineFlow[]) {
  const lower = message.toLowerCase()
  const msgTokens = new Set(tokenize(message))
  let best: { flow: EngineFlow; score: number; trigger: string } | null = null

  for (const flow of flows) {
    for (const trigger of flow.triggers) {
      const t = trigger.trim().toLowerCase()
      if (!t) continue
      let score: number
      if (lower.includes(t)) score = 1
      else {
        const tTokens = tokenize(t)
        if (tTokens.length === 0) continue
        const hits = tTokens.filter((w) => msgTokens.has(w)).length
        score = hits / tTokens.length
      }
      if (!best || score > best.score) best = { flow, score, trigger }
    }
  }
  return best && best.score >= 0.6 ? best : null
}

export function rankArticles(message: string, articles: EngineArticle[]) {
  const msgTokens = [...new Set(tokenize(message))]
  if (msgTokens.length === 0) return []

  return articles
    .map((article) => {
      const title = new Set(tokenize(article.title))
      const body = new Set(tokenize(article.body))
      let score = 0
      let matched = 0
      for (const w of msgTokens) {
        if (title.has(w)) {
          score += 3
          matched++
        } else if (body.has(w)) {
          score += 1
          matched++
        }
      }
      return { article, score, coverage: matched / msgTokens.length }
    })
    .filter((r) => r.score >= 3 && r.coverage >= 0.34)
    .sort((a, b) => b.score - a.score)
}

/** First 1–3 sentences/lines of an article, used as the answer. */
export function summarize(body: string, maxChars = 420) {
  const text = body.replace(/\r/g, "").trim()
  if (text.length <= maxChars) return text
  const cut = text.slice(0, maxChars)
  const lastBreak = Math.max(cut.lastIndexOf("\n"), cut.lastIndexOf(". "))
  return (lastBreak > 120 ? cut.slice(0, lastBreak + 1) : cut).trim() + "…"
}

function voice(tone: AiTone) {
  switch (tone) {
    case "FRIENDLY":
      return {
        found: "Happy to help! Here's what I found:",
        start: (name: string) => `Sure thing, I can take care of that for you (${name}).`,
        done: "All set! Anything else I can help with?",
        clarify: "Hmm, I'm not quite sure what you mean. Could you tell me a bit more?",
      }
    case "PROFESSIONAL":
      return {
        found: "Here is the relevant guidance:",
        start: (name: string) => `I can help with that. Starting: ${name}.`,
        done: "This request is complete. Is there anything else you need?",
        clarify: "Could you please provide a few more details about your request?",
      }
    case "CONCISE":
      return {
        found: "Here's how:",
        start: (name: string) => `On it: ${name}.`,
        done: "Done.",
        clarify: "Can you add more detail?",
      }
  }
}

function runSteps(flow: EngineFlow, state: FlowState, config: EngineConfig): EngineResult {
  const replies: Reply[] = []
  const v = voice(config.tone)

  for (let i = state.stepIndex; i < flow.steps.length; i++) {
    const step = flow.steps[i]!
    const f = (t: string) => fillTemplate(t, state.fields)
    switch (step.type) {
      case "MESSAGE":
        replies.push({ kind: "text", text: f(step.text) })
        break
      case "ASK":
        replies.push({ kind: "text", text: f(step.question) })
        if (step.options.length) replies.push({ kind: "options", options: step.options })
        return {
          replies,
          state: { ...state, stepIndex: i },
          outcome: "flow_in_progress",
          reasoning: `Running "${flow.name}", waiting for "${step.field}".`,
        }
      case "LOOKUP":
        replies.push({ kind: "action", text: `${step.system}: ${f(step.action)}` })
        break
      case "APPROVAL":
        replies.push({
          kind: "action",
          text: `Approval requested from ${step.approver}${step.reason ? `: ${f(step.reason)}` : ""} (auto-approved in test mode)`,
        })
        break
      case "CREATE_TICKET":
        replies.push({ kind: "action", text: `Ticket created for the service team: "${f(step.subject)}"` })
        break
      case "NOTIFY":
        replies.push({
          kind: "action",
          text: `Posted to ${step.channel === "SLACK" ? "Slack" : "Teams"} ${step.target}${step.text ? `: ${f(step.text)}` : ""}`,
        })
        break
    }
  }

  const lastIsMessage = flow.steps.at(-1)?.type === "MESSAGE"
  if (!lastIsMessage) replies.push({ kind: "text", text: v.done })

  return {
    replies,
    state: null,
    outcome: "flow_completed",
    reasoning: `Completed all ${flow.steps.length} steps of "${flow.name}".`,
  }
}

export function respond(
  message: string,
  state: FlowState | null,
  config: EngineConfig,
  data: { articles: EngineArticle[]; flows: EngineFlow[] },
): EngineResult {
  const v = voice(config.tone)
  const text = message.trim()

  // Continue a flow that is waiting on an answer.
  if (state) {
    const flow = data.flows.find((f) => f.id === state.flowId)
    const step = flow?.steps[state.stepIndex]
    if (flow && step?.type === "ASK") {
      const fields = { ...state.fields, [step.field || `answer_${state.stepIndex + 1}`]: text }
      return runSteps(flow, { flowId: flow.id, stepIndex: state.stepIndex + 1, fields }, config)
    }
  }

  if (HANDOFF.test(text)) {
    return {
      replies: [{ kind: "text", text: config.escalationMessage }],
      state: null,
      outcome: "escalated",
      reasoning: "The employee asked for a person, so the AI agent handed off.",
    }
  }

  if (config.useFlows) {
    const match = matchFlow(text, data.flows)
    if (match) {
      const started = runSteps(match.flow, { flowId: match.flow.id, stepIndex: 0, fields: {} }, config)
      return {
        ...started,
        replies: [{ kind: "text", text: v.start(match.flow.name) }, ...started.replies],
        reasoning: `Matched trigger "${match.trigger}" (${Math.round(match.score * 100)}% match). ${started.reasoning}`,
      }
    }
  }

  if (config.useKnowledge) {
    const [top] = rankArticles(text, data.articles)
    if (top) {
      return {
        replies: [
          { kind: "text", text: v.found },
          { kind: "text", text: summarize(top.article.body) },
          { kind: "source", title: top.article.title, articleId: top.article.id },
        ],
        state: null,
        outcome: "answered",
        reasoning: `Answered from "${top.article.title}" (relevance score ${top.score}).`,
      }
    }
  }

  if (tokenize(text).length < 2) {
    return {
      replies: [{ kind: "text", text: v.clarify }],
      state: null,
      outcome: "clarify",
      reasoning: "Too little to go on. Asked the employee for more detail.",
    }
  }

  return {
    replies: [{ kind: "text", text: config.escalationMessage }],
    state: null,
    outcome: "escalated",
    reasoning: "No live flow or published article matched, so the AI agent handed off. Add an article or flow to cover this.",
  }
}

/** Draft a reply for a human agent working a ticket. */
export function suggestReply(
  ticketText: string,
  articles: EngineArticle[],
  opts: { requesterFirstName: string; agentFirstName: string; tone: AiTone },
) {
  const [top] = rankArticles(ticketText, articles)
  if (!top) return null

  const opening =
    opts.tone === "CONCISE"
      ? `Hi ${opts.requesterFirstName},`
      : opts.tone === "PROFESSIONAL"
        ? `Hello ${opts.requesterFirstName},\n\nThank you for reaching out.`
        : `Hi ${opts.requesterFirstName},\n\nThanks for reaching out! Here's what should sort this out:`

  return {
    articleId: top.article.id,
    articleTitle: top.article.title,
    body: `${opening}\n\n${summarize(top.article.body, 600)}\n\nLet me know if that doesn't do the trick.\n\n${opts.agentFirstName}`,
  }
}
