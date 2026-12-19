import Link from "next/link"
import { Facebook, Instagram, Mail, Phone, MapPin, Clock } from "lucide-react"
import { Wordmark } from "@/components/logo"
import { SITE, AI_COURSE_URL } from "@/lib/site"

const FEATURES = ["HD видео", "Монгол хэлээр, алхам алхмаар", "Чатаар дэмжлэг (10:00–19:00)"]

export function Footer() {
  return (
    <footer className="border-t border-line bg-void">
      <div className="mx-auto max-w-[1320px] px-4 py-14 sm:px-6 md:py-20 lg:px-10">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1.2fr] md:gap-10">
          <div>
            <Link href="/" aria-label="NeraV2 AI Studio — нүүр">
              <Wordmark sub="AI STUDIO & ACADEMY" />
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-grey">
              Монгол хэл дээрх AI сургалт. Энэ сайтын бүх видеог бид AI-аар хийсэн — та ч сурч чадна.
            </p>
            <div className="mt-6 flex gap-2">
              <a
                href={SITE.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook — NeraV2 Ai studio"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-grey transition-colors hover:border-grey hover:text-offwhite"
              >
                <Facebook className="h-[18px] w-[18px]" />
              </a>
              <a
                href={SITE.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Instagram — ${SITE.instagramHandle}`}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-grey transition-colors hover:border-grey hover:text-offwhite"
              >
                <Instagram className="h-[18px] w-[18px]" />
              </a>
            </div>
          </div>

          <div>
            <h2 className="mb-4 font-display text-sm font-bold text-offwhite">Цэс</h2>
            <ul className="space-y-2.5 text-sm">
              {[
                { href: "/", label: "Нүүр" },
                { href: "/courses", label: "Хичээлүүд" },
                { href: AI_COURSE_URL, label: "AI сургалт" },
                { href: "/dashboard", label: "Миний хичээл" },
                { href: "/profile", label: "Профайл" },
              ].map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-grey transition-colors hover:text-offwhite">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="mb-4 font-display text-sm font-bold text-offwhite">Онцлог</h2>
            <ul className="space-y-2.5 text-sm text-grey">
              {FEATURES.map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-mint" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="mb-4 font-display text-sm font-bold text-offwhite">Холбоо барих</h2>
            <ul className="space-y-3 text-sm text-grey">
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                <a href={`tel:${SITE.phoneIntl}`} className="transition-colors hover:text-offwhite tabular">
                  +976 {SITE.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                <a href={`mailto:${SITE.email}`} className="break-all transition-colors hover:text-offwhite">
                  {SITE.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="tabular">{SITE.hours}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span>{SITE.city}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-line pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {SITE.fullName}</p>
          <Link href="/privacy" className="transition-colors hover:text-offwhite">
            Нууцлалын бодлого
          </Link>
        </div>
      </div>
    </footer>
  )
}
