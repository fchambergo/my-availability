"use client"

import { useState } from "react"
import { GoogleLogoIcon } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"

/** `initialError` is the code Google login came back to this page with. */
export function GoogleSignIn({ initialError }: { initialError?: string }) {
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState(initialError)

  async function signIn() {
    setIsPending(true)
    setError(undefined)
    // On success the browser leaves for Google, so the button stays pending.
    const result = await authClient.signIn
      .social({
        provider: "google",
        callbackURL: "/",
        errorCallbackURL: "/login",
      })
      .catch((error: unknown) => ({ error }))
    if (result.error) {
      setError("failed")
      setIsPending(false)
    }
  }

  return (
    <>
      <Button className="w-full" onClick={signIn} disabled={isPending}>
        <GoogleLogoIcon aria-hidden />
        Continue with Google
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error === "account_not_linked"
            ? "This email already has a password. Log in with it below, then connect Google Calendar."
            : "We could not log you in with Google. Please try again."}
        </p>
      )}
    </>
  )
}
