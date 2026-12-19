import Link from "next/link"
import { CheckIcon, ChevronRightIcon } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { ChecklistItem } from "@/lib/activation"
import { cn } from "@/lib/utils"

export function SetupChecklist({
  items,
  completed,
  total,
  percent,
}: {
  items: ChecklistItem[]
  completed: number
  total: number
  percent: number
}) {
  const nextItem = items.find((i) => !i.done)
  return (
    <Card id="setup" className="scroll-mt-24">
      <CardHeader>
        <CardTitle>
          {percent === 100
            ? "You're all set up"
            : "Get the most out of your trial"}
        </CardTitle>
        <CardDescription>
          {completed} of {total} steps complete
          {nextItem ? ` · Next: ${nextItem.title.toLowerCase()}` : ""}
        </CardDescription>
        <Progress value={percent} className="mt-2 h-1.5" />
      </CardHeader>
      <CardContent className="px-2">
        <ul>
          {items.map((item) => {
            const isNext = item.key === nextItem?.key
            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className={cn(
                    "group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted",
                    isNext && "bg-primary/5"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border",
                      item.done &&
                        "border-primary bg-primary text-primary-foreground"
                    )}
                  >
                    {item.done && <CheckIcon className="size-3" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-sm font-medium",
                        item.done && "text-muted-foreground line-through"
                      )}
                    >
                      {item.title}
                    </span>
                    {!item.done && (
                      <span className="block text-xs text-muted-foreground">
                        {item.description}
                      </span>
                    )}
                  </span>
                  {!item.done && (
                    <span className="flex items-center gap-0.5 text-xs font-medium text-primary opacity-80 group-hover:opacity-100">
                      {item.cta} <ChevronRightIcon className="size-3.5" />
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
