import { redirect } from "next/navigation"

import { CredentialsForm } from "@/components/login/credentials-form"
import { GoogleSignIn } from "@/components/login/google-sign-in"
import { getSessionUser } from "@/lib/session"

export type LoginMode = "login" | "register"

/** Google first, then email and password. */
export function LoginOptions({
  mode,
  googleError,
}: {
  mode: LoginMode
  googleError?: string
}) {
  return (
    <div className="flex flex-col gap-4">
      <GoogleSignIn initialError={googleError} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <hr className="flex-1" />
        or use your email
        <hr className="flex-1" />
      </div>
      <CredentialsForm mode={mode} />
    </div>
  )
}

/** The same options, once we know the visitor is logged out. */
export async function CheckedLoginOptions({
  mode,
  searchParams,
}: {
  mode: LoginMode
  searchParams: Promise<{ error?: string | string[] }>
}) {
  const [{ error }, user] = await Promise.all([searchParams, getSessionUser()])
  if (user) redirect("/")
  return <LoginOptions mode={mode} googleError={error?.toString()} />
}
