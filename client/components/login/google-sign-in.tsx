"use client"

import { useState } from "react"
import { GoogleLogoIcon } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"

export function GoogleSignIn({ failed = false }: { failed?: boolean }) {
  const [status, setStatus] = useState<"idle" | "pending" | "failed">(
    failed ? "failed" : "idle"
  )

  async function signIn() {
    setStatus("pending")
    // On success the browser leaves for Google, so the button stays pending.
    const { error } = await authClient.signIn
      .social({
        provider: "google",
        callbackURL: "/",
        errorCallbackURL: "/login",
      })
      .catch((error: unknown) => ({ error }))
    if (error) setStatus("failed")
  }

  return (
    <>
      <Button
        className="w-full"
        onClick={signIn}
        disabled={status === "pending"}
      >
        <GoogleLogoIcon aria-hidden />
        Continue with Google
      </Button>
      {status === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          We could not log you in with Google. Please try again.
        </p>
      )}
    </>
  )
}
