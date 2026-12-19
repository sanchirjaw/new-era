"use client"

import dynamic from "next/dynamic"
import { Loader2, Brain } from "lucide-react"

const FlowClient = dynamic(() => import("./FlowClient"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-screen bg-muted/50 flex-col gap-3 text-muted-foreground">
      <Brain className="h-10 w-10 opacity-30" />
      <div className="flex items-center gap-2">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span className="text-sm">Ачааллаж байна...</span>
      </div>
    </div>
  ),
})

export default function FlowPage() {
  return <FlowClient />
}
