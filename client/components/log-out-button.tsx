"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"

export function LogOutButton() {
  const router = useRouter()
  const [status, setStatus] = useState<"idle" | "pending" | "failed">("idle")

  async function logOut() {
    setStatus("pending")
    const { error } = await authClient
      .signOut()
      .catch((error: unknown) => ({ error }))
    if (error) return setStatus("failed")
    router.replace("/login")
    // Drops the signed-in pages the router has cached.
    router.refresh()
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={logOut}
      disabled={status === "pending"}
    >
      {status === "failed" ? "Try logging out again" : "Log out"}
    </Button>
  )
}
