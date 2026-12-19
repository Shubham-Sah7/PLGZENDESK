import { Skeleton } from "@/components/ui/skeleton"

export function PageSkeleton() {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 p-4 md:p-8"
      aria-busy="true"
      aria-label="Loading"
    >
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  )
}

export function TableSkeleton() {
  return (
    <div className="flex" aria-busy="true" aria-label="Loading">
      <div className="hidden w-64 shrink-0 space-y-2 border-r p-4 md:block">
        <Skeleton className="mb-4 h-6 w-20" />
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className="h-7" />
        ))}
      </div>
      <div className="flex-1 space-y-4 p-4 md:p-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-8 w-24" />
        <div className="space-y-2 pt-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      </div>
    </div>
  )
}

export function TicketSkeleton() {
  return (
    <div className="flex min-h-[70vh]" aria-busy="true" aria-label="Loading">
      <div className="hidden w-64 shrink-0 space-y-4 border-r p-4 lg:block">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-8" />
          </div>
        ))}
      </div>
      <div className="flex-1 space-y-6 p-6">
        <Skeleton className="h-7 w-2/3" />
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <Skeleton className="h-20 flex-1" />
          </div>
        ))}
      </div>
      <div className="hidden w-72 shrink-0 space-y-3 border-l p-4 xl:block">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
  )
}
