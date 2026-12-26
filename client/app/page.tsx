import { Suspense } from "react"
import { redirect } from "next/navigation"

import { AppHeader } from "@/components/app-header"
import { Workspace } from "@/components/availability/workspace"
import { WorkspaceSkeleton } from "@/components/availability/workspace-skeleton"
import { getSessionUser } from "@/lib/session"

export default function Home() {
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
        <SignedIn />
      </Suspense>
    </div>
  )
}

async function SignedIn() {
  const user = await getSessionUser()
  if (!user) redirect("/login")
  return (
    <>
      <AppHeader user={user} />
      <Workspace userId={user.id} />
    </>
  )
}
