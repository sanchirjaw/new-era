"use client"

import { useEffect, useState } from "react"

function isInAppBrowser(): boolean {
  if (typeof window === "undefined") return false
  const ua = navigator.userAgent || ""
  return (
    /LinkedInApp/i.test(ua) ||
    /FBAN|FBAV|FB_IAB/i.test(ua) ||
    /Instagram/i.test(ua) ||
    /Twitter/i.test(ua) ||
    /Line\//i.test(ua) ||
    (/iPhone|iPad/.test(ua) && !/Safari/.test(ua) && !/Chrome/.test(ua))
  )
}

export function InAppBrowserDetector() {
  const [show, setShow] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (isInAppBrowser()) setShow(true)
  }, [])

  if (!show) return null

  const url = typeof window !== "undefined" ? window.location.href : ""

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // fallback
    }
  }

  const handleOpenBrowser = () => {
    // iOS Safari trick
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent)
    if (isIOS) {
      window.location.href = "x-safari-" + url
    } else {
      // Android: intent scheme
      window.location.href = `intent://${url.replace(/^https?:\/\//, "")}#Intent;scheme=https;package=com.android.chrome;end`
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-void/85 px-6 text-center backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-void-2 p-6 shadow-2xl">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[11px] bg-mint font-display text-2xl font-black text-void">N</span>
        <h2 className="mb-2 font-display text-xl font-bold text-offwhite">
          Браузерт нээнэ үү
        </h2>
        <p className="mb-5 text-sm leading-relaxed text-grey">
          Энэ хуудсыг зөв харахын тулд таны утасны браузерт (Safari эсвэл Chrome) нээнэ үү.
        </p>

        <button onClick={handleOpenBrowser} className="ne-btn-primary mb-3 w-full">
          Браузерт нээх
        </button>

        <button onClick={handleCopy} className="ne-btn-ghost w-full text-sm">
          {copied ? "Холбоос хуулагдлаа" : "Холбоос хуулах"}
        </button>

        <p className="mt-4 text-xs text-muted-foreground">
          Хуулсны дараа браузерынхаа хаягийн мөрөнд буулгаж нээнэ үү
        </p>
      </div>
    </div>
  )
}
