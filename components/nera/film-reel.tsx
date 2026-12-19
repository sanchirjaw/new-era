"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import { film, filmPoster, filmSrc } from "@/lib/films"
import { cn } from "@/lib/utils"

const CLIP_SECONDS = 7

/**
 * The opening reel: NeraV2's own AI films play one after another, full-bleed.
 * Chapters double as a progress bar and a way to jump between films.
 */
export function FilmReel({ slugs, className }: { slugs: string[]; className?: string }) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [ready, setReady] = useState(false)
  const refs = useRef<(HTMLVideoElement | null)[]>([])

  // Respect reduced motion: start paused on the first frame.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false)
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    refs.current.forEach((v, i) => {
      if (!v) return
      if (i === active) {
        if (playing) v.play().catch(() => setPlaying(false))
        else v.pause()
      } else {
        v.pause()
      }
    })
    // warm up the next film
    const next = refs.current[(active + 1) % slugs.length]
    if (next && next.preload !== "auto") next.preload = "auto"
  }, [active, playing, ready, slugs.length])

  const go = useCallback(
    (i: number) => {
      const v = refs.current[i]
      if (v) v.currentTime = 0
      setActive(i)
    },
    [],
  )

  const current = film(slugs[active])

  return (
    <div className={cn("absolute inset-0", className)}>
      {slugs.map((slug, i) => (
        <video
          key={slug}
          ref={(el) => {
            refs.current[i] = el
          }}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out",
            i === active ? "opacity-100" : "opacity-0",
          )}
          src={filmSrc(slug)}
          poster={filmPoster(slug)}
          muted
          playsInline
          preload={i === 0 ? "auto" : "none"}
          onEnded={() => go((i + 1) % slugs.length)}
          aria-hidden={i !== active}
          tabIndex={-1}
        />
      ))}

      {/* chapters: stories-style progress + jump */}
      <div className="reel-chapters pointer-events-auto absolute z-20" data-reel-chapters>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Видеог зогсоох" : "Видеог тоглуулах"}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-offwhite/25 bg-void/40 text-offwhite backdrop-blur-sm transition-colors hover:bg-void/70"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
          </button>
          <ol className="flex flex-1 gap-1.5" aria-label="Кинонууд">
            {slugs.map((slug, i) => {
              const f = film(slug)
              const state = i < active ? "done" : i === active ? "now" : "next"
              return (
                <li key={slug} className="flex-1">
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`«${f.title}» үзэх`}
                    aria-current={i === active ? "true" : undefined}
                    className="group block w-full py-3"
                  >
                    <span className="relative block h-[3px] overflow-hidden rounded-full bg-offwhite/25 transition-[height] group-hover:h-[5px]">
                      <span
                        key={`${slug}-${active}`}
                        className="absolute inset-0 origin-left rounded-full bg-mint"
                        style={
                          state === "done"
                            ? { transform: "scaleX(1)" }
                            : state === "now"
                              ? {
                                  animation: `reel-progress ${CLIP_SECONDS}s linear both`,
                                  animationPlayState: playing && ready ? "running" : "paused",
                                }
                              : { transform: "scaleX(0)" }
                        }
                      />
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
        <p className="mt-1 text-[13px] font-medium text-offwhite/85" aria-live="polite">
          <span className="font-display font-bold text-offwhite">«{current.title}»</span>
          <span className="text-offwhite/60"> · бүхэлдээ AI-аар хийсэн</span>
        </p>
      </div>
    </div>
  )
}
