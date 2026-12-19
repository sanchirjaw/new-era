"use client"

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Header } from "@/components/header"
import { CheckCircle } from "lucide-react"

export default function PaymentSuccessPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [paymentDetails, setPaymentDetails] = useState<any>(null)

  useEffect(() => {
    const paymentId = searchParams.get("paymentId")
    if (!paymentId) {
      router.push("/")
      return
    }

    const checkPayment = async () => {
      try {
        const response = await fetch("/api/payments/check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentId }),
        })

        if (response.ok) {
          const data = await response.json()
          setPaymentDetails(data.payment)
        }
      } catch (error) {
  
      } finally {
        setLoading(false)
      }
    }

    checkPayment()
  }, [searchParams, router])

  if (loading) {
    return (
      <div className="min-h-screen bg-void">
        <Header />
        <div className="container mx-auto px-4 py-12">
          <div className="text-center text-muted-foreground">Төлбөр шалгаж байна…</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-void">
      <Header />
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-md mx-auto">
          <Card className="rounded-[24px] border-line bg-void-2">
            <CardContent className="p-8 text-center space-y-6">
              <div className="w-16 h-16 bg-mint rounded-full flex items-center justify-center mx-auto shadow-[0_12px_40px_-8px_rgba(0,229,160,0.6)]">
                <CheckCircle className="w-8 h-8 text-void" />
              </div>

              <div>
                <h1 className="font-display text-3xl font-black text-foreground mb-2">Төлбөр амжилттай!</h1>
                <p className="text-grey">Таны төлбөр амжилттай төлөгдөж, хичээлд бүртгэгдлээ.</p>
              </div>

              {paymentDetails && (
                <div className="bg-muted/50 p-4 rounded-lg">
                  <div className="text-sm space-y-2">
                    <div className="flex justify-between">
                      <span>Төлбөрийн дүн:</span>
                      <span className="font-medium">₮{paymentDetails.amount?.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Төлөв:</span>
                      <span className="font-medium text-emerald-400">Амжилттай</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <Link href="/dashboard" className="ne-btn-primary w-full">Хичээлээ үзэж эхлэх</Link>
                <Link href="/courses" className="ne-btn-ghost w-full">Бусад хичээлүүд</Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
