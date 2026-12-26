import { CalendarCheckIcon } from "@phosphor-icons/react/ssr"

export function Brand() {
  return (
    <div className="flex items-center gap-2">
      <span className="rounded-lg bg-primary p-2 text-primary-foreground">
        <CalendarCheckIcon className="size-4" aria-hidden />
      </span>
      <span className="text-base font-medium">MyAvailability</span>
    </div>
  )
}
