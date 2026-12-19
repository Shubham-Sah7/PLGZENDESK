"use client"

import { useState, useTransition } from "react"
import { PencilIcon } from "lucide-react"
import { toast } from "sonner"

import {
  setCustomerSuspended,
  updateCustomer,
} from "@/app/agent/employees/actions"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function CustomerActions({
  customer,
  organizations,
}: {
  customer: {
    id: string
    name: string
    email: string
    tags: string[]
    timezone: string
    organizationId: string | null
    suspended: boolean
  }
  organizations: { id: string; name: string }[]
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(customer.name)
  const [email, setEmail] = useState(customer.email)
  const [tags, setTags] = useState(customer.tags.join(", "))
  const [org, setOrg] = useState(customer.organizationId ?? "none")
  const [pending, start] = useTransition()

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <PencilIcon /> Edit
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await setCustomerSuspended(
              customer.id,
              !customer.suspended
            )
            if ("error" in res) toast.error(res.error)
            else
              toast.success(
                customer.suspended
                  ? `${customer.name} can open tickets again`
                  : `${customer.name} is suspended`
              )
          })
        }
      >
        {customer.suspended ? "Unsuspend" : "Suspend"}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              start(async () => {
                const res = await updateCustomer(customer.id, {
                  name,
                  email,
                  tags,
                  timezone: customer.timezone,
                  organizationId: org === "none" ? null : org,
                  suspended: customer.suspended,
                })
                if ("error" in res) toast.error(res.error)
                else {
                  toast.success("Customer updated")
                  setOpen(false)
                }
              })
            }}
          >
            <DialogHeader>
              <DialogTitle>Edit customer</DialogTitle>
              <DialogDescription>
                Changes apply to all of their tickets.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="c-name">Name</Label>
              <Input
                id="c-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="c-email">Email</Label>
              <Input
                id="c-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Organization</Label>
              <Select value={org} onValueChange={setOrg}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No organization</SelectItem>
                  {organizations.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="c-tags">Tags</Label>
              <Input
                id="c-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="vip, engineering"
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
    </>
  )
}
