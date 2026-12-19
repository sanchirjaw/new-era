import Link from "next/link"
import Image from "next/image"
import { ArrowRight, Check } from "lucide-react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { FilmReel } from "@/components/nera/film-reel"
import { FilmWall } from "@/components/nera/film-wall"
import { PriceLine, DiscountBadge } from "@/components/nera/price"
import { Countdown } from "@/components/nera/countdown"
import { NIcon } from "@/components/nera/icon"
import { REEL } from "@/lib/films"
import {
  AI_COURSE_ID,
  AI_COURSE_URL,
  AI_COURSE_ABOUT,
  LESSONS_NOW,
  LESSONS_SOON,
  OFFER,
  PROMISES,
  SITE,
  formatMnt,
} from "@/lib/site"

async function getOffer() {
  let price = OFFER.price
  let originalPrice = OFFER.originalPrice
  let months = OFFER.accessMonths
  try {
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.NODE_ENV === "production"
          ? SITE.url
          : "http://localhost:3000")
    const res = await fetch(`${baseUrl}/api/courses/${AI_COURSE_ID}`, { next: { revalidate: 60 } })
    if (res.ok) {
      const { course } = await res.json()
      if (course?.price) price = course.price
      if (course?.originalPrice) originalPrice = course.originalPrice
      if (course?.accessDurationMonths) months = course.accessDurationMonths
    }
  } catch {
    // keep the published offer
  }
  return { price, originalPrice, months }
}

