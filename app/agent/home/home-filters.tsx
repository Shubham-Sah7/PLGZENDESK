"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { ChevronsUpDownIcon, FilterIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CHANNEL_LABEL, STATUS_LABEL } from "@/lib/constants"
import type { Channel, TicketStatus } from "@/lib/generated/prisma/enums"

const STATUS_OPTIONS: TicketStatus[] = [
  "NEW",
  "OPEN",
  "PENDING",
  "ON_HOLD",
  "SOLVED",
  "CLOSED",
]
const CHANNEL_OPTIONS: Channel[] = [
  "EMAIL",
  "SLACK",
  "TEAMS",
  "WEB",
  "AI_AGENT",
]
const SORT_LABELS: Record<string, string> = {
  recommended: "Recommended",
  newest: "Newest",
  oldest: "Oldest",
  priority: "Priority",
}

export function HomeFilters({
  status,
  channel,
  sort,
}: {
  status?: string
  channel?: string
  sort: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()

  function updateParam(key: string, value: string | undefined) {
    const params = new URLSearchParams(searchParams.toString())
    if (!value || value === "all") {
      params.delete(key)
    } else {
      params.set(key, value)
    }
    const qs = params.toString()
    router.push(qs ? `/agent/home?${qs}` : "/agent/home")
  }

  return (
    <div className="flex flex-wrap items-center gap-1 sm:gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-2.5 text-xs font-normal text-foreground"
          >
            <span>
              {status && status in STATUS_LABEL
                ? STATUS_LABEL[status as TicketStatus]
                : "Status"}
            </span>
            <FilterIcon className="size-3 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuRadioGroup
            value={status || "all"}
            onValueChange={(v) => updateParam("status", v)}
          >
            <DropdownMenuRadioItem value="all">
              All statuses
            </DropdownMenuRadioItem>
            {STATUS_OPTIONS.map((s) => (
              <DropdownMenuRadioItem key={s} value={s}>
                {STATUS_LABEL[s]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-2.5 text-xs font-normal text-foreground"
          >
            <span>
              {channel && channel in CHANNEL_LABEL
                ? CHANNEL_LABEL[channel as Channel]
                : "Channel"}
            </span>
            <FilterIcon className="size-3 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuRadioGroup
            value={channel || "all"}
            onValueChange={(v) => updateParam("channel", v)}
          >
            <DropdownMenuRadioItem value="all">
              All channels
            </DropdownMenuRadioItem>
            {CHANNEL_OPTIONS.map((c) => (
              <DropdownMenuRadioItem key={c} value={c}>
                {CHANNEL_LABEL[c]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-2.5 text-xs font-normal text-foreground"
          >
            <span>{SORT_LABELS[sort] ?? "Recommended"}</span>
            <ChevronsUpDownIcon className="size-3 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuRadioGroup
            value={sort}
            onValueChange={(v) =>
              updateParam("sort", v === "recommended" ? undefined : v)
            }
          >
            {Object.entries(SORT_LABELS).map(([k, label]) => (
              <DropdownMenuRadioItem key={k} value={k}>
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
