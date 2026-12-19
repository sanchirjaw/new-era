"use client"

import Link from "next/link"
import { notFound } from "next/navigation"
import { useEffect, useState } from "react"
import { ChevronDown, Lock, Play, Check } from "lucide-react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { PriceLine } from "@/components/nera/price"
import { Countdown } from "@/components/nera/countdown"
import { useAuth } from "@/lib/hooks/useAuth"
import type { Course, Lesson } from "@/lib/types"
import { getDisplayTitle } from "@/lib/course-utils"
import { CourseEnrollmentClient } from "./course-enrollment-client"
import { AI_COURSE_ID, AI_COURSE_ABOUT, OFFER, formatMnt, moduleDisplay } from "@/lib/site"
import { filmPoster, filmSrc } from "@/lib/films"

interface PageProps {
  params: Promise<{ id: string }>
}

type Module = { id: string; title: string; lessons: Lesson[] }

function buildModules(course: Course): Module[] {
  const lessons = course.lessons || []
  if (course.subCourses && course.subCourses.length > 0) {
    const mods: Module[] = []
    for (const sc of course.subCourses) {
      const d = moduleDisplay(sc.title || "")
      if (d.hide) continue
      const ls = lessons
        .filter((l) => l.subCourseId === sc._id || l.subCourseId === String(sc._id))
        .sort((a, b) => a.order - b.order)
      mods.push({ id: String(sc._id), title: d.title, lessons: ls })
    }
    return mods
  }
  return lessons.length ? [{ id: "all", title: "Хичээлүүд", lessons: [...lessons].sort((a, b) => a.order - b.order) }] : []
}

function LessonRow({ courseId, lesson, open }: { courseId: string; lesson: Lesson; open: boolean }) {
  const body = (
    <>
      {open ? (
        <Play className="h-4 w-4 shrink-0 text-mint" />
      ) : (
        <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
      )}
      <span className="min-w-0 flex-1 truncate text-[15px]">{lesson.title}</span>
      {lesson.isPreview && (
        <span className="shrink-0 rounded-full bg-mint/12 px-2 py-0.5 text-xs font-semibold text-mint">Үнэгүй</span>
      )}
      {!!lesson.duration && open && (
        <span className="shrink-0 text-xs text-muted-foreground tabular">{lesson.duration} мин</span>
      )}
    </>
  )
  return open ? (
    <Link
      href={`/courses/${courseId}/learn?lesson=${lesson._id}`}
      className="flex items-center gap-3 px-4 py-3 text-offwhite transition-colors hover:bg-void-3"
    >
      {body}
    </Link>
  ) : (
    <div className="flex items-center gap-3 px-4 py-3 text-grey">{body}</div>
  )
}

