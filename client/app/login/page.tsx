import { Suspense } from "react"
import type { Metadata } from "next"

import {
  CheckedLoginOptions,
  LoginOptions,
} from "@/components/login/login-options"
import { LoginShell } from "@/components/login/login-shell"

export const metadata: Metadata = { title: "Log in | MyAvailability" }

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <LoginShell
      title={
        <>
          Tell people when
          <br />
          you are free
        </>
      }
      description="Pick the weeks you want to share, adjust any day, then copy a message that is ready to send."
    >
      <Suspense fallback={<LoginOptions mode="login" />}>
        <CheckedLoginOptions mode="login" searchParams={searchParams} />
      </Suspense>
    </LoginShell>
  )
}
