export const WORKSPACE_LAYOUT =
  "flex min-h-0 flex-1 flex-col gap-4 px-4 py-6 sm:px-6 xl:flex-row min-[90rem]:px-20"

export function WorkspaceSkeleton() {
  const panel = "min-h-64 rounded-xl border bg-card shadow-card"
  return (
    <div className={WORKSPACE_LAYOUT} role="status">
      <span className="sr-only">Loading your availability</span>
      <div className={`${panel} xl:w-[264px]`} />
      <div className={`${panel} flex-1`} />
      <div className={`${panel} xl:w-[304px]`} />
    </div>
  )
}
