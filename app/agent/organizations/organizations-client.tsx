"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Building2Icon,
  ChevronDownIcon,
  ChevronUpIcon,
  ChevronsUpDownIcon,
  ExternalLinkIcon,
  PencilIcon,
  SearchIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { timeAgo } from "@/lib/format"
import {
  bulkImportOrganizations,
  createOrganization,
  deleteOrganization,
  updateOrganization,
} from "./actions"

export type OrganizationRow = {
  id: string
  name: string
  domain: string | null
  tags: string[]
  notes: string | null
  memberCount: number
  createdAt: Date
  updatedAt: Date
}

export function OrganizationsClient({
  organizations,
  q,
  sort,
  dir,
  openNew,
}: {
  organizations: OrganizationRow[]
  q: string
  sort: "name" | "updated"
  dir: "asc" | "desc"
  openNew: boolean
}) {
  const router = useRouter()
  const [addOpen, setAddOpen] = useState(openNew)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [learnOpen, setLearnOpen] = useState(false)
  const [editing, setEditing] = useState<OrganizationRow | null>(null)
  const [pending, startTransition] = useTransition()

  // Add state
  const [name, setName] = useState("")
  const [domain, setDomain] = useState("")
  const [tags, setTags] = useState("")
  const [notes, setNotes] = useState("")

  // Edit state
  const [editName, setEditName] = useState("")
  const [editDomain, setEditDomain] = useState("")
  const [editTags, setEditTags] = useState("")
  const [editNotes, setEditNotes] = useState("")

  // Bulk state
  const [bulkText, setBulkText] = useState("")

  function openEdit(o: OrganizationRow) {
    setEditing(o)
    setEditName(o.name)
    setEditDomain(o.domain ?? "")
    setEditTags(o.tags.join(", "))
    setEditNotes(o.notes ?? "")
  }

  function sortHref(col: "name" | "updated") {
    const nextDir = sort === col && dir === "desc" ? "asc" : "desc"
    const s = new URLSearchParams()
    if (q) s.set("q", q)
    s.set("sort", col)
    s.set("dir", nextDir)
    return `/agent/organizations?${s.toString()}`
  }

  function submitAdd(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res = await createOrganization({ name, domain, tags, notes })
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      toast.success("Organization added")
      setAddOpen(false)
      setName("")
      setDomain("")
      setTags("")
      setNotes("")
      router.refresh()
    })
  }

  function submitEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    startTransition(async () => {
      const res = await updateOrganization(editing.id, {
        name: editName,
        domain: editDomain,
        tags: editTags,
        notes: editNotes,
      })
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      toast.success("Organization updated")
      setEditing(null)
      router.refresh()
    })
  }

  function handleDelete() {
    if (!editing) return
    startTransition(async () => {
      const res = await deleteOrganization(editing.id)
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      toast.success("Organization deleted")
      setEditing(null)
      router.refresh()
    })
  }

  function submitBulk(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res = await bulkImportOrganizations(bulkText)
      if ("error" in res) {
        toast.error(res.error)
        return
      }
      toast.success(`Imported ${res.count} organizations`)
      setBulkOpen(false)
      setBulkText("")
      router.refresh()
    })
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 md:px-8 md:py-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Organizations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Add, search, and manage your organizations all in one place.
          </p>
          <button
            type="button"
            onClick={() => setLearnOpen(true)}
            className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#1f73b7] hover:underline dark:text-[#6aa8e0]"
          >
            Learn about organizations <ExternalLinkIcon className="size-3" />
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
            Add organization
          </Button>
        </div>
      </div>

      <form action="/agent/organizations" className="relative max-w-md">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search organizations"
          className="h-9 pl-9"
          aria-label="Search organizations"
        />
      </form>

      <div className="text-xs text-muted-foreground tabular-nums">
        {organizations.length}{" "}
        {organizations.length === 1 ? "organization" : "organizations"}
      </div>

      {organizations.length ? (
        <div className="overflow-x-auto border-b">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>
                  <Link
                    href={sortHref("name")}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Name <ChevronsUpDownIcon className="size-3 opacity-60" />
                  </Link>
                </TableHead>
                <TableHead>Domain</TableHead>
                <TableHead className="hidden md:table-cell">Tags</TableHead>
                <TableHead className="hidden sm:table-cell">
                  Created at
                </TableHead>
                <TableHead>
                  <Link
                    href={sortHref("updated")}
                    className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-foreground"
                  >
                    Last updated
                    {sort === "updated" && dir === "asc" ? (
                      <ChevronUpIcon className="size-3.5" />
                    ) : (
                      <ChevronDownIcon className="size-3.5" />
                    )}
                  </Link>
                </TableHead>
                <TableHead className="w-10">
                  <span className="sr-only">Edit</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organizations.map((o) => (
                <TableRow key={o.id} className="hover:bg-muted/30">
                  <TableCell>
                    <Link
                      href={`/agent/organizations/${o.id}`}
                      className="text-left font-normal text-[#1f73b7] hover:underline dark:text-[#6aa8e0]"
                    >
                      {o.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {o.domain || "-"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {o.tags.length ? (
                      <div className="flex flex-wrap gap-1">
                        {o.tags.slice(0, 3).map((tag) => (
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
                  <TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                    {timeAgo(new Date(o.createdAt))}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {timeAgo(new Date(o.updatedAt))}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${o.name}`}
                      onClick={() => openEdit(o)}
                    >
                      <PencilIcon />
                    </Button>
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
                <Building2Icon />
              </EmptyMedia>
              <EmptyTitle>No organizations yet</EmptyTitle>
              <EmptyDescription>
                {q
                  ? "Try a different search."
                  : "Group customers by company or department to organize support."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submitAdd} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Add organization</DialogTitle>
              <DialogDescription>
                Create an organization to group customers and domains.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="org-name">Name</Label>
              <Input
                id="org-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Memory"
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="org-domain">Domain</Label>
              <Input
                id="org-domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="memory.ai"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="org-tags">Tags (comma-separated)</Label>
              <Input
                id="org-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="enterprise, priority"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="org-notes">Notes</Label>
              <Textarea
                id="org-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Account details or SLA notes…"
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
                disabled={pending || !name.trim()}
                className="bg-[#1f73b7] text-white hover:bg-[#195e96]"
              >
                {pending ? "Saving…" : "Add organization"}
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
              <DialogTitle>Edit organization</DialogTitle>
              <DialogDescription>
                {editing?.memberCount ?? 0}{" "}
                {editing?.memberCount === 1 ? "customer" : "customers"} linked
                to this organization.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="edit-org-name">Name</Label>
              <Input
                id="edit-org-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-org-domain">Domain</Label>
              <Input
                id="edit-org-domain"
                value={editDomain}
                onChange={(e) => setEditDomain(e.target.value)}
                placeholder="company.com"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-org-tags">Tags</Label>
              <Input
                id="edit-org-tags"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-org-notes">Notes</Label>
              <Textarea
                id="edit-org-notes"
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
              />
            </div>
            <DialogFooter className="gap-2 sm:justify-between">
              <Button
                type="button"
                variant="destructive"
                disabled={pending}
                onClick={handleDelete}
              >
                Delete
              </Button>
              <div className="flex gap-2">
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
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={submitBulk} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Bulk import organizations</DialogTitle>
              <DialogDescription>
                Paste one organization per line using CSV format:{" "}
                <code>Organization Name, domain.com</code>.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              rows={6}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={"Memory, memory.ai\nAcme Corp, acme.com"}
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
                {pending ? "Importing…" : "Import organizations"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={learnOpen} onOpenChange={setLearnOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>About Organizations</DialogTitle>
            <DialogDescription>
              Organizations group related customers together by company or email
              domain so your support team can track shared requests, tags, and
              account context.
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
