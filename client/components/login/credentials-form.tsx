"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import type { LoginMode } from "@/components/login/login-options"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"

const MIN_PASSWORD = 8

function describeError({ code, status }: { code?: string; status?: number }) {
  if (status === 429) return "Too many tries. Please wait a moment."
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password do not match. If you registered with Google, continue with Google."
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "This email already has an account. Log in instead."
    case "INVALID_EMAIL":
      return "Please check your email address."
    case "PASSWORD_TOO_LONG":
      return "Please use a shorter password."
    default:
      return "Something went wrong. Please try again."
  }
}

export function CredentialsForm({ mode }: { mode: LoginMode }) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const isRegister = mode === "register"

  async function submit(form: FormData) {
    const email = String(form.get("email"))
    const password = String(form.get("password"))
    const name = String(form.get("name") ?? "").trim()

    setIsPending(true)
    setMessage(null)
    const { error } = await (
      isRegister
        ? authClient.signUp.email({ name, email, password })
        : authClient.signIn.email({ email, password })
    ).catch(() => ({ error: {} }))
    if (error) {
      setMessage(describeError(error))
      setIsPending(false)
      return
    }
    router.replace("/")
    // Drops the logged-out pages the router has cached.
    router.refresh()
  }

  return (
    <form
      // Keeps a password out of the address bar if this is sent before React loads.
      method="post"
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        void submit(new FormData(event.currentTarget))
      }}
    >
      {isRegister && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            required
            maxLength={100}
          />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete={isRegister ? "new-password" : "current-password"}
          required
          minLength={isRegister ? MIN_PASSWORD : undefined}
          aria-describedby={isRegister ? "password-hint" : undefined}
        />
        {isRegister && (
          <p id="password-hint" className="text-xs text-muted-foreground">
            At least {MIN_PASSWORD} characters
          </p>
        )}
      </div>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
      <Button
        type="submit"
        variant="outline"
        className="w-full"
        disabled={isPending}
      >
        {isRegister ? "Create account" : "Log in"}
      </Button>
      <p className="text-sm text-muted-foreground">
        {isRegister ? "Already registered? " : "New here? "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {isRegister ? "Log in" : "Create an account"}
        </Link>
      </p>
    </form>
  )
}
