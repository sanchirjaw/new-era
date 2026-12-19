"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { ShoppingCart, UserPlus, Play, Loader2 } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/lib/hooks/useAuth"
import { PaymentModal } from "@/components/payment-modal"
import type { Course } from "@/lib/types"

interface CourseEnrollmentClientProps {
    course: Course
}

export function CourseEnrollmentClient({ course }: CourseEnrollmentClientProps) {
    const { user, loading: authLoading, refreshUser } = useAuth()
    const [showPaymentModal, setShowPaymentModal] = useState(false)
    const [checkingPayment, setCheckingPayment] = useState(false)
    const [freePreviewMinutes, setFreePreviewMinutes] = useState(0)
    const searchParams = useSearchParams()

    // Check for payment success and verify enrollment
    useEffect(() => {
        const paymentSuccess = searchParams.get('payment_success')
        if (paymentSuccess === 'true' && user && !authLoading) {
            setCheckingPayment(true)
            checkPaymentAndEnrollment()
        }
    }, [searchParams, user, authLoading])

    const checkPaymentAndEnrollment = async () => {
        try {
            let attempts = 0
            const maxAttempts = 40 // 40 * 1500ms = 60 sec max

            while (attempts < maxAttempts) {
                const response = await fetch('/api/payments/verify-and-enroll', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Cache-Control': 'no-cache',
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        courseId: course._id
                    })
                })

                if (response.ok) {
                    const data = await response.json()
                    if (data.enrolled) {
                        await refreshUser()
                        setCheckingPayment(false)

                        // Remove the payment_success parameter to prevent infinite loop
                        const url = new URL(window.location.href)
                        url.searchParams.delete('payment_success')
                        url.searchParams.delete('t')
                        window.history.replaceState({}, '', url.toString())

                        return
                    }
                }

                attempts++
                if (attempts < maxAttempts) {
                    await new Promise(resolve => setTimeout(resolve, 1500))
                }
            }

            setCheckingPayment(false)
        } catch (error) {
            console.error("Error checking payment:", error)
            setCheckingPayment(false)
        }
    }

    // Refresh user data when component mounts (in case admin granted access)
    useEffect(() => {
        if (!authLoading) {
            refreshUser()
        }
    }, [authLoading])

    // Auto-check: if user is logged in but not enrolled, silently check for completed payment
    // This handles mobile where window.open navigates away and payment_success param is lost
    useEffect(() => {
        const isEnrolledNow = course && user?.enrolledCourses?.includes(course._id || '')
        if (user && !isEnrolledNow && !authLoading && !checkingPayment) {
            const autoCheck = async () => {
                try {
                    const res = await fetch('/api/payments/verify-and-enroll', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        body: JSON.stringify({ courseId: course._id })
                    })
                    if (res.ok) {
                        const data = await res.json()
                        if (data.enrolled) {
                            await refreshUser()
                        }
                    }
                } catch {}
            }
            autoCheck()
        }
    }, [user, authLoading])

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await fetch("/api/settings", { cache: "no-store" })
                if (response.ok) {
                    const data = await response.json()
                    setFreePreviewMinutes(Number(data.settings?.freePreviewMinutes) || 0)
                }
            } catch (error) {
                console.error("Error fetching public settings:", error)
            }
        }

        fetchSettings()
    }, [])

    // Check enrollment status
    const isLoggedIn = !!user
    const isEnrolled = course && user?.enrolledCourses?.includes(course._id || '')

    // Determine what button to show
    const getEnrollmentButton = () => {
        if (checkingPayment) {
            return (
                <div className="rounded-xl border border-line bg-void-3 p-4 text-center" role="status">
                    <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin text-mint" />
                    <p className="font-semibold text-offwhite">Төлбөр шалгаж байна...</p>
                    <p className="mt-1 text-sm text-grey">
                        Төлбөр баталгаажуулж хичээлд бүртгэж байна. Энэ нь хэдхэн секунд үргэлжилнэ.
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">Хуудсыг хаахгүй байна уу...</p>
                </div>
            )
        }

        if (!isLoggedIn) {
            return (
                <div className="space-y-3">
                    <Link href="/register" className="ne-btn-primary w-full py-4 text-[17px]">
                        <UserPlus className="h-5 w-5" />
                        Бүртгүүлээд элсэх
                    </Link>
                    <p className="text-center text-sm text-grey">
                        Бүртгэлтэй юу?{" "}
                        <Link href="/login" className="font-semibold text-offwhite underline decoration-line hover:decoration-mint">
                            Нэвтрэх
                        </Link>
                    </p>
                </div>
            )
        }

        if (isEnrolled) {
            return (
                <div className="space-y-3">
                    <p className="flex items-center gap-2 text-[15px] font-semibold text-mint">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-mint text-void">✓</span>
                        Та энэ хичээлд элссэн байна
                    </p>
                    <Link href={`/courses/${course._id}/learn`} className="ne-btn-primary w-full py-4 text-[17px]">
                        <Play className="h-5 w-5" />
                        Хичээл үзэх
                    </Link>
                </div>
            )
        }

        return (
            <div className="space-y-3">
                <button className="ne-btn-primary w-full py-4 text-[17px]" onClick={() => setShowPaymentModal(true)}>
                    <ShoppingCart className="h-5 w-5" />
                    Сургалтад элсэх — {(course?.price || 0).toLocaleString("en-US")}₮
                </button>
                {freePreviewMinutes > 0 && (
                    <Link href={`/courses/${course._id}/learn`} className="ne-btn-ghost w-full">
                        <Play className="h-4 w-4" />
                        Эхний {freePreviewMinutes} минут үнэгүй үзэх
                    </Link>
                )}
            </div>
        )
    }

    if (authLoading) {
        return (
            <div className="space-y-3">
                <div className="h-14 w-full animate-pulse rounded-xl bg-void-3"></div>
            </div>
        )
    }

    return (
        <>
            {getEnrollmentButton()}
            {showPaymentModal && (
                <PaymentModal
                    course={course}
                    onClose={() => {
                        setShowPaymentModal(false)
                        // After closing modal, check if payment was completed
                        const isAlreadyEnrolled = course && user?.enrolledCourses?.includes(course._id || '')
                        if (!isAlreadyEnrolled) {
                            setCheckingPayment(true)
                            checkPaymentAndEnrollment()
                        }
                    }}
                />
            )}
        </>
    )
}
