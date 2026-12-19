"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, Play } from "lucide-react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { PriceLine } from "@/components/nera/price"
import { useAuth } from "@/lib/hooks/useAuth"
import type { Course } from "@/lib/types"
import { getDisplayTitle } from "@/lib/course-utils"
import { AI_COURSE_ID, AI_COURSE_ABOUT, LESSONS_NOW, OFFER, VISIBLE_COURSE_IDS, formatMnt } from "@/lib/site"
import { filmPoster, filmSrc } from "@/lib/films"

type Tab = "all" | "enrolled" | "not-enrolled"

function CourseRow({ course, enrolled }: { course: Course; enrolled: boolean }) {
  const id = course._id || ""
  const isAi = id === AI_COURSE_ID
  const price = course.price || (isAi ? OFFER.price : 0)
  const original = course.originalPrice || (isAi ? OFFER.originalPrice : 0)
  const months = course.accessDurationMonths || (isAi ? OFFER.accessMonths : undefined)

  return (
    <article className="grid overflow-hidden rounded-[24px] border border-line bg-void-2 lg:grid-cols-[1.25fr_1fr]">
      <Link href={`/courses/${id}`} className="film-frame group aspect-video lg:aspect-auto lg:min-h-[420px]" tabIndex={-1} aria-hidden>
        {isAi ? (
          <video src={filmSrc("robot-malchin")} poster={filmPoster("robot-malchin")} autoPlay muted loop playsInline className="absolute inset-0" />
        ) : course.thumbnailUrl ? (
          <img src={course.thumbnailUrl} alt="" className="absolute inset-0" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center bg-void-3">
            <Play className="h-12 w-12 text-muted-foreground" />
          </span>
        )}
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-void/50 to-transparent" />
      </Link>

      <div className="flex flex-col p-6 sm:p-8 lg:p-10">
        <h2 className="font-display text-3xl font-black tracking-[-0.025em] sm:text-4xl">
          <Link href={`/courses/${id}`} className="hover:text-mint">
            {isAi ? "AI сургалт" : getDisplayTitle(course.title)}
          </Link>
        </h2>
        <p className="mt-3 text-[16px] leading-relaxed text-grey">
          {isAi ? AI_COURSE_ABOUT.lead : course.description}
        </p>

        {isAi && (
          <ul className="mt-6 space-y-2 text-[15px] text-offwhite">
            {LESSONS_NOW.map((l) => (
              <li key={l.title} className="flex gap-2.5">
                <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-mint" aria-hidden />
                {l.title}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto pt-8">
          {enrolled ? (
            <Link href={`/courses/${id}/learn`} className="ne-btn-primary w-full sm:w-auto">
              <Play className="h-4 w-4" />
              Хичээл үргэлжлүүлэх
            </Link>
          ) : (
            <>
              <PriceLine price={price} originalPrice={original} months={months} showMeta={isAi} className="text-lg" />
              <Link href={`/courses/${id}`} className="ne-btn-primary mt-5 w-full sm:w-auto">
                Сургалтад элсэх — {formatMnt(price)}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

export default function CoursesPage() {
  const { user, loading } = useAuth()
  const [courses, setCourses] = useState<Course[]>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [tab, setTab] = useState<Tab>("all")

  useEffect(() => {
    if (loading) return
    ;(async () => {
      try {
        const res = await fetch("/api/courses")
        if (res.ok) {
          const data = await res.json()
          const visible = (data.courses || []).filter((c: Course) => VISIBLE_COURSE_IDS.includes(c._id || ""))
          setCourses(visible)
        }
      } catch (e) {
        console.error("Error fetching courses:", e)
      } finally {
        setDataLoading(false)
      }
    })()
  }, [loading])

  const enrolledIn = (id?: string) => !!user?.enrolledCourses?.includes(id || "")
  const shown = courses.filter((c) =>
    tab === "enrolled" ? enrolledIn(c._id) : tab === "not-enrolled" ? !enrolledIn(c._id) : true,
  )

  return (
    <div className="min-h-screen bg-void text-offwhite">
      <Header />

      <section className="mx-auto max-w-[1320px] px-4 pb-8 pt-12 sm:px-6 md:pt-20 lg:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-[44px] font-black leading-none tracking-[-0.035em] sm:text-6xl lg:text-7xl">
              Хичээлүүд
            </h1>
            <p className="mt-4 max-w-[52ch] text-[17px] text-grey">
              Шинэ хичээлүүд тогтмол нэмэгдэж, бүх хичээл байнга шинэчлэгддэг. Хаанаас ч, хэзээ ч үзэх боломжтой.
            </p>
          </div>
          {user && (
            <div className="flex gap-1 rounded-full border border-line p-1" role="tablist" aria-label="Шүүлтүүр">
              {(
                [
                  ["all", "Бүгд"],
                  ["enrolled", "Миний"],
                  ["not-enrolled", "Аваагүй"],
                ] as [Tab, string][]
              ).map(([k, l]) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={tab === k}
                  onClick={() => setTab(k)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    tab === k ? "bg-offwhite text-void" : "text-grey hover:text-offwhite"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] space-y-6 px-4 pb-24 sm:px-6 lg:px-10">
        {loading || dataLoading ? (
          <div className="grid animate-pulse overflow-hidden rounded-[24px] border border-line bg-void-2 lg:grid-cols-[1.25fr_1fr]">
            <div className="aspect-video bg-void-3 lg:aspect-auto lg:min-h-[420px]" />
            <div className="space-y-4 p-10">
              <div className="h-9 w-2/3 rounded bg-void-3" />
              <div className="h-4 w-full rounded bg-void-3" />
              <div className="h-4 w-4/5 rounded bg-void-3" />
            </div>
          </div>
        ) : shown.length > 0 ? (
          shown.map((c) => <CourseRow key={c._id} course={c} enrolled={enrolledIn(c._id)} />)
        ) : (
          <div className="rounded-[24px] border border-line bg-void-2 px-6 py-16 text-center">
            <p className="font-display text-2xl font-bold">
              {tab === "enrolled" ? "Та одоогоор хичээлд элсээгүй байна" : "Хичээл олдсонгүй"}
            </p>
            <p className="mt-2 text-grey">AI сургалтын дэлгэрэнгүйг доорх товчоор үзээрэй.</p>
            <Link href={`/courses/${AI_COURSE_ID}`} className="ne-btn-primary mt-6">
              AI сургалт үзэх
            </Link>
          </div>
        )}
      </section>

      <Footer />
    </div>
  )
}
