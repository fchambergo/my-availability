import { Suspense } from "react"
import { redirect } from "next/navigation"

import { AppHeader } from "@/components/app-header"
import { Workspace } from "@/components/availability/workspace"
import { WorkspaceSkeleton } from "@/components/availability/workspace-skeleton"
import type { AvailabilitySettings } from "@/lib/availability"
import { fetchApi } from "@/lib/server-api"
import { getSessionUser } from "@/lib/session"

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-subtle xl:h-dvh xl:min-h-[760px]">
      <Suspense
        fallback={
          <>
            <AppHeader />
            <WorkspaceSkeleton />
          </>
        }
      >
        <SignedIn searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function SignedIn({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  const user = await getSessionUser()
  if (!user) redirect("/login")
  const [settings, { calendar }] = await Promise.all([
    fetchApi<AvailabilitySettings>("/settings"),
    searchParams,
  ])
  return (
    <>
      <AppHeader user={user} />
      <Workspace
        key={user.id}
        initialSettings={settings}
        connectFailed={calendar === "failed"}
      />
    </>
  )
}
