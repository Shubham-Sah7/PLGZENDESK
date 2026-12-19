"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useClerk, useSession, useSessionList, useUser } from "@clerk/nextjs"
import {
  ArrowLeftRightIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  Loader2Icon,
  LogOutIcon,
  UserCogIcon,
  UserPlusIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar"
import { avatarColor, initials } from "@/lib/format"
import { cn } from "@/lib/utils"

type SessionItem = NonNullable<
  ReturnType<typeof useSessionList>["sessions"]
>[number]

type ClerkWithEnv = ReturnType<typeof useClerk> & {
  __internal_environment?: {
    authConfig?: {
      singleSessionMode?: boolean
    }
  }
}

function getSessionInfo(session: SessionItem) {
  const u = session.user
  const pub = session.publicUserData
  const fullName =
    u?.fullName ||
    [u?.firstName ?? pub?.firstName, u?.lastName ?? pub?.lastName]
      .filter(Boolean)
      .join(" ")
  const email = u?.primaryEmailAddress?.emailAddress ?? pub?.identifier ?? ""
  const name = fullName || email.split("@")[0] || "Account"
  const imageUrl = u?.imageUrl || pub?.imageUrl || undefined
  return { name, email, imageUrl }
}

function AccountAvatar({
  name,
  imageUrl,
  className,
}: {
  name: string
  imageUrl?: string
  className?: string
}) {
  return (
    <Avatar className={cn("size-8 shrink-0 rounded-lg", className)}>
      {imageUrl ? (
        <AvatarImage src={imageUrl} alt={name} className="rounded-lg" />
      ) : null}
      <AvatarFallback
        className={cn(
          "rounded-lg text-xs font-semibold text-white",
          avatarColor(name)
        )}
      >
        {initials(name) || "U"}
      </AvatarFallback>
    </Avatar>
  )
}

function useAccountSwitcher({
  fallbackName,
  fallbackEmail,
}: {
  fallbackName?: string
  fallbackEmail?: string
}) {
  const router = useRouter()
  const clerk = useClerk()
  const { isLoaded: userLoaded, user } = useUser()
  const { isLoaded: sessionLoaded, session: activeSession } = useSession()
  const { isLoaded: listLoaded, sessions, setActive } = useSessionList()
  const [busy, setBusy] = useState(false)

  const isLoaded = userLoaded && sessionLoaded && listLoaded
  const signedInSessions = (sessions ?? []).filter(
    (s) => s.status === "active" || s.status === "pending"
  )
  const accountList =
    signedInSessions.length > 0
      ? signedInSessions
      : activeSession
        ? [activeSession]
        : []

  const singleSessionMode = (clerk as ClerkWithEnv).__internal_environment
    ?.authConfig?.singleSessionMode
  const isMultiSession = accountList.length > 1 || singleSessionMode === false

  const activeEmail =
    user?.primaryEmailAddress?.emailAddress ?? fallbackEmail ?? ""
  const activeName =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    fallbackName ||
    activeEmail.split("@")[0] ||
    "Account"
  const activeImageUrl = user?.imageUrl || undefined

  async function switchSession(sessionId: string) {
    if (!setActive || busy || sessionId === activeSession?.id) return
    setBusy(true)
    try {
      await setActive({
        session: sessionId,
        navigate: async ({ decorateUrl }) => {
          window.location.assign(decorateUrl("/agent/home"))
        },
      })
    } catch {
      toast.error("Couldn't switch accounts. Please try again.")
      setBusy(false)
    }
  }

  async function addOrSwitchAccount() {
    if (!isLoaded || busy) return
    if (isMultiSession) {
      router.push("/sign-in?switch=1")
      return
    }
    setBusy(true)
    try {
      await clerk.signOut({ redirectUrl: "/sign-in?switch=1" })
    } catch {
      toast.error("Couldn't switch accounts. Please try again.")
      setBusy(false)
    }
  }

  async function signOutCurrent() {
    if (!isLoaded || busy) return
    setBusy(true)
    try {
      if (accountList.length > 1 && activeSession) {
        await clerk.signOut({ sessionId: activeSession.id })
        window.location.assign("/agent/home")
        return
      }
      await clerk.signOut({ redirectUrl: "/sign-in" })
    } catch {
      toast.error("Couldn't sign out. Please try again.")
      setBusy(false)
    }
  }

  async function signOutAll() {
    if (!isLoaded || busy) return
    setBusy(true)
    try {
      await clerk.signOut({ redirectUrl: "/sign-in" })
    } catch {
      toast.error("Couldn't sign out. Please try again.")
      setBusy(false)
    }
  }

  function manageAccount() {
    if (!isLoaded) return
    clerk.openUserProfile()
  }

  return {
    active: { name: activeName, email: activeEmail, imageUrl: activeImageUrl },
    activeSessionId: activeSession?.id,
    accountList,
    isLoaded,
    isMultiSession,
    busy,
    switchSession,
    addOrSwitchAccount,
    signOutCurrent,
    signOutAll,
    manageAccount,
  }
}

function AccountDropdownContent({
  state,
  side,
  align = "end",
}: {
  state: ReturnType<typeof useAccountSwitcher>
  side: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
}) {
  const {
    active,
    activeSessionId,
    accountList,
    isLoaded,
    isMultiSession,
    busy,
    switchSession,
    addOrSwitchAccount,
    signOutCurrent,
    signOutAll,
    manageAccount,
  } = state

  const firstName = active.name.split(" ")[0] || "account"

  return (
    <DropdownMenuContent
      className="w-64 rounded-md"
      side={side}
      align={align}
      sideOffset={6}
    >
      <DropdownMenuLabel className="p-0 font-normal">
        <div className="flex items-center gap-2.5 px-2 py-2 text-left text-sm">
          <AccountAvatar name={active.name} imageUrl={active.imageUrl} />
          <div className="grid min-w-0 flex-1 leading-tight">
            <span className="truncate font-medium text-foreground">
              {active.name}
            </span>
            {active.email ? (
              <span className="truncate text-xs text-muted-foreground">
                {active.email}
              </span>
            ) : null}
          </div>
        </div>
      </DropdownMenuLabel>

      {isMultiSession && accountList.length > 0 ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Accounts</DropdownMenuLabel>
            {accountList.map((s) => {
              const info = getSessionInfo(s)
              const isCurrent = s.id === activeSessionId
              return (
                <DropdownMenuItem
                  key={s.id}
                  disabled={busy || !isLoaded}
                  onSelect={() => {
                    if (!isCurrent) void switchSession(s.id)
                  }}
                  className="gap-2.5 py-1.5"
                >
                  <AccountAvatar
                    name={info.name}
                    imageUrl={info.imageUrl}
                    className="size-6 rounded-md"
                  />
                  <div className="grid min-w-0 flex-1 leading-tight">
                    <span className="truncate text-xs font-medium">
                      {info.name}
                    </span>
                    {info.email ? (
                      <span className="truncate text-[11px] text-muted-foreground">
                        {info.email}
                      </span>
                    ) : null}
                  </div>
                  {isCurrent ? (
                    <CheckIcon className="size-4 shrink-0 text-primary" />
                  ) : null}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuGroup>
        </>
      ) : null}

      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem
          disabled={busy || !isLoaded}
          onSelect={() => void addOrSwitchAccount()}
        >
          {isMultiSession ? <UserPlusIcon /> : <ArrowLeftRightIcon />}
          <span>
            {isMultiSession ? "Add another account" : "Switch account"}
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={busy || !isLoaded} onSelect={manageAccount}>
          <UserCogIcon />
          <span>Manage account</span>
        </DropdownMenuItem>
      </DropdownMenuGroup>

      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem
          disabled={busy || !isLoaded}
          onSelect={() => void signOutCurrent()}
        >
          <LogOutIcon />
          <span>
            {accountList.length > 1 ? `Sign out of ${firstName}` : "Sign out"}
          </span>
        </DropdownMenuItem>
        {accountList.length > 1 ? (
          <DropdownMenuItem
            variant="destructive"
            disabled={busy || !isLoaded}
            onSelect={() => void signOutAll()}
          >
            <LogOutIcon />
            <span>Sign out all accounts</span>
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuGroup>
    </DropdownMenuContent>
  )
}

export function SidebarAccountSwitcher({
  agentName,
  agentEmail,
}: {
  agentName: string
  agentEmail: string
}) {
  const { isMobile } = useSidebar()
  const state = useAccountSwitcher({
    fallbackName: agentName,
    fallbackEmail: agentEmail,
  })

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          size="lg"
          className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
        >
          <AccountAvatar
            name={state.active.name}
            imageUrl={state.active.imageUrl}
          />
          <div className="grid min-w-0 flex-1 text-left text-xs leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-medium">{state.active.name}</span>
            <span className="truncate text-sidebar-foreground/60">
              {state.active.email}
            </span>
          </div>
          {state.busy ? (
            <Loader2Icon className="ml-auto size-4 shrink-0 animate-spin group-data-[collapsible=icon]:hidden" />
          ) : (
            <ChevronsUpDownIcon className="ml-auto size-4 shrink-0 text-sidebar-foreground/60 group-data-[collapsible=icon]:hidden" />
          )}
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <AccountDropdownContent
        state={state}
        side={isMobile ? "bottom" : "right"}
        align="end"
      />
    </DropdownMenu>
  )
}

export function CompactAccountSwitcher({
  fallbackName,
  fallbackEmail,
  avatarOnly = false,
  className,
}: {
  fallbackName?: string
  fallbackEmail?: string
  avatarOnly?: boolean
  className?: string
}) {
  const state = useAccountSwitcher({ fallbackName, fallbackEmail })

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {avatarOnly ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Account menu (${state.active.name})`}
            className={cn("size-8 rounded-full p-0", className)}
          >
            <AccountAvatar
              name={state.active.name}
              imageUrl={state.active.imageUrl}
              className="size-8 rounded-full"
            />
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className={cn("h-9 gap-2 rounded-full pr-2.5 pl-1.5", className)}
          >
            <AccountAvatar
              name={state.active.name}
              imageUrl={state.active.imageUrl}
              className="size-6 rounded-full"
            />
            <span className="max-w-36 truncate text-xs font-medium">
              {state.active.name}
            </span>
            {state.busy ? (
              <Loader2Icon className="size-3.5 animate-spin text-muted-foreground" />
            ) : (
              <ChevronsUpDownIcon className="size-3.5 text-muted-foreground" />
            )}
          </Button>
        )}
      </DropdownMenuTrigger>
      <AccountDropdownContent state={state} side="bottom" align="end" />
    </DropdownMenu>
  )
}
