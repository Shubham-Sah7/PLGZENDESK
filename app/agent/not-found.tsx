import Link from "next/link"
import { SearchXIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export default function AgentNotFound() {
  return (
    <Empty className="min-h-[60vh]">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon />
        </EmptyMedia>
        <EmptyTitle>We couldn&apos;t find that</EmptyTitle>
        <EmptyDescription>
          It may have been deleted, merged into another ticket, or the link is
          wrong.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row justify-center gap-2">
        <Button asChild>
          <Link href="/agent/tickets">Go to tickets</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/agent/home">Home</Link>
        </Button>
      </EmptyContent>
    </Empty>
  )
}
