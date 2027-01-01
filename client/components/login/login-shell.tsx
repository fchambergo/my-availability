import { Brand } from "@/components/brand"
import { ProductPreview } from "@/components/login/product-preview"

/** The frame shared by the login and register pages. */
export function LoginShell({
  title,
  description,
  children,
}: {
  title: React.ReactNode
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-dvh bg-background xl:h-dvh xl:min-h-[640px]">
      <main className="flex min-w-0 flex-1 flex-col justify-between gap-8 px-6 py-8 sm:px-20 xl:overflow-y-auto">
        <Brand />
        <div className="flex max-w-[520px] flex-col gap-8">
          <div className="flex flex-col gap-4">
            <h1 className="text-[40px] leading-none sm:text-[60px]">{title}</h1>
            <p className="text-base text-body">{description}</p>
          </div>
          {children}
        </div>
        <p className="text-xs text-muted-foreground">
          From Google we only read your name, email and calendar events. We
          never change your calendar.
        </p>
      </main>
      <ProductPreview />
    </div>
  )
}
