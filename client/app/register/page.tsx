import { Suspense } from "react"
import type { Metadata } from "next"

import {
  CheckedLoginOptions,
  LoginOptions,
} from "@/components/login/login-options"
import { LoginShell } from "@/components/login/login-shell"

export const metadata: Metadata = { title: "Register | MyAvailability" }

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <LoginShell
      title="Create your account"
      description="Your weeks, usual hours and edited days are saved to it, so they follow you to any device."
    >
      <Suspense fallback={<LoginOptions mode="register" />}>
        <CheckedLoginOptions mode="register" searchParams={searchParams} />
      </Suspense>
    </LoginShell>
  )
}