export default function CoursePage({ params }: PageProps) {
  const { user, loading: authLoading } = useAuth()
  const [course, setCourse] = useState<Course | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ;(async () => {
      try {
        const { id } = await params
        const res = await fetch(`/api/courses/${id}`, { cache: "no-store" })
        setCourse(res.ok ? (await res.json()).course : null)
      } catch (e) {
        console.error("Error fetching course:", e)
        setCourse(null)
      } finally {
        setLoading(false)
      }
    })()
  }, [params])

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-void">
        <Header />
        <div className="mx-auto max-w-[1320px] animate-pulse px-4 py-16 sm:px-6 lg:px-10">
          <div className="h-14 w-2/3 rounded-lg bg-void-3" />
          <div className="mt-6 h-5 w-1/2 rounded bg-void-3" />
          <div className="mt-12 aspect-video w-full max-w-3xl rounded-2xl bg-void-3" />
        </div>
      </div>
    )
  }

  if (!course) notFound()

  const id = course._id || ""
  const isAi = id === AI_COURSE_ID
  const isEnrolled = !!user?.enrolledCourses?.includes(id)
  const title = isAi ? "AI сургалт" : getDisplayTitle(course.title)
  const price = course.price || OFFER.price
  const original = course.originalPrice || (isAi ? OFFER.originalPrice : 0)
  const months = course.accessDurationMonths || (isAi ? OFFER.accessMonths : undefined)
  const modules = buildModules(course)
  const lessonCount = modules.reduce((n, m) => n + m.lessons.length, 0)

  return (
    <div className="min-h-screen bg-void text-offwhite">
      <Header />

      {/* ── Course hero ── */}
      <section className="mx-auto max-w-[1320px] px-4 pb-10 pt-10 sm:px-6 md:pt-16 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:gap-16">
          <div>
            <h1 className="font-display text-[44px] font-black leading-[0.98] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
              {title}
            </h1>
            <p className="mt-5 max-w-[40ch] text-lg leading-snug text-grey sm:text-xl">
              {isAi ? "Монгол хэл дээр AI-г алхам алхмаар сур. Зураг, видео, ChatGPT — бүгдийг нэг дор." : course.description}
            </p>
            {!isEnrolled && (
              <>
                <PriceLine price={price} originalPrice={original} months={months} showMeta={isAi} className="mt-6 text-lg" />
                <a href="#enroll" className="ne-btn-primary mt-6 w-full px-7 py-4 text-[17px] sm:w-auto lg:hidden">
                  Сургалтад элсэх — {formatMnt(price)}
                </a>
              </>
            )}
            {isEnrolled && (
              <Link href={`/courses/${id}/learn`} className="ne-btn-primary mt-6 w-full px-7 py-4 text-[17px] sm:w-auto">
                <Play className="h-5 w-5" />
                Хичээл үзэх
              </Link>
            )}
          </div>

          <div className="film-frame aspect-video rounded-2xl border border-line">
            {course.videoUrl ? (
              <video src={course.videoUrl} controls playsInline className="bg-black" />
            ) : (
              <>
                <video src={filmSrc("chono")} poster={filmPoster("chono")} autoPlay muted loop playsInline aria-hidden />
                <span className="absolute bottom-3 left-3 rounded-full bg-void/70 px-3 py-1 text-xs font-medium text-offwhite backdrop-blur">
                  «Чоно» — бүхэлдээ AI-аар хийсэн
                </span>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="ne-seam mx-auto max-w-[1320px] opacity-50" />

      {/* ── Content + enrol ── */}
      <section className="mx-auto max-w-[1320px] px-4 py-14 sm:px-6 md:py-20 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <div className="min-w-0 space-y-14">
            <div>
              <h2 className="font-display text-3xl font-black tracking-[-0.025em] sm:text-4xl">Хичээлийн тухай</h2>
              {isAi ? (
                <div className="mt-6 max-w-[62ch] space-y-4 text-[17px] leading-relaxed text-grey">
                  <p className="text-[19px] font-medium leading-snug text-offwhite">{AI_COURSE_ABOUT.lead}</p>
                  <p>{AI_COURSE_ABOUT.intro}</p>
                  <ul className="space-y-2.5 text-offwhite">
                    {AI_COURSE_ABOUT.points.map((p) => (
                      <li key={p} className="flex gap-3">
                        <Check className="mt-1 h-5 w-5 shrink-0 text-mint" aria-hidden />
                        {p}
                      </li>
                    ))}
                  </ul>
                  <p>{AI_COURSE_ABOUT.outro}</p>
                </div>
              ) : (
                <p className="mt-6 max-w-[62ch] whitespace-pre-line text-[17px] leading-relaxed text-grey">{course.description}</p>
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-3xl font-black tracking-[-0.025em] sm:text-4xl">Хичээлийн агуулга</h2>
                {lessonCount > 0 && <p className="text-sm text-muted-foreground tabular">{lessonCount} хичээл</p>}
              </div>

              {modules.length > 0 ? (
                <div className="mt-6 overflow-hidden rounded-2xl border border-line">
                  {modules.map((m, i) => {
                    const empty = m.lessons.length === 0
                    if (empty) {
                      return (
                        <div key={m.id} className={`flex items-center justify-between gap-3 px-4 py-4 sm:px-5 ${i ? "border-t border-line" : ""}`}>
                          <span className="font-display text-[17px] font-semibold text-muted-foreground">{m.title}</span>
                          <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                            Удахгүй
                          </span>
                        </div>
                      )
                    }
                    return (
                      <details key={m.id} open={i === 0} className={`group ${i ? "border-t border-line" : ""}`}>
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 hover:bg-void-2 sm:px-5 [&::-webkit-details-marker]:hidden">
                          <span className="font-display text-[17px] font-bold text-offwhite">{m.title}</span>
                          <span className="flex shrink-0 items-center gap-3 text-sm text-muted-foreground tabular">
                            {m.lessons.length} хичээл
                            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                          </span>
                        </summary>
                        <div className="divide-y divide-line border-t border-line bg-void-2/50">
                          {m.lessons.map((l, li) => (
                            <LessonRow key={l._id || li} courseId={id} lesson={l} open={isEnrolled || l.isPreview} />
                          ))}
                        </div>
                      </details>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-6 text-grey">Хичээлийн агуулга удахгүй нэмэгдэнэ.</p>
              )}
            </div>
          </div>

          {/* enrol panel */}
          <aside id="enroll" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-[24px] border border-line bg-void-2 p-6 sm:p-7">
              {!isEnrolled && (
                <>
                  <PriceLine price={price} originalPrice={original} months={months} showMeta={false} className="text-2xl" />
                  {isAi && <p className="mt-2 text-[15px] text-grey">{OFFER.deadlineLabel} · {months} сарын хандалт</p>}
                  {isAi && <Countdown compact className="mt-4" />}
                  <div className="my-6 h-px bg-line" />
                </>
              )}
              <CourseEnrollmentClient course={course} />
              <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-5 text-sm">
                {[
                  ["Хэл", "Монгол"],
                  ["Хэлбэр", "Бэлэн видео"],
                  ["Хандалт", months ? `${months} сар` : "—"],
                  ["Төхөөрөмж", "Утас, компьютер"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="mt-0.5 font-semibold text-offwhite">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>
        </div>
      </section>

      <Footer />
    </div>
  )
}
