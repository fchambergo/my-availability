import { Brand } from "@/components/brand"
import { LogOutButton } from "@/components/log-out-button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { SessionUser } from "@/lib/session"

function initials(name: string) {
  const words = name.trim().split(/\s+/)
  const letters =
    words.length > 1 ? [words[0], words[words.length - 1]] : words
  return letters.map((word) => word.charAt(0).toUpperCase()).join("")
}

export function AppHeader({ user }: { user?: SessionUser }) {
  return (
    <header className="flex h-[61px] shrink-0 items-center justify-between border-b bg-background px-4 sm:px-6 min-[90rem]:px-20">
      <Brand />
      {user && (
        <div className="flex min-w-0 items-center gap-2">
          <Avatar className="after:hidden">
            <AvatarFallback className="bg-border text-xs font-semibold text-body">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <span className="truncate text-sm font-medium max-sm:sr-only">
            {user.name}
          </span>
          <LogOutButton />
        </div>
      )}
    </header>
  )
}
