"use client"

import Link from "next/link"
import { TrendingUp, Kanban, GitBranch, ArrowRight, Sparkles } from "lucide-react"

const SECTIONS = [
  {
    href: "/admin/personal/finance",
    icon: TrendingUp,
    title: "Санхүү",
    subtitle: "Орлого & зарлага",
    description: "Орлого, зарлагаа бүртгэж, ангилал болон сарын дүнгээ харна уу.",
    gradient: "from-indigo-500 to-violet-600",
    shadow: "shadow-indigo-200",
    bg: "bg-indigo-50",
    iconBg: "bg-indigo-500/10 text-indigo-600",
    tag: "Finance",
    tagColor: "bg-indigo-100 text-indigo-600",
  },
  {
    href: "/admin/personal/kanban",
    icon: Kanban,
    title: "Канбан",
    subtitle: "Ажлын самбар",
    description: "Хийх, хийж байгаа, дууссан ажлуудаа Kanban board дээр зохион байгуул.",
    gradient: "from-emerald-500 to-teal-600",
    shadow: "shadow-emerald-200",
    bg: "bg-emerald-50",
    iconBg: "bg-emerald-500/10 text-emerald-600",
    tag: "Kanban",
    tagColor: "bg-emerald-100 text-emerald-600",
  },
  {
    href: "/admin/personal/flow",
    icon: GitBranch,
    title: "Flow",
    subtitle: "Дүрслэлийн зураглал",
    description: "Node-уудыг холбон санаа, процесс, төлөвлөгөөгөө визуалаар харуул.",
    gradient: "from-rose-500 to-pink-600",
    shadow: "shadow-rose-200",
    bg: "bg-rose-50",
    iconBg: "bg-rose-500/10 text-rose-600",
    tag: "Flow",
    tagColor: "bg-rose-100 text-rose-600",
  },
]

export default function PersonalPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="bg-gradient-to-br from-[#1a1f36] via-[#23294a] to-[#1e2d4a] px-6 pt-10 pb-16">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-5 w-5 text-indigo-300" />
            <span className="text-indigo-300 text-sm font-medium tracking-wide uppercase">Хувийн орон зай</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Миний хэрэгслүүд</h1>
          <p className="text-slate-400 text-base">Санхүү, төлөвлөгөө, зураглалаа нэг дороос удирдана уу.</p>
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-4xl mx-auto px-6 -mt-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SECTIONS.map((s) => {
            const Icon = s.icon
            return (
              <Link
                key={s.href}
                href={s.href}
                className="group bg-white rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-gray-100 flex flex-col"
              >
                {/* Icon */}
                <div className={`w-12 h-12 rounded-2xl ${s.iconBg} flex items-center justify-center mb-4`}>
                  <Icon className="h-6 w-6" />
                </div>

                {/* Tag */}
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${s.tagColor} w-fit mb-3`}>
                  {s.tag}
                </span>

                {/* Text */}
                <h2 className="text-lg font-bold text-gray-900 mb-1">{s.title}</h2>
                <p className="text-sm text-gray-500 mb-1">{s.subtitle}</p>
                <p className="text-xs text-gray-400 leading-relaxed flex-1">{s.description}</p>

                {/* Arrow */}
                <div className="flex items-center gap-1 mt-5 text-sm font-medium text-gray-400 group-hover:text-gray-700 transition-colors">
                  <span>Нэвтрэх</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </div>

                {/* Bottom gradient bar */}
                <div className={`h-1 w-full rounded-full bg-gradient-to-r ${s.gradient} mt-4 opacity-0 group-hover:opacity-100 transition-opacity`} />
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
