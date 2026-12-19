import type { Metadata } from "next"
import { BookOpenIcon, SearchIcon } from "lucide-react"

import { PageHeader } from "@/components/relay/page-header"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { CATEGORY_LABEL } from "@/lib/constants"
import { timeAgo } from "@/lib/format"
import { isEmptyPreview } from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { ArticleDialog } from "./article-dialog"

export const metadata: Metadata = { title: "Knowledge" }

export default async function KnowledgePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const agent = await requireAgent()
  const q = (await searchParams).q?.trim().slice(0, 100) ?? ""
  const empty = await isEmptyPreview()
  const articles = empty
    ? []
    : await prisma.knowledgeArticle.findMany({
        where: {
          workspaceId: agent.workspaceId,
          ...(q
            ? {
                OR: [
                  { title: { contains: q, mode: "insensitive" as const } },
                  { body: { contains: q, mode: "insensitive" as const } },
                ],
              }
            : {}),
        },
        orderBy: { updatedAt: "desc" },
      })
  const published = articles.filter((a) => a.published).length

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <PageHeader
        title="Knowledge"
        description={`Your AI agent answers from published articles. ${published} of ${articles.length} published${q ? " (filtered)" : ""}.`}
        actions={<ArticleDialog mode="create" />}
      />

      <form action="/agent/knowledge" className="relative max-w-md">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search articles"
          className="pl-8"
          aria-label="Search articles"
        />
      </form>

      {articles.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {articles.map((a) => (
            <Card key={a.id} className="gap-3">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{CATEGORY_LABEL[a.category]}</Badge>
                  {!a.published && (
                    <Badge variant="secondary">
                      Draft · hidden from AI agent
                    </Badge>
                  )}
                </div>
                <CardTitle className="mt-1">{a.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="line-clamp-3">
                  {a.body}
                </CardDescription>
              </CardContent>
              <CardFooter className="mt-auto justify-between text-xs text-muted-foreground">
                <span>
                  {a.views} views · updated {timeAgo(a.updatedAt)}
                </span>
                <ArticleDialog
                  mode="edit"
                  article={{
                    id: a.id,
                    title: a.title,
                    body: a.body,
                    category: a.category,
                    published: a.published,
                  }}
                />
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <Empty className="border py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpenIcon />
            </EmptyMedia>
            <EmptyTitle>
              {q ? "No matching articles" : "No articles yet"}
            </EmptyTitle>
            <EmptyDescription>
              {q
                ? "Try another search."
                : "Add your first article so the AI agent can start answering questions."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )
}
