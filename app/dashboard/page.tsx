"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { BookOpen, Play, RefreshCw, Clock } from "lucide-react"
import { AI_COURSE_ID } from "@/lib/site"
import { filmPoster } from "@/lib/films"
import type { Course } from "@/lib/types"
import { useAuth } from "@/lib/hooks/useAuth"
import { useRouter } from "next/navigation"
import { CourseCard } from "@/components/course/CourseCard"

interface CourseWithProgress extends Course {
  progress?: number
  completedLessons?: number
  enrollmentId?: string
  expiresAt?: string | null
}

interface Stats {
  enrolledCourses: number
  completedLessons: number
  totalProgress: number
  averageProgress: number
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [courses, setCourses] = useState<CourseWithProgress[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()


  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true)
        
        // Check authentication
        const authCheck = await fetch('/api/auth/me')
        
        if (!authCheck.ok) {
          router.push('/login')
          return
        }

        // Fetch user-specific courses and stats in parallel
        const [coursesRes, statsRes] = await Promise.all([
          fetch('/api/auth/my-courses'),
          fetch('/api/auth/my-stats')
        ])

        if (coursesRes.ok && statsRes.ok) {
          const [coursesData, statsData] = await Promise.all([
            coursesRes.json(),
            statsRes.json()
          ])

          console.log("Dashboard courses data:", coursesData)
          console.log("Dashboard stats data:", statsData)

          setCourses(coursesData.courses || [])
          setStats(statsData.stats)
        }
      } catch (error) {
        console.error("Dashboard fetch error:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [router])

  // Refresh dashboard data when page becomes visible (e.g., returning from learn page)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Page became visible, refresh data
        const fetchDashboardData = async () => {
          try {
            const [coursesRes, statsRes] = await Promise.all([
              fetch('/api/auth/my-courses'),
              fetch('/api/auth/my-stats')
            ])

            if (coursesRes.ok && statsRes.ok) {
              const [coursesData, statsData] = await Promise.all([
                coursesRes.json(),
                statsRes.json()
              ])

              setCourses(coursesData.courses || [])
              setStats(statsData.stats)
            }
          } catch (error) {
            console.error("Dashboard refresh error:", error)
          }
        }
        fetchDashboardData()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])



  const refresh = async () => {
    try {
      setLoading(true)
      const [coursesRes, statsRes] = await Promise.all([fetch("/api/auth/my-courses"), fetch("/api/auth/my-stats")])
      if (coursesRes.ok && statsRes.ok) {
        const [coursesData, statsData] = await Promise.all([coursesRes.json(), statsRes.json()])
        setCourses(coursesData.courses || [])
        setStats(statsData.stats)
      }
    } catch (error) {
      console.error("Manual refresh error:", error)
    } finally {
      setLoading(false)
    }
  }

  const titleOf = (c: Course) => (c._id?.toString() === AI_COURSE_ID ? "AI сургалт" : c.title)
  const [current, ...rest] = courses
  const firstName = user?.name?.split(" ")[0]

  return (
    <div className="min-h-screen bg-void text-offwhite">
      <Header />
      <main className="mx-auto max-w-[1320px] px-4 pb-24 pt-10 sm:px-6 md:pt-14 lg:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-[40px] font-black leading-none tracking-[-0.035em] sm:text-6xl">
              {firstName ? `Сайн уу, ${firstName}` : "Миний хичээл"}
            </h1>
            <p className="mt-3 text-[17px] text-grey">Өнөөдөр нэг хичээл үзэхэд л хангалттай. Үргэлжлүүлье.</p>
          </div>
          <button onClick={refresh} className="ne-btn-ghost self-start text-sm md:self-auto" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Шинэчлэх
          </button>
        </div>

        {stats && (
          <dl className="mt-10 grid grid-cols-3 overflow-hidden rounded-2xl border border-line">
            {[
              ["Элссэн хичээл", stats.enrolledCourses],
              ["Дуусгасан хичээл", stats.completedLessons],
              ["Дундаж явц", `${Math.round(stats.averageProgress || 0)}%`],
            ].map(([k, v], i) => (
              <div key={k as string} className={`px-4 py-5 sm:px-6 ${i ? "border-l border-line" : ""}`}>
                <dt className="text-xs text-muted-foreground sm:text-sm">{k}</dt>
                <dd className="mt-1 font-display text-2xl font-black tabular sm:text-3xl">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        {loading && courses.length === 0 ? (
          <div className="mt-10 h-[320px] animate-pulse rounded-[24px] border border-line bg-void-2" />
        ) : current ? (
          <>
            <h2 className="mb-5 mt-14 font-display text-2xl font-bold">Үргэлжлүүлэх</h2>
            <article className="grid overflow-hidden rounded-[24px] border border-line bg-void-2 lg:grid-cols-[1.3fr_1fr]">
              <Link href={`/courses/${current._id}/learn`} className="film-frame group aspect-video lg:aspect-auto lg:min-h-[340px]">
                <img
                  src={current.thumbnailUrl || filmPoster("robot-malchin")}
                  alt=""
                  className="absolute inset-0 transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-void/30">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-mint text-void shadow-[0_12px_40px_-8px_rgba(0,229,160,0.6)] transition-transform group-hover:scale-110">
                    <Play className="ml-1 h-7 w-7" fill="currentColor" />
                  </span>
                </span>
              </Link>
              <div className="flex flex-col p-6 sm:p-8">
                <h3 className="font-display text-3xl font-black tracking-[-0.025em]">{titleOf(current)}</h3>
                <div className="mt-6">
                  <div className="mb-2 flex justify-between text-sm text-grey tabular">
                    <span>Явц</span>
                    <span className="font-semibold text-offwhite">{Math.round(current.progress || 0)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-void-3">
                    <div className="h-full rounded-full bg-mint" style={{ width: `${Math.round(current.progress || 0)}%` }} />
                  </div>
                </div>
                {current.expiresAt && (
                  <p className="mt-4 flex items-center gap-2 text-sm text-grey tabular">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    Хандалт {new Date(current.expiresAt).toLocaleDateString("mn-MN")} хүртэл
                  </p>
                )}
                <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row">
                  <Link href={`/courses/${current._id}/learn`} className="ne-btn-primary">
                    <Play className="h-4 w-4" fill="currentColor" />
                    {(current.progress || 0) > 0 ? "Үргэлжлүүлэх" : "Эхлэх"}
                  </Link>
                  <Link href={`/courses/${current._id}`} className="ne-btn-ghost">
                    Хичээлийн агуулга
                  </Link>
                </div>
              </div>
            </article>

            {rest.length > 0 && (
              <>
                <h2 className="mb-5 mt-14 font-display text-2xl font-bold">Бусад хичээл</h2>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {rest.map((course) => (
                    <CourseCard
                      key={course._id}
                      id={course._id?.toString() || ""}
                      title={titleOf(course)}
                      description={course.description}
                      thumbnailUrl={course.thumbnailUrl}
                      isEnrolled={true}
                      expiresAt={course.expiresAt}
                      progressPct={course.progress || 0}
                      teacherBadge={course.category}
                      onOpen={(id) => router.push(`/courses/${id}`)}
                      onContinue={(id) => router.push(`/courses/${id}/learn`)}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="mt-12 rounded-[24px] border border-line bg-void-2 px-6 py-16 text-center">
            <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="font-display text-2xl font-bold">Одоогоор элссэн хичээл алга</h3>
            <p className="mx-auto mt-2 max-w-md text-grey">AI сургалтад элсээд өнөөдрөөс эхлээрэй.</p>
            <Link href={`/courses/${AI_COURSE_ID}`} className="ne-btn-primary mt-6">
              AI сургалт үзэх
            </Link>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
