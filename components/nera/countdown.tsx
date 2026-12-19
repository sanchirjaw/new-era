"use client"

import { useEffect, useState } from "react"
import { OFFER } from "@/lib/site"
import { cn } from "@/lib/utils"

function left(deadline: number) {
  const ms = Math.max(0, deadline - Date.now())
  const s = Math.floor(ms / 1000)
  return { ms, d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}

const pad = (n: number) => String(n).padStart(2, "0")

/** Live countdown to the end of the discount. Renders nothing once it has passed. */
export function Countdown({ className, compact = false }: { className?: string; compact?: boolean }) {
  const deadline = new Date(OFFER.deadline).getTime()
  const [t, setT] = useState<ReturnType<typeof left> | null>(null)

  useEffect(() => {
    setT(left(deadline))
    const id = setInterval(() => setT(left(deadline)), 1000)
    return () => clearInterval(id)
  }, [deadline])

  if (t && t.ms === 0) return null

  const cells = [
    { v: t ? String(t.d) : "–", l: "хоног" },
    { v: t ? pad(t.h) : "––", l: "цаг" },
    { v: t ? pad(t.m) : "––", l: "минут" },
    { v: t ? pad(t.s) : "––", l: "секунд" },
  ]

  if (compact) {
    return (
      <p className={cn("text-sm font-medium text-grey tabular", className)} aria-live="off">
        Хямдрал дуустал{" "}
        <span className="font-semibold text-offwhite">
          {t ? `${t.d} хоног ${pad(t.h)}:${pad(t.m)}:${pad(t.s)}` : "…"}
        </span>
      </p>
    )
  }

  return (
    <div className={cn("", className)}>
      <p className="mb-2 text-sm font-medium text-grey">Хямдрал дуустал</p>
      <div className="flex gap-2" role="timer" aria-label="Хямдрал дуусах хүртэлх хугацаа">
        {cells.map((c) => (
          <div key={c.l} className="min-w-[64px] rounded-xl border border-line bg-void/60 px-3 py-2 text-center">
            <div className="font-display text-2xl font-bold leading-none text-offwhite tabular">{c.v}</div>
            <div className="mt-1 text-[11px] font-medium text-muted-foreground">{c.l}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
