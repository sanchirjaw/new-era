import {
  MessageSquareText,
  Sheet,
  ImagePlus,
  Newspaper,
  Clapperboard,
  PlayCircle,
  RefreshCw,
  Smartphone,
  MessageCircleQuestion,
  type LucideIcon,
} from "lucide-react"

const MAP: Record<string, LucideIcon> = {
  chat: MessageSquareText,
  sheet: Sheet,
  image: ImagePlus,
  news: Newspaper,
  film: Clapperboard,
  play: PlayCircle,
  refresh: RefreshCw,
  device: Smartphone,
  help: MessageCircleQuestion,
}

export function NIcon({ name, className }: { name: string; className?: string }) {
  const I = MAP[name] ?? PlayCircle
  return <I className={className} strokeWidth={1.75} aria-hidden />
}
