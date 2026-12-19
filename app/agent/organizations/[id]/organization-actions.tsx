"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { PencilIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import {
  deleteOrganization,
  updateOrganization,
} from "@/app/agent/organizations/actions"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export function OrganizationActions({
  org,
}: {
  org: {
    id: string
    name: string
    domain: string
    tags: string[]
    notes: string
  }
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(org.name)
  const [domain, setDomain] = useState(org.domain)
  const [tags, setTags] = useState(org.tags.join(", "))
  const [notes, setNotes] = useState(org.notes)
  const [pending, start] = useTransition()

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <PencilIcon /> Edit
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button size="sm" variant="outline" aria-label="Delete organization">
            <Trash2Icon />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {org.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its people and their tickets stay. They just won&apos;t belong to
              an organization any more.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                start(async () => {
                  const res = await deleteOrganization(org.id)
                  if ("error" in res) toast.error(res.error)
                  else {
                    toast.success(`${org.name} deleted`)
                    router.push("/agent/organizations")
                  }
                })
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              start(async () => {
                const res = await updateOrganization(org.id, {
                  name,
                  domain,
                  tags,
                  notes,
                })
                if ("error" in res) toast.error(res.error)
                else {
                  toast.success("Organization updated")
                  setOpen(false)
                }
              })
            }}
          >
            <DialogHeader>
              <DialogTitle>Edit organization</DialogTitle>
              <DialogDescription>
                Notes are visible to your team only.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="o-name">Name</Label>
              <Input
                id="o-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="o-domain">Domain</Label>
              <Input
                id="o-domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="acme.com"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="o-tags">Tags</Label>
              <Input
                id="o-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="o-notes">Notes</Label>
              <Textarea
                id="o-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                maxLength={500}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
