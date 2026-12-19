"use client"

import { useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
const MarkdownPreview = dynamic(() => import("@uiw/react-markdown-preview"), { ssr: false })
import { useParams, useRouter, useSearchParams } from "next/navigation"
import {
  Play, Clock, ChevronLeft, Check, Lock,
  Video, UserPlus, ShoppingCart, ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, X, ListVideo,
} from "lucide-react"
import { Logo } from "@/components/logo"
import { moduleDisplay, formatMnt } from "@/lib/site"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/hooks/useAuth"
import { useToast } from "@/hooks/use-toast"
import type { Course, Lesson } from "@/lib/types"
import Link from "next/link"
import { PaymentModal } from "@/components/payment-modal"

interface EnrolledCourse {
  courseId: string
  enrolledAt: string
  isActive: boolean
}

export default function LearnPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading: authLoading, refreshUser } = useAuth()
  const { toast } = useToast()
  const [course, setCourse] = useState<Course | null>(null)
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([])
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)
  const [subCourses, setSubCourses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set())
  const [freePreviewMinutes, setFreePreviewMinutes] = useState(0)
  const [previewSecondsWatched, setPreviewSecondsWatched] = useState(0)
  const [previewExpired, setPreviewExpired] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [videoReady, setVideoReady] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const courseResponse = await fetch(`/api/courses/${params.id}`)
        if (!courseResponse.ok) throw new Error("Failed to fetch course")
        const courseData = await courseResponse.json()
        const targetCourse = courseData.course as Course | null
        if (!targetCourse) throw new Error("Course not found")

        setCourse(targetCourse)

        try {
          const settingsResponse = await fetch("/api/settings", { cache: "no-store" })
          if (settingsResponse.ok) {
            const settingsData = await settingsResponse.json()
            setFreePreviewMinutes(Number(settingsData.settings?.freePreviewMinutes) || 0)
          }
        } catch {}

        if (user) {
          const courseId = params.id as string
          if (user.enrolledCourses?.includes(courseId)) {
            setEnrolledCourses([{ courseId, enrolledAt: new Date().toISOString(), isActive: true }])
          }
        }

        if (targetCourse.subCourses && targetCourse.subCourses.length > 0) {
          setSubCourses(targetCourse.subCourses)
          // Expand all sections by default
          setExpandedSections(new Set(targetCourse.subCourses.map((sc: any) => sc._id)))
        }

        const lessonParam = searchParams.get('lesson')
        if (lessonParam && targetCourse.lessons) {
          const specific = targetCourse.lessons.find((l: Lesson) => l._id === lessonParam)
          setSelectedLesson(specific || targetCourse.lessons[0] || null)
        } else if (targetCourse.lessons?.length > 0) {
          setSelectedLesson(targetCourse.lessons[0])
        }

        if (user && targetCourse._id) {
          try {
            const progressResponse = await fetch(`/api/auth/progress?courseId=${targetCourse._id}`, { credentials: 'include' })
            if (progressResponse.ok) {
              const progressData = await progressResponse.json()
              if (progressData.completedLessons) setCompletedLessons(new Set(progressData.completedLessons))
            }
          } catch {}
        }
      } catch (error) {
        console.error("Error fetching course data:", error)
        router.push("/courses")
      } finally {
        setLoading(false)
      }
    }

    if (params.id && !authLoading) fetchData()
  }, [params.id, user, authLoading, router, searchParams])

  useEffect(() => {
    if (user && !authLoading) refreshUser()
  }, [user?.id, authLoading])

  const hasAccess = (courseId: string) => {
    if (user?.role === 'admin') return true
    return user?.enrolledCourses?.includes(courseId) || false
  }

  const previewLimitSeconds = useMemo(() => Math.max(0, freePreviewMinutes * 60), [freePreviewMinutes])
  const userHasAccess = hasAccess(course?._id || '')
  const canUseFreePreview = !!user && !userHasAccess && previewLimitSeconds > 0
  const remainingPreviewSeconds = Math.max(0, previewLimitSeconds - previewSecondsWatched)
  const shouldShowVideo = !!selectedLesson?.videoUrl && (userHasAccess || (canUseFreePreview && !previewExpired))

  useEffect(() => { setPreviewSecondsWatched(0); setPreviewExpired(false) }, [course?._id])
  useEffect(() => { setVideoReady(false) }, [selectedLesson?._id])

  useEffect(() => {
    if (!canUseFreePreview || previewExpired || !selectedLesson?.videoUrl) return
    const timer = window.setInterval(() => {
      setPreviewSecondsWatched((current) => {
        const next = current + 1
        if (next >= previewLimitSeconds) {
          window.clearInterval(timer)
          setPreviewExpired(true)
          setShowPaymentModal(true)
          return previewLimitSeconds
        }
        return next
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [canUseFreePreview, previewExpired, previewLimitSeconds, selectedLesson?.videoUrl])

  const handleMarkAsDone = async (lessonId: string) => {
    try {
      const response = await fetch('/api/auth/progress/mark-complete', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId, courseId: course?._id })
      })
      if (response.ok) {
        setCompletedLessons(prev => new Set([...prev, lessonId]))
        toast({ title: "✓ Дууслаа гэж тэмдэглэлээ" })
      }
    } catch {}
  }

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev)
      next.has(sectionId) ? next.delete(sectionId) : next.add(sectionId)
      return next
    })
  }

  // Progress calculation
  const totalLessons = course?.lessons?.length || 0
  const completedCount = completedLessons.size
  const progressPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0

  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-void">
        <div className="flex flex-col items-center gap-4">
          <Logo className="h-12 w-12 animate-pulse" />
          <p className="text-sm text-muted-foreground">Хичээл ачааллаж байна…</p>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="flex h-screen items-center justify-center bg-void text-offwhite">
        <p>Хичээл олдсонгүй</p>
      </div>
    )
  }

  if (!userHasAccess && !canUseFreePreview) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-void p-6">
        <div className="w-full max-w-sm rounded-[24px] border border-line bg-void-2 p-8 text-center">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-void-3 text-mint">
            {user ? <Lock className="h-6 w-6" /> : <UserPlus className="h-6 w-6" />}
          </span>
          <h1 className="font-display text-2xl font-bold text-offwhite">
            {user ? "Хандах эрх байхгүй" : "Нэвтрэх шаардлагатай"}
          </h1>
          <p className="mb-7 mt-2 text-sm text-grey">
            {user ? "Энэ хичээлийг үзэхийн тулд сургалтад элсэнэ үү." : "Хичээлийг үзэхийн тулд нэвтэрнэ үү."}
          </p>
          <div className="space-y-3">
            {!user ? (
              <>
                <Link href="/register" className="ne-btn-primary w-full">
                  <UserPlus className="h-4 w-4" />
                  Бүртгүүлэх
                </Link>
                <Link href="/login" className="ne-btn-ghost w-full">
                  Нэвтрэх
                </Link>
              </>
            ) : (
              <Link href={`/courses/${course._id}`} className="ne-btn-primary w-full">
                <ShoppingCart className="h-4 w-4" />
                {course.price ? `Сургалтад элсэх — ${formatMnt(course.price)}` : "Сургалтад элсэх"}
              </Link>
            )}
            <Link
              href={`/courses/${course._id}`}
              className="flex items-center justify-center gap-1 py-2 text-sm text-muted-foreground hover:text-offwhite"
            >
              <ChevronLeft className="h-4 w-4" />
              Буцах
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const ordered = [...(course.lessons || [])].sort((a, b) => a.order - b.order)
  const currentIdx = ordered.findIndex((l) => l._id === selectedLesson?._id)
  const prevLesson = currentIdx > 0 ? ordered[currentIdx - 1] : null
  const nextLesson = currentIdx >= 0 && currentIdx < ordered.length - 1 ? ordered[currentIdx + 1] : null
  const selectedDone = !!selectedLesson?._id && completedLessons.has(selectedLesson._id)

  const pick = (l: Lesson | null) => {
    if (!l) return
    setSelectedLesson(l)
    setMobileMenuOpen(false)
  }

  const LessonButton = ({ lesson }: { lesson: Lesson }) => {
    const isActive = selectedLesson?._id === lesson._id
    const isDone = lesson._id ? completedLessons.has(lesson._id) : false
    return (
      <button
        onClick={() => pick(lesson)}
        aria-current={isActive ? "true" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
          isActive ? "bg-void-3" : "hover:bg-void-3/60",
        )}
      >
        <span
          className={cn(
            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
            isDone ? "border-mint bg-mint text-void" : isActive ? "border-mint text-mint" : "border-line-strong text-muted-foreground",
          )}
        >
          {isDone ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <Play className="ml-0.5 h-2.5 w-2.5" fill="currentColor" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate text-[14px] leading-snug", isActive ? "font-semibold text-offwhite" : "text-grey")}>
            {lesson.title}
          </span>
          <span className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground tabular">
            {!!lesson.duration && `${lesson.duration} мин`}
            {lesson.isPreview && <span className="font-semibold text-mint">Үнэгүй</span>}
          </span>
        </span>
      </button>
    )
  }

  const loose = ordered.filter((l) => !l.subCourseId || !subCourses.find((sc) => sc._id === l.subCourseId))

  const lessonListContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-line p-5">
        <Link
          href={`/courses/${course._id}`}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-offwhite"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Сургалтын хуудас
        </Link>
        <h2 className="line-clamp-2 font-display text-lg font-bold leading-snug text-offwhite">
          {course._id === "68b5a1553e2a11728224de34" ? "AI сургалт" : course.title}
        </h2>
        <div className="mt-4">
          <div className="mb-2 flex justify-between text-xs text-muted-foreground tabular">
            <span>
              {completedCount}/{totalLessons} хичээл дууссан
            </span>
            <span className="font-semibold text-offwhite">{progressPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-void-3">
            <div
              className="h-full rounded-full bg-mint transition-[width] duration-700 ease-[var(--ease-out-expo)]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Хичээлийн жагсаалт">
        {subCourses.map((subCourse) => {
          const d = moduleDisplay(subCourse.title || "")
          const sectionLessons = ordered.filter((l) => l.subCourseId === subCourse._id)
          if (d.hide || sectionLessons.length === 0) return null
          const isExpanded = expandedSections.has(subCourse._id)
          const doneInSection = sectionLessons.filter((l) => l._id && completedLessons.has(l._id)).length
          return (
            <div key={subCourse._id}>
              <button
                onClick={() => toggleSection(subCourse._id)}
                aria-expanded={isExpanded}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-void-3/60"
              >
                <span className="truncate pr-2 font-display text-[15px] font-bold text-offwhite">{d.title}</span>
                <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground tabular">
                  {doneInSection}/{sectionLessons.length}
                  {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                </span>
              </button>
              {isExpanded && (
                <div className="mb-2 space-y-0.5">
                  {sectionLessons.map((lesson) => (
                    <LessonButton key={lesson._id} lesson={lesson} />
                  ))}
                </div>
              )}
            </div>
          )
        })}
        {loose.map((lesson) => (
          <LessonButton key={lesson._id} lesson={lesson} />
        ))}
      </nav>
    </div>
  )

  return (
    <div className="flex h-screen w-full overflow-hidden bg-void text-offwhite">
      {/* ── Sidebar (desktop) ── */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col overflow-hidden border-r border-line bg-void-2 transition-[width] duration-300 md:flex",
          sidebarOpen ? "md:w-[320px]" : "md:w-0 border-r-0",
        )}
      >
        <div className="w-[320px] flex-1 overflow-hidden">{lessonListContent}</div>
      </aside>

      {/* ── Lesson list drawer (mobile) ── */}
      <div className={cn("fixed inset-0 z-50 flex md:hidden", mobileMenuOpen ? "visible" : "invisible")}>
        <div
          className={cn("absolute inset-0 bg-void/80 backdrop-blur-sm transition-opacity duration-300", mobileMenuOpen ? "opacity-100" : "opacity-0")}
          onClick={() => setMobileMenuOpen(false)}
        />
        <div
          className={cn(
            "relative flex h-full w-[86vw] max-w-sm flex-col overflow-hidden border-r border-line bg-void-2 transition-transform duration-300 ease-[var(--ease-out-expo)]",
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <button
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Хаах"
            className="absolute right-3 top-3 z-10 rounded-full p-2 text-muted-foreground hover:bg-void-3 hover:text-offwhite"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex-1 overflow-hidden">{lessonListContent}</div>
        </div>
      </div>

      {/* ── Main ── */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 items-center gap-3 border-b border-line bg-void/90 px-4 py-3 backdrop-blur md:px-6">
          <button
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label={sidebarOpen ? "Жагсаалт хураах" : "Жагсаалт нээх"}
            className="hidden rounded-lg p-2 text-muted-foreground transition-colors hover:bg-void-3 hover:text-offwhite md:flex"
          >
            {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </button>
          <Link href="/" aria-label="Нүүр" className="md:hidden">
            <Logo className="h-8 w-8" />
          </Link>
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-grey">
            <span className="hidden text-muted-foreground md:inline">
              {currentIdx >= 0 ? `${currentIdx + 1}/${ordered.length} · ` : ""}
            </span>
            {selectedLesson?.title || course.title}
          </p>
          {canUseFreePreview && (
            <div className="flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300 tabular">
              <Clock className="h-3 w-3" />
              Үнэгүй: {Math.floor(remainingPreviewSeconds / 60)}:{String(remainingPreviewSeconds % 60).padStart(2, "0")}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto pb-24 md:pb-10">
          <div className="mx-auto max-w-[1040px] px-4 py-5 md:px-8 md:py-8">
            {/* Video */}
            <div className="overflow-hidden rounded-2xl border border-line bg-black">
              <div className="relative" style={{ paddingBottom: "56.25%" }}>
                {shouldShowVideo ? (
                  videoReady ? (
                    <iframe
                      key={selectedLesson?._id}
                      src={`${selectedLesson?.videoUrl}${selectedLesson?.videoUrl?.includes("?") ? "&" : "?"}autoplay=1`}
                      className="absolute inset-0 h-full w-full"
                      allowFullScreen
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      title={selectedLesson?.title}
                    />
                  ) : (
                    <button
                      className="group absolute inset-0 flex items-center justify-center bg-void"
                      onClick={() => setVideoReady(true)}
                      aria-label="Хичээл тоглуулах"
                    >
                      {selectedLesson?.thumbnailUrl && (
                        <img src={selectedLesson.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
                      )}
                      <span className="relative z-10 flex flex-col items-center gap-3">
                        <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-mint text-void shadow-[0_12px_40px_-8px_rgba(0,229,160,0.6)] transition-transform duration-300 group-hover:scale-110">
                          <Play className="ml-1 h-8 w-8" fill="currentColor" />
                        </span>
                        <span className="text-sm font-semibold text-offwhite/90">Тоглуулах</span>
                      </span>
                    </button>
                  )
                ) : previewExpired ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-void p-6">
                    <div className="max-w-sm space-y-4 text-center">
                      <Lock className="mx-auto h-10 w-10 text-muted-foreground" />
                      <div>
                        <h3 className="font-display text-xl font-bold">Үнэгүй хугацаа дууслаа</h3>
                        <p className="mt-1 text-sm text-grey">Үргэлжлүүлэн үзэхийн тулд сургалтад элсэнэ үү.</p>
                      </div>
                      <button className="ne-btn-primary" onClick={() => setShowPaymentModal(true)}>
                        <ShoppingCart className="h-4 w-4" />
                        {course.price ? `Сургалтад элсэх — ${formatMnt(course.price)}` : "Сургалтад элсэх"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-void-2 text-muted-foreground">
                    <div className="text-center">
                      <Video className="mx-auto mb-2 h-10 w-10" />
                      <p className="text-sm">Хичээл сонгоно уу</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {selectedLesson && (
              <>
                <div className="mt-6 flex flex-col gap-4 md:mt-8 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <h1 className="font-display text-2xl font-black leading-tight tracking-[-0.02em] md:text-[32px]">
                      {selectedLesson.title}
                    </h1>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground tabular">
                      {!!selectedLesson.duration && (
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          {selectedLesson.duration} мин
                        </span>
                      )}
                      {selectedLesson.isPreview && (
                        <span className="rounded-full bg-mint/12 px-2 py-0.5 text-xs font-semibold text-mint">Үнэгүй</span>
                      )}
                    </div>
                  </div>
                  {userHasAccess && selectedLesson._id && (
                    selectedDone ? (
                      <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-mint/12 px-4 py-2.5 text-sm font-semibold text-mint">
                        <Check className="h-4 w-4" strokeWidth={3} />
                        Дууссан
                      </span>
                    ) : (
                      <button
                        onClick={() => selectedLesson._id && handleMarkAsDone(selectedLesson._id)}
                        className="ne-btn-ghost shrink-0 self-start text-sm"
                      >
                        <Check className="h-4 w-4" strokeWidth={3} />
                        Дуусгасан гэж тэмдэглэх
                      </button>
                    )
                  )}
                </div>

                {selectedLesson.description && (
                  <p className="mt-6 max-w-[68ch] text-[16px] leading-relaxed text-grey">{selectedLesson.description}</p>
                )}
                {selectedLesson.content && (
                  <div
                    data-color-mode="dark"
                    className="nera-md mt-6 rounded-2xl border border-line bg-void-2 p-5 text-[15px] md:p-6"
                  >
                    <MarkdownPreview source={selectedLesson.content} style={{ background: "transparent", color: "var(--grey)" }} />
                  </div>
                )}

                {/* Prev / next */}
                <div className="mt-10 hidden gap-3 border-t border-line pt-6 md:grid md:grid-cols-2">
                  {prevLesson ? (
                    <button
                      onClick={() => pick(prevLesson)}
                      className="group rounded-2xl border border-line p-4 text-left transition-colors hover:border-line-strong hover:bg-void-2"
                    >
                      <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Өмнөх хичээл
                      </span>
                      <span className="mt-1 block truncate font-semibold text-grey group-hover:text-offwhite">{prevLesson.title}</span>
                    </button>
                  ) : (
                    <span />
                  )}
                  {nextLesson && (
                    <button
                      onClick={() => pick(nextLesson)}
                      className="group rounded-2xl border border-mint/40 bg-mint/[0.06] p-4 text-right transition-colors hover:bg-mint/10"
                    >
                      <span className="flex items-center justify-end gap-1 text-xs font-semibold text-mint">
                        Дараагийн хичээл
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                      <span className="mt-1 block truncate font-semibold text-offwhite">{nextLesson.title}</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* ── Mobile bottom nav ── */}
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-line bg-void-2/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <button
          onClick={() => pick(prevLesson)}
          disabled={!prevLesson}
          className="flex items-center justify-center gap-1 py-4 text-sm font-medium text-grey disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
          Өмнөх
        </button>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex items-center justify-center gap-1.5 border-x border-line py-4 text-sm font-semibold text-mint"
        >
          <ListVideo className="h-4 w-4" />
          Хичээлүүд
        </button>
        <button
          onClick={() => pick(nextLesson)}
          disabled={!nextLesson}
          className="flex items-center justify-center gap-1 py-4 text-sm font-semibold text-offwhite disabled:opacity-30"
        >
          Дараах
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {showPaymentModal && course && (
        <PaymentModal
          course={course}
          onClose={() => {
            setShowPaymentModal(false)
            refreshUser()
          }}
        />
      )}
    </div>
  )
}
