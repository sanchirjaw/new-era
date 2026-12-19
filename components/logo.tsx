import { cn } from "@/lib/utils"

/** The N badge: Signal Mint, 24% corner radius, Void «N» at 72% of the badge. */
export function Logo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[24%] bg-mint font-display font-black leading-none text-void [container-type:size]",
        className,
      )}
    >
      <span className="text-[72cqh] leading-none" style={{ marginTop: "-0.04em" }}>
        N
      </span>
    </span>
  )
}

/** Horizontal lockup: badge + «NeraV2» + «AI STUDIO». */
export function Wordmark({
  sub = "AI STUDIO",
  size = "md",
}: {
  sub?: string
  size?: "md" | "lg"
}) {
  const lg = size === "lg"
  return (
    <span className="inline-flex items-center gap-2.5">
      <Logo className={lg ? "h-12 w-12" : "h-9 w-9"} />
      <span className="flex flex-col leading-none">
        <span className={cn("font-display font-bold tracking-[-0.02em] text-offwhite", lg ? "text-[28px]" : "text-[19px]")}>
          NeraV2
        </span>
        <span className={cn("mt-1 font-semibold tracking-[0.16em] text-mint", lg ? "text-[11px]" : "text-[9.5px]")}>
          {sub}
        </span>
      </span>
    </span>
  )
}
