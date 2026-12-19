import type { Metadata } from "next"

import { PageHeader } from "@/components/relay/page-header"
import { isEmptyPreview } from "@/lib/preview-state"
import { prisma } from "@/lib/prisma"
import { requireAgent } from "@/lib/session"
import { MacrosClient } from "./macros-client"

export const metadata: Metadata = { title: "Macros" }

export default async function MacrosPage() {
  const agent = await requireAgent()
  const empty = await isEmptyPreview()
  const macros = empty
    ? []
    : await prisma.macro.findMany({
        where: { workspaceId: agent.workspaceId },
        orderBy: [{ uses: "desc" }, { title: "asc" }],
        select: {
          id: true,
          title: true,
          body: true,
          setStatus: true,
          addTags: true,
          uses: true,
        },
      })
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <PageHeader
        title="Macros"
        description="Saved replies your team can apply in one click. A macro can fill in the reply, set the status and add tags."
      />
      <MacrosClient macros={macros} />
    </div>
  )
}
