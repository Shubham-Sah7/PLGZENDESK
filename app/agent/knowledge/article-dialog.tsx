"use client"

import { useState, useTransition } from "react"
import { PencilIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { CATEGORY_LABEL } from "@/lib/constants"
import type { TicketCategory } from "@/lib/generated/prisma/enums"
import { deleteArticle, saveArticle } from "./actions"

type Article = {
  id: string
  title: string
  body: string
  category: TicketCategory
  published: boolean
}

export function ArticleDialog({
  mode,
  article,
}: {
  mode: "create" | "edit"
  article?: Article
}) {
  const empty = {
    title: "",
    body: "",
    category: "IT" as TicketCategory,
    published: true,
  }
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(article ?? { id: "", ...empty })
  const [pending, startTransition] = useTransition()

  function onOpenChange(o: boolean) {
    setOpen(o)
    if (o) setForm(article ?? { id: "", ...empty })
  }

  function save() {
    startTransition(async () => {
      const result = await saveArticle(article?.id ?? null, form)
      if ("error" in result) toast.error(result.error)
      else {
        toast.success(mode === "create" ? "Article added" : "Article saved")
        setOpen(false)
      }
    })
  }

  function remove() {
    if (!article) return
    startTransition(async () => {
      const result = await deleteArticle(article.id)
      if ("error" in result) toast.error(result.error)
      else {
        toast.success("Article deleted")
        setOpen(false)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {mode === "create" ? (
          <Button>
            <PlusIcon /> New article
          </Button>
        ) : (
          <Button variant="ghost" size="xs">
            <PencilIcon /> Edit
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {mode === "create" ? "New article" : "Edit article"}
            </DialogTitle>
            <DialogDescription>
              Write it the way you&apos;d explain it to a colleague. The first
              few sentences are what the AI agent quotes.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
            <div className="grid gap-2">
              <Label htmlFor="a-title">Title</Label>
              <Input
                id="a-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="How to connect to the VPN"
                maxLength={150}
              />
            </div>
            <div className="grid gap-2">
              <Label>Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) =>
                  setForm({ ...form, category: v as TicketCategory })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="a-body">Content</Label>
            <Textarea
              id="a-body"
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              rows={10}
              className="max-h-[50vh]"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={form.published}
              onCheckedChange={(published) => setForm({ ...form, published })}
            />
            Published (the AI agent can use it)
          </label>
          <DialogFooter className="sm:justify-between">
            {mode === "edit" ? (
              <Button
                type="button"
                variant="destructive"
                onClick={remove}
                disabled={pending}
              >
                Delete
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save article"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
