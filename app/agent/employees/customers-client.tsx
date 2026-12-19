"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ChevronsUpDownIcon,
  ExternalLinkIcon,
  MoreHorizontalIcon,
  SearchIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  bulkImportCustomers,
  createCustomer,
  setCustomerSuspended,
  updateCustomer,
} from "./actions"

export type CustomerRow = {
  id: string
  name: string
  email: string
  tags: string[]
  timezone: string
  suspended: boolean
  organizationId: string | null
  organizationName: string | null
  latestTicketNumber: number | null
}

const TIMEZONES = [
  "(GMT+05:30) Chennai",
  "(GMT-08:00) Pacific Time",
  "(GMT-05:00) Eastern Time",
  "(GMT+00:00) London",
  "(GMT+01:00) Berlin",
  "(GMT+08:00) Singapore",
]

export function CustomersClient({
  customers,
  organizations,
  filter,
  q,
  dir,
  openNew,
}: {
  customers: CustomerRow[]
  organizations: { id: string; name: string }[]
  filter: "all" | "suspended"
  q: string
  dir: "asc" | "desc"
  openNew: boolean
}) {
  const router = useRouter()
  const [selected, setSelected] = useState<string[]>([])
  const [addOpen, setAddOpen] = useState(openNew)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [learnOpen, setLearnOpen] = useState(false)
  const [editing, setEditing] = useState<CustomerRow | null>(null)
  const [pending, startTransition] = useTransition()

  // Add form state
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [tags, setTags] = useState("")
  const [timezone, setTimezone] = useState(TIMEZONES[0]!)
  const [organizationId, setOrganizationId] = useState<string>("none")

  // Bulk import state
  const [bulkText, setBulkText] = useState("")

  // Edit form state
  const [editName, setEditName] = useState("")
  const [editEmail, setEditEmail] = useState("")
  const [editTags, setEditTags] = useState("")
  const [editTimezone, setEditTimezone] = useState(TIMEZONES[0]!)
  const [editOrgId, setEditOrgId] = useState<string>("none")
  const [editSuspended, setEditSuspended] = useState(false)

  function openEdit(c: CustomerRow) {
    setEditing(c)
    setEditName(c.name)
    setEditEmail(c.email)
    setEditTags(c.tags.join(", "))
    setEditTimezone(c.timezone)
    setEditOrgId(c.organizationId ?? "none")
    setEditSuspended(c.suspended)
  }

  const visibleIds = customers.map((c) => c.id)
  const activeSelected = selected.filter((id) => visibleIds.includes(id))
  const allSelected =
    visibleIds.length > 0 && activeSelected.length === visibleIds.length

  function sortHref() {
    const s = new URLSearchParams()
    if (filter === "suspended") s.set("filter", "suspended")
    if (q) s.set("q", q)
    s.set("dir", dir === "asc" ? "desc" : "asc")
    return `/agent/employees?${s.toString()}`
  }

  function submitAdd(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res = await createCustomer({
        name,
        email,
        tags,
        timezone,
        organizationId: organizationId === "none" ? null : organizationId,
      })
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      toast.success("Customer added")
      setAddOpen(false)
      setName("")
      setEmail("")
      setTags("")
      setOrganizationId("none")
      router.refresh()
    })
  }

  function submitEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    startTransition(async () => {
      const res = await updateCustomer(editing.id, {
        name: editName,
        email: editEmail,
        tags: editTags,
        timezone: editTimezone,
        organizationId: editOrgId === "none" ? null : editOrgId,
        suspended: editSuspended,
      })
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      toast.success("Customer updated")
      setEditing(null)
      router.refresh()
    })
  }

  function submitBulk(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res = await bulkImportCustomers(bulkText)
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      toast.success(`Imported ${res.count} customers`)
      setBulkOpen(false)
      setBulkText("")
      router.refresh()
    })
  }

  function toggleSuspend(c: CustomerRow) {
    startTransition(async () => {
      const res = await setCustomerSuspended(c.id, !c.suspended)
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      toast.success(
        c.suspended ? `${c.name} unsuspended` : `${c.name} suspended`
      )
      router.refresh()
    })
  }

  return (
    <div className="flex min-h-[calc(100svh-5.75rem)] flex-col md:flex-row">
      <aside className="shrink-0 border-b p-4 md:w-56 md:border-r md:border-b-0">
        <div className="mb-3 border-b px-2 pb-2.5 text-xs font-semibold text-foreground">
          Customer lists
        </div>
        <nav className="flex gap-1 overflow-x-auto md:flex-col md:gap-0.5">
          <Link
            href="/agent/employees"
            className={cn(
              "rounded-md px-3 py-2 text-[13px] transition-colors hover:bg-muted/70",
              filter === "all" &&
                "bg-[#edf4ff] font-medium text-foreground hover:bg-[#edf4ff] dark:bg-[#1f73b7]/20"
            )}
          >
            All customers
          </Link>
          <Link
            href="/agent/employees?filter=suspended"
            className={cn(
              "rounded-md px-3 py-2 text-[13px] transition-colors hover:bg-muted/70",
              filter === "suspended" &&
                "bg-[#edf4ff] font-medium text-foreground hover:bg-[#edf4ff] dark:bg-[#1f73b7]/20"
            )}
          >
            Suspended users
          </Link>
        </nav>
      </aside>

      <div className="min-w-0 flex-1 space-y-5 p-4 md:px-8 md:py-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Customers</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Add, search, and manage your customers (end users) all in one
              place.
            </p>
            <button
              type="button"
              onClick={() => setLearnOpen(true)}
              className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#1f73b7] hover:underline dark:text-[#6aa8e0]"
            >
              Learn about this page <ExternalLinkIcon className="size-3" />
            </button>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setBulkOpen(true)}
              className="gap-1.5 border-[#1f73b7]/40 text-[#1f73b7] hover:bg-[#edf4ff]/60 hover:text-[#1f73b7] dark:text-[#6aa8e0]"
            >
              <span>Bulk import</span>
              <ExternalLinkIcon className="size-3.5" />
            </Button>
            <Button
              type="button"
              onClick={() => setAddOpen(true)}
              className="bg-[#1f73b7] text-white hover:bg-[#195e96]"
            >
              Add customer
            </Button>
          </div>
        </div>

        <form action="/agent/employees" className="relative max-w-md">
          {filter === "suspended" ? (
            <input type="hidden" name="filter" value="suspended" />
          ) : null}
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search customers"
            className="h-9 pl-9"
            aria-label="Search customers"
          />
        </form>

        <div className="text-xs text-muted-foreground tabular-nums">
          {customers.length} {customers.length === 1 ? "customer" : "customers"}
        </div>

        {customers.length ? (
          <div className="overflow-x-auto border-b">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={(c) =>
                        setSelected(c === true ? visibleIds : [])
                      }
                      aria-label="Select all customers"
                    />
                  </TableHead>
                  <TableHead className="w-12" />
                  <TableHead>
                    <Link
                      href={sortHref()}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Name <ChevronsUpDownIcon className="size-3 opacity-60" />
                    </Link>
                  </TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="hidden md:table-cell">Tags</TableHead>
                  <TableHead className="hidden lg:table-cell">
                    Timezone
                  </TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((c) => (
                  <TableRow key={c.id} className="hover:bg-muted/30">
                    <TableCell>
                      <Checkbox
                        checked={activeSelected.includes(c.id)}
                        onCheckedChange={(checked) =>
                          setSelected((prev) =>
                            checked === true
                              ? [...new Set([...prev, c.id])]
                              : prev.filter((x) => x !== c.id)
                          )
                        }
                        aria-label={`Select ${c.name}`}
                      />
                    </TableCell>
                    <TableCell>
                      <span className="flex size-7 items-center justify-center rounded-full bg-zinc-400/80 text-white">
                        <UserIcon className="size-4" />
                      </span>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/agent/employees/${c.id}`}
                        className="text-left font-normal text-[#1f73b7] hover:underline dark:text-[#6aa8e0]"
                      >
                        {c.name}
                      </Link>
                      {c.organizationName ? (
                        <div className="text-[11px] text-muted-foreground">
                          {c.organizationName}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {c.email || "-"}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {c.tags.length ? (
                        <div className="flex flex-wrap gap-1">
                          {c.tags.slice(0, 3).map((tag) => (
                            <Badge
                              key={tag}
                              variant="secondary"
                              className="text-[11px] font-normal"
                            >
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground lg:table-cell">
                      {c.timezone}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Actions for ${c.name}`}
                          >
                            <MoreHorizontalIcon className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openEdit(c)}>
                            Edit customer
                          </DropdownMenuItem>
                          {c.latestTicketNumber ? (
                            <DropdownMenuItem asChild>
                              <Link
                                href={`/agent/tickets/${c.latestTicketNumber}`}
                              >
                                View latest ticket (#{c.latestTicketNumber})
                              </Link>
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuItem
                            disabled={pending}
                            onSelect={() => toggleSuspend(c)}
                          >
                            {c.suspended ? "Unsuspend user" : "Suspend user"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="rounded-lg border">
            <Empty className="py-16">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UsersIcon />
                </EmptyMedia>
                <EmptyTitle>
                  {filter === "suspended"
                    ? "No suspended users"
                    : "No customers found"}
                </EmptyTitle>
                <EmptyDescription>
                  {q
                    ? "Try a different search."
                    : filter === "suspended"
                      ? "Suspended users will appear here."
                      : "Add your first customer to start managing requests."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </div>
        )}
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submitAdd} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Add customer</DialogTitle>
              <DialogDescription>
                Create an end user profile for tickets and organizations.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="cust-name">Name</Label>
              <Input
                id="cust-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cust-email">Email</Label>
              <Input
                id="cust-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@company.com"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>Organization</Label>
                <Select
                  value={organizationId}
                  onValueChange={setOrganizationId}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {organizations.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Timezone</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cust-tags">Tags (comma-separated)</Label>
              <Input
                id="cust-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="vip, beta"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={pending || !name.trim() || !email.trim()}
                className="bg-[#1f73b7] text-white hover:bg-[#195e96]"
              >
                {pending ? "Saving…" : "Add customer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(o) => !o && setEditing(null)}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submitEdit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Edit customer</DialogTitle>
              <DialogDescription>
                Update customer profile, organization, or access.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="edit-cust-name">Name</Label>
              <Input
                id="edit-cust-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-cust-email">Email</Label>
              <Input
                id="edit-cust-email"
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>Organization</Label>
                <Select value={editOrgId} onValueChange={setEditOrgId}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {organizations.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Timezone</Label>
                <Select value={editTimezone} onValueChange={setEditTimezone}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-cust-tags">Tags</Label>
              <Input
                id="edit-cust-tags"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                placeholder="vip, enterprise"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={editSuspended}
                onCheckedChange={(c) => setEditSuspended(c === true)}
              />
              Suspend this user
            </label>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={pending}
                className="bg-[#1f73b7] text-white hover:bg-[#195e96]"
              >
                {pending ? "Saving…" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={submitBulk} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Bulk import customers</DialogTitle>
              <DialogDescription>
                Paste one customer per line using CSV format:{" "}
                <code>Name, email@company.com, Department</code>.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              rows={6}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={
                "Alex Rivera, alex@acme.com, Engineering\nNadia Patel, nadia@acme.com, Design"
              }
            />
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setBulkOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={pending || !bulkText.trim()}
                className="bg-[#1f73b7] text-white hover:bg-[#195e96]"
              >
                {pending ? "Importing…" : "Import customers"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={learnOpen} onOpenChange={setLearnOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>About Customers</DialogTitle>
            <DialogDescription>
              Customers are the employees or end users who submit requests to
              your service desk. You can tag them, assign them to organizations,
              bulk import lists, or suspend inactive accounts.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setLearnOpen(false)}>Got it</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
