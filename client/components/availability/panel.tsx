import { cn } from "cn"

export function Panel({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "flex shrink-0 flex-col gap-4 rounded-xl border bg-card p-4 shadow-card xl:overflow-y-auto",
        className
      )}
      {...props}
    />
  )
}
