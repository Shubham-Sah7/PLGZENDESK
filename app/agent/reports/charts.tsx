"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
} from "recharts"

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

const volumeConfig = {
  ai: { label: "Solved by AI agent", color: "var(--chart-1)" },
  agents: { label: "Solved by team", color: "var(--chart-3)" },
  created: { label: "Created", color: "var(--chart-2)" },
} satisfies ChartConfig

export function VolumeChart({
  data,
}: {
  data: { day: string; created: number; ai: number; agents: number }[]
}) {
  return (
    <ChartContainer config={volumeConfig} className="aspect-auto h-72 w-full">
      <ComposedChart data={data} margin={{ left: -20, right: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="day"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={16}
        />
        <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar
          dataKey="ai"
          stackId="solved"
          fill="var(--color-ai)"
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey="agents"
          stackId="solved"
          fill="var(--color-agents)"
          radius={[4, 4, 0, 0]}
        />
        <Line
          dataKey="created"
          type="monotone"
          stroke="var(--color-created)"
          strokeWidth={2}
          dot={false}
        />
      </ComposedChart>
    </ChartContainer>
  )
}

const breakdownConfig = {
  value: { label: "Tickets", color: "var(--chart-1)" },
} satisfies ChartConfig

export function BreakdownChart({
  data,
}: {
  data: { name: string; value: number }[]
}) {
  if (data.length === 0)
    return <p className="text-sm text-muted-foreground">No data yet.</p>
  return (
    <ChartContainer
      config={breakdownConfig}
      className="aspect-auto w-full"
      style={{ height: Math.max(120, data.length * 40) }}
    >
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 16 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis
          type="category"
          dataKey="name"
          tickLine={false}
          axisLine={false}
          width={80}
        />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="value" fill="var(--color-value)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}
