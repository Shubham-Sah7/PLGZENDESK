import { differenceInCalendarDays, format, formatDistanceToNowStrict, isToday } from "date-fns"

export function timeAgo(date: Date) {
  return formatDistanceToNowStrict(date, { addSuffix: true })
}

export function shortDate(date: Date) {
  return isToday(date) ? format(date, "h:mm a") : format(date, "MMM d")
}

export function longDate(date: Date) {
  return format(date, "MMM d, yyyy 'at' h:mm a")
}

export function daysLeft(until: Date) {
  return Math.max(0, differenceInCalendarDays(until, new Date()))
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("")
}

const AVATAR_COLORS = [
  "bg-rose-500",
  "bg-orange-500",
  "bg-amber-500",
  "bg-emerald-600",
  "bg-teal-600",
  "bg-sky-600",
  "bg-indigo-500",
  "bg-violet-500",
  "bg-fuchsia-600",
]

export function avatarColor(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
}
