// NeraV2 AI Studio — site-wide facts in one place.
// Price, deadline or visible courses change here (and in the bot + end card).

export const SITE = {
  name: "NeraV2",
  fullName: "NeraV2 AI Studio",
  title: "NeraV2 AI Studio — Монгол хэл дээрх AI сургалт",
  description:
    "Монгол хэл дээрх AI сургалт: ChatGPT, зураг, видео AI-г алхам алхмаар сур. Хаанаас ч, хэзээ ч.",
  url: "https://edunewera.mn",
  phone: "99638369",
  phoneIntl: "+97699638369",
  email: "asanchir59@gmail.com",
  hours: "10:00–19:00",
  city: "Улаанбаатар",
  facebook: "https://www.facebook.com/132024079986651",
  messenger: "https://m.me/132024079986651",
  instagram: "https://www.instagram.com/nerav2.aistudio/",
  instagramHandle: "@nerav2.aistudio",
}

/** The AI course that Facebook posts and the chatbot link to. Do not change the ID. */
export const AI_COURSE_ID = "68b5a1553e2a11728224de34"
export const AI_COURSE_URL = `/courses/${AI_COURSE_ID}`

/** Only these courses are shown publicly (home + /courses). Add IDs when real courses launch. */
export const VISIBLE_COURSE_IDS = [AI_COURSE_ID]

export const OFFER = {
  price: 49000,
  originalPrice: 210000,
  accessMonths: 6,
  deadlineLabel: "12/31 хүртэл",
  // End of the New Year discount, Ulaanbaatar time
  deadline: "2026-12-31T23:59:59+08:00",
}

export const formatMnt = (n: number) => `${n.toLocaleString("en-US")}₮`
export const discountPct = (price: number, original: number) =>
  Math.round((1 - price / original) * 100)

/** Lessons that exist today. Only list what a buyer can watch right now. */
export const LESSONS_NOW = [
  { icon: "chat", title: "ChatGPT-ийн үндэс ба практик хэрэглээ" },
  { icon: "sheet", title: "ChatGPT + Excel: дата автоматжуулалт" },
  { icon: "image", title: "ChatGPT, Grok-оор зураг бүтээх, засварлах" },
  { icon: "news", title: "Grok AI: бодит цагийн мэдээлэл, контент хураангуйлах" },
  { icon: "film", title: "Кино шиг видео үүсгэх" },
] as const

export const LESSONS_SOON = [
  "AI avatar (дүрээ яриулах)",
  "Текстийг дуу хоолой болгох",
  "Гэр бүлийн зураг",
  "Видео prompt-ууд",
]

export const PROMISES = [
  {
    icon: "play",
    title: "Бэлэн видео хичээлүүд",
    text: "Элсээд шууд эхэлнэ. Хичээл бүр «юу дарах, юу бичих»-ээр эхэлдэг.",
  },
  {
    icon: "refresh",
    title: "Байнга шинэчлэгддэг",
    text: "Шинэ хичээлүүд тогтмол нэмэгдэж, бүх хичээл шинэчлэгдсээр байна.",
  },
  {
    icon: "device",
    title: "Хаанаас ч, хэзээ ч",
    text: "Утас, компьютер аль алинаас, өөрийн хурдаар, дахин дахин үзнэ.",
  },
  {
    icon: "help",
    title: "Чатаар туслана",
    text: "Асуулт гарвал Facebook чатаар эсвэл 99638369 дугаараар холбогдоорой.",
  },
] as const

/** Course page copy for the AI course («Хичээлийн тухай»). */
export const AI_COURSE_ABOUT = {
  lead:
    "Хиймэл оюун бол ирээдүйн орлого, ажлын суурь чадвар! AI-г сураагүй бол таны оронд AI ажиллаж эхэлжээ.",
  intro: "Бид таныг яг юу, яаж хийхийг монгол хэлээр, алхам алхмаар заана:",
  points: [
    "Бэлэн видео хичээлүүд — элсээд шууд эхэлнэ",
    "Шинэ хичээлүүд тогтмол нэмэгдэж, бүх хичээл байнга шинэчлэгддэг",
    "Хаанаас ч, хэзээ ч үзэх боломжтой · 6 сарын хандалт",
  ],
  outro: "Огт мэдэхгүй хүнд зориулсан. Компьютер, утас ашиглаж чаддаг бол хангалттай 🙂",
}

/** Module names as they should read, keyed by a normalised DB title. `hide` = never show. */
const MODULE_NAMES: Record<string, { title: string; hide?: boolean }> = {
  chatgpt: { title: "ChatGPT" },
  grok: { title: "Grok" },
  "image & video": { title: "Зураг ба видео" },
  "гэр бүлийн зураг": { title: "Гэр бүлийн зураг" },
  "kino shig video uusgeh": { title: "Кино шиг видео үүсгэх" },
  higgsfield: { title: "Higgsfield" },
  "avatar үүсгэх": { title: "Avatar үүсгэх" },
  "текст дээр хоолой нэмэх": { title: "Текстийг дуу хоолой болгох" },
  busad: { title: "Бусад", hide: true },
  "video bolon promtuud": { title: "Видео ба prompt-ууд" },
}

export function moduleDisplay(raw: string) {
  const key = raw.trim().toLowerCase().replace(/\s+/g, " ")
  return MODULE_NAMES[key] ?? { title: raw.trim() }
}
