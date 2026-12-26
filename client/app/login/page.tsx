import { Suspense } from "react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { Brand } from "@/components/brand"
import { GoogleSignIn } from "@/components/login/google-sign-in"
import { ProductPreview } from "@/components/login/product-preview"
import { getSessionUser } from "@/lib/session"

export const metadata: Metadata = { title: "Log in | MyAvailability" }

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="flex min-h-dvh bg-background xl:h-dvh xl:min-h-[640px]">
      <main className="flex min-w-0 flex-1 flex-col justify-between gap-12 px-6 py-8 sm:px-20">
        <Brand />
        <div className="flex max-w-[520px] flex-col gap-8">
          <div className="flex flex-col gap-4">
            <h1 className="text-[40px] leading-none sm:text-[60px]">
              Tell people when
              <br />
              you are free
            </h1>
            <p className="text-base text-body">
              Pick the weeks you want to share, adjust any day, then copy a
              message that is ready to send.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Suspense fallback={<GoogleSignIn />}>
              <SignInWithStatus searchParams={searchParams} />
            </Suspense>
            <p className="text-sm text-muted-foreground">
              New here? This creates your account. Already registered? It logs
              you in.
            </p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          We only use your name and email from Google.
        </p>
      </main>
      <ProductPreview />
    </div>
  )
}

async function SignInWithStatus({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const [{ error }, user] = await Promise.all([searchParams, getSessionUser()])
  if (user) redirect("/")
  return <GoogleSignIn failed={Boolean(error)} />
}
