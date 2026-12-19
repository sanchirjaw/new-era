"use client"

import { useEffect, useRef, useState } from "react"
import { X, Facebook } from "lucide-react"
import { FILMS, filmPoster, filmSrc, type Film } from "@/lib/films"
import { SITE } from "@/lib/site"
import { cn } from "@/lib/utils"

/** Grid spans per film (mobile = 2 cols, lg = 4 cols). */
const SPAN: Record<string, string> = {
  chono: "col-span-2 row-span-2",
  "deer-uyiin-swag": "col-span-1 row-span-2",
  "erkhii-mergen": "col-span-2 row-span-2",
  "suulchiin-hurgelt": "col-span-2",
  mandarin: "col-span-2",
  ovgon: "col-span-2",
}

function Tile({ f, onOpen }: { f: Film; onOpen: (f: Film) => void }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduce) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && e.intersectionRatio > 0.45) {
          if (v.preload !== "auto") v.preload = "auto"
          v.play().catch(() => {})
        } else {
          v.pause()
        }
      },
      { threshold: [0, 0.45, 0.8] },
    )
    io.observe(v)
    return () => io.disconnect()
  }, [])

  return (
    <button
      type="button"
      onClick={() => onOpen(f)}
      className={cn(
        "film-frame group relative min-h-0 rounded-2xl text-left outline-offset-4",
        SPAN[f.slug] ?? "col-span-1",
      )}
      aria-label={`«${f.title}» — томоор үзэх`}
    >
      <video
        ref={ref}
        className="absolute inset-0 transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
        src={filmSrc(f.slug)}
        poster={filmPoster(f.slug)}
        muted
        loop
        playsInline
        preload="none"
        tabIndex={-1}
        aria-hidden
      />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-void/90 via-void/35 to-transparent" />
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 sm:p-4">
        <span className="min-w-0">
          <span className="block truncate font-display text-[15px] font-bold leading-tight text-offwhite sm:text-lg">
            {f.title}
          </span>
          <span className="mt-0.5 block text-xs font-medium text-offwhite/70">{f.kind}</span>
        </span>
      </span>
    </button>
  )
}

function Viewer({ f, onClose }: { f: Film; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = dlg.current
    if (!d) return
    d.showModal()
    const onCancel = (e: Event) => {
      e.preventDefault()
      onClose()
    }
    d.addEventListener("cancel", onCancel)
    return () => d.removeEventListener("cancel", onCancel)
  }, [onClose])

  return (
    <dialog
      ref={dlg}
      onClick={(e) => e.target === dlg.current && onClose()}
      className="m-auto w-[min(1100px,94vw)] max-w-none bg-transparent p-0 text-offwhite backdrop:bg-void/90 backdrop:backdrop-blur-sm"
      aria-label={f.title}
    >
      <div className="overflow-hidden rounded-2xl border border-line bg-void-2">
        <div className={cn("film-frame bg-black", f.vertical ? "mx-auto aspect-[9/16] max-h-[72vh]" : "aspect-video")}>
          <video src={filmSrc(f.slug)} poster={filmPoster(f.slug)} autoPlay muted loop playsInline className="!object-contain" />
        </div>
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
          <div className="max-w-xl">
            <p className="font-display text-2xl font-bold">«{f.title}»</p>
            <p className="mt-1 text-[15px] leading-relaxed text-grey">{f.line}</p>
            <p className="mt-2 text-sm text-muted-foreground">Энэ кадрын бүх дүр, орчин, гэрлийг AI-аар бүтээсэн.</p>
          </div>
          <a href={SITE.facebook} target="_blank" rel="noopener noreferrer" className="ne-btn-ghost shrink-0 text-sm">
            <Facebook className="h-4 w-4" />
            Бүтнээр нь Facebook-оос үзэх
          </a>
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Хаах"
        className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-void/70 text-offwhite backdrop-blur hover:bg-void"
      >
        <X className="h-5 w-5" />
      </button>
    </dialog>
  )
}

export function FilmWall() {
  const [open, setOpen] = useState<Film | null>(null)
  return (
    <>
      <div className="grid auto-rows-[calc((100vw-2rem-0.75rem)/2*9/16)] grid-flow-row-dense grid-cols-2 gap-3 sm:auto-rows-[calc((100vw-3rem-0.75rem)/2*9/16)] lg:auto-rows-[calc((min(100vw,1320px)-5rem-2.25rem)/4*9/16)] lg:grid-cols-4">
        {FILMS.map((f) => (
          <Tile key={f.slug} f={f} onOpen={setOpen} />
        ))}
      </div>
      {open && <Viewer f={open} onClose={() => setOpen(null)} />}
    </>
  )
}
