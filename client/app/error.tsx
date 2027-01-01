"use client"

import { useEffect } from "react"

import { Button } from "@/components/ui/button"

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => console.error(error), [error])

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-subtle p-6 text-center">
      <h1 className="text-lg font-medium">We could not load your availability</h1>
      <p className="text-sm text-body">
        The server is not answering. Please try again in a moment.
      </p>
      <Button onClick={retry}>Try again</Button>
    </main>
  )
}