export default async function Home() {
  const offer = await getOffer()

  return (
    <div className="min-h-screen bg-void text-offwhite">
      <Header overlay />

      {/* ══ 1 · The reel: the films are the first thing anyone sees ══ */}
      <section className="relative" aria-label="NeraV2 AI Studio">
        <div className="relative h-[54svh] min-h-[340px] overflow-hidden md:h-[100svh] md:max-h-[1000px] md:min-h-[640px]">
          <FilmReel
            slugs={REEL}
            className="[&_.reel-chapters]:inset-x-4 [&_.reel-chapters]:top-[68px] sm:[&_.reel-chapters]:inset-x-6 md:[&_.reel-chapters]:inset-x-auto md:[&_.reel-chapters]:bottom-10 md:[&_.reel-chapters]:right-10 md:[&_.reel-chapters]:top-auto md:[&_.reel-chapters]:w-[340px] lg:[&_.reel-chapters]:w-[400px]"
          />
          {/* scrims: readable text over any frame */}
          <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-void via-void/10 to-void/40 md:via-void/0" />
          <div className="pointer-events-none absolute inset-0 z-10 hidden bg-gradient-to-r from-void/85 via-void/30 to-transparent md:block" />
        </div>

        <div className="relative z-20 mx-auto -mt-16 max-w-[1320px] px-4 sm:px-6 md:absolute md:inset-x-0 md:bottom-0 md:mt-0 md:pb-14 lg:px-10 lg:pb-16">
          <div className="max-w-[680px]">
            <h1 className="rise-in font-display text-[42px] font-black leading-[0.98] tracking-[-0.035em] text-offwhite sm:text-6xl md:text-[clamp(56px,6.4vw,92px)]">
              Технологиор ирээдүйг бүтээ&nbsp;<span aria-hidden>🔥</span>
            </h1>
            <p
              className="rise-in mt-4 max-w-[34ch] text-[17px] leading-snug text-grey sm:text-xl md:mt-6"
              style={{ animationDelay: "120ms" }}
            >
              Монгол хэл дээр AI-г алхам алхмаар сур. Зураг, видео, ChatGPT — бүгдийг нэг дор.
            </p>
            <PriceLine
              price={offer.price}
              originalPrice={offer.originalPrice}
              months={offer.months}
              className="rise-in mt-5 text-[17px] sm:text-lg md:mt-7"
            />
            <div
              className="rise-in mt-6 flex flex-col gap-3 sm:flex-row md:mt-8"
              style={{ animationDelay: "240ms" }}
            >
              <Link href={AI_COURSE_URL} className="ne-btn-primary px-7 py-4 text-[17px]" data-primary-action>
                Сургалтад элсэх
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link href="/courses" className="ne-btn-ghost px-7 py-4 text-[17px]">
                Хичээлүүдийг үзэх
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 2 · Proof: every frame below was made with AI ══ */}
      <section className="mx-auto max-w-[1320px] px-4 pb-20 pt-20 sm:px-6 md:pb-28 md:pt-32 lg:px-10" aria-labelledby="films-h">
        <div className="mb-10 grid gap-5 md:mb-14 md:grid-cols-[1.2fr_1fr] md:items-end md:gap-16">
          <h2 id="films-h" className="font-display text-[34px] font-black leading-[1.02] tracking-[-0.03em] sm:text-5xl lg:text-[64px]">
            Энэ бүх кадрыг бид AI-аар хийсэн.
          </h2>
          <p className="max-w-[46ch] text-[17px] leading-relaxed text-grey">
            Камер, жүжигчин, зураг авалтын талбай байгаагүй. Монгол түүх, монгол орчныг AI-аар бүтээсэн NeraV2-ийн
            богино кинонууд. Сургалтад кино шиг видео үүсгэхийг алхам алхмаар заана.
          </p>
        </div>
        <FilmWall />
      </section>

      <div className="ne-seam mx-auto max-w-[1320px] opacity-60" />

      {/* ══ 3 · What you learn: only lessons that exist today ══ */}
      <section className="mx-auto max-w-[1320px] px-4 py-20 sm:px-6 md:py-28 lg:px-10" aria-labelledby="learn-h">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 id="learn-h" className="font-display text-[34px] font-black leading-[1.02] tracking-[-0.03em] sm:text-5xl">
              Юу сурах вэ
            </h2>
            <p className="mt-6 max-w-[44ch] text-[19px] font-medium leading-snug text-offwhite">{AI_COURSE_ABOUT.lead}</p>
            <p className="mt-4 max-w-[44ch] text-[17px] leading-relaxed text-grey">{AI_COURSE_ABOUT.outro}</p>
          </div>

          <div>
            <ul className="border-t border-line">
              {LESSONS_NOW.map((l) => (
                <li key={l.title} className="flex items-center gap-4 border-b border-line py-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-void-3 text-mint">
                    <NIcon name={l.icon} className="h-5 w-5" />
                  </span>
                  <span className="font-display text-lg font-semibold leading-snug text-offwhite sm:text-xl">{l.title}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <p className="mb-3 text-sm font-semibold text-grey">Удахгүй нэмэгдэх</p>
              <ul className="flex flex-wrap gap-2">
                {LESSONS_SOON.map((s) => (
                  <li key={s} className="rounded-full border border-line px-3.5 py-1.5 text-sm text-muted-foreground">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ══ 4 · The offer ══ */}
      <section className="px-4 pb-20 sm:px-6 md:pb-28 lg:px-10" aria-labelledby="offer-h">
        <div className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[28px] border border-line bg-void-2">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(60% 80% at 0% 100%, rgba(0,229,160,0.14), transparent 60%), radial-gradient(50% 70% at 100% 0%, rgba(123,97,255,0.18), transparent 60%)",
            }}
          />
          <div className="relative grid gap-12 p-6 sm:p-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:p-14">
            <div>
              <h2 id="offer-h" className="font-display text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-4xl">
                Шинэ жилийн урамшуулал
              </h2>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <s className="font-display text-2xl font-semibold text-muted-ink tabular sm:text-3xl">
                  {formatMnt(offer.originalPrice)}
                </s>
                <DiscountBadge price={offer.price} originalPrice={offer.originalPrice} />
              </div>
              <p className="mt-1 font-display text-[64px] font-black leading-none tracking-[-0.04em] text-mint tabular sm:text-[96px]">
                {formatMnt(offer.price)}
              </p>
              <p className="mt-4 text-lg font-medium text-offwhite">
                {OFFER.deadlineLabel} · {offer.months} сарын хандалт · шинэ хичээлүүд тэр хугацаанд үнэгүй
              </p>
              <Countdown className="mt-7" />
              <Link href={AI_COURSE_URL} className="ne-btn-primary mt-8 w-full px-7 py-4 text-[17px] sm:w-auto">
                Сургалтад элсэх — {formatMnt(offer.price)}
              </Link>
            </div>

            <ul className="self-center">
              {PROMISES.map((p, i) => (
                <li key={p.title} className={`flex gap-4 py-5 ${i ? "border-t border-line" : ""}`}>
                  <NIcon name={p.icon} className="mt-0.5 h-6 w-6 shrink-0 text-mint" />
                  <div>
                    <p className="font-display text-lg font-bold text-offwhite">{p.title}</p>
                    <p className="mt-1 text-[15px] leading-relaxed text-grey">{p.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ══ 5 · The twist ══ */}
      <section className="mx-auto max-w-[1320px] px-4 pb-24 sm:px-6 md:pb-32 lg:px-10" aria-labelledby="close-h">
        <div className="grid items-center gap-10 md:grid-cols-[auto_1fr] md:gap-16">
          <div className="relative mx-auto w-[220px] sm:w-[260px] md:mx-0">
            <div className="relative mb-4 rounded-2xl bg-offwhite px-5 py-4 font-display text-[17px] font-bold leading-snug text-void">
              Тийм ээ… намайг ч бас AI-аар хийсэн шүү.
              <span className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 bg-offwhite" aria-hidden />
            </div>
            <Image
              src="/brand/nera-wink.png"
              alt="NeraV2-ийн маскот робот нүд ирмэж байна"
              width={644}
              height={900}
              className="h-auto w-full"
            />
          </div>
          <div>
            <h2 id="close-h" className="font-display text-[34px] font-black leading-[1.02] tracking-[-0.03em] sm:text-5xl lg:text-6xl">
              Энэ сайтын бүх видео, энэ робот — бүгд AI.
              <span className="block text-mint">Та ч сурч чадна!</span>
            </h2>
            <ul className="mt-8 space-y-2 text-[17px] text-grey">
              {AI_COURSE_ABOUT.points.map((p) => (
                <li key={p} className="flex gap-3">
                  <Check className="mt-1 h-5 w-5 shrink-0 text-mint" aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href={AI_COURSE_URL} className="ne-btn-primary px-7 py-4 text-[17px]">
                Сургалтад элсэх — {formatMnt(offer.price)}
              </Link>
              <a href={SITE.messenger} target="_blank" rel="noopener noreferrer" className="ne-btn-ghost px-7 py-4 text-[17px]">
                Чатаар асуух
              </a>
            </div>
            <p className="mt-5 text-sm text-muted-foreground tabular">
              Утас: <a href={`tel:${SITE.phoneIntl}`} className="text-grey hover:text-offwhite">{SITE.phone}</a> · {SITE.hours}
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
