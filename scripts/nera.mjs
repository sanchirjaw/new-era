#!/usr/bin/env node
/**
 * NeraV2 lesson uploader — Claude Code (or you) runs this on your computer.
 *
 *   node scripts/nera.mjs modules                      list courses → modules → lessons
 *   node scripts/nera.mjs lessons "ChatGPT"            lessons of one module
 *   node scripts/nera.mjs add --module "ChatGPT" --title "Prompt бичих арга" \
 *        --video "C:\\path\\lesson.mp4" [--description "..."] [--notes notes.md] [--preview] [--order 4]
 *   node scripts/nera.mjs update <lessonId> [--title ..] [--description ..] [--notes file.md]
 *        [--video file.mp4] [--preview true|false] [--order n]
 *   node scripts/nera.mjs module-add --title "Avatar үүсгэх" [--description ".."] [--order n]
 *   node scripts/nera.mjs delete <lessonId> --yes
 *
 * Needs .env.local next to package.json:
 *   NERA_ADMIN_EMAIL=...        admin login (same as /admin/login)
 *   NERA_ADMIN_PASSWORD=...
 *   NERA_SITE=https://edunewera.mn          (optional)
 *   NERA_COURSE_ID=68b5a1553e2a11728224de34 (optional, AI сургалт)
 *   NERA_BUNNY_LIBRARY=651322               (optional, Bunny Stream library for the player)
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

// ── env ───────────────────────────────────────────────────────────
function loadEnv() {
  for (const f of [".env.local", ".env"]) {
    const p = path.join(ROOT, f)
    if (!fs.existsSync(p)) continue
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "")
    }
  }
}
loadEnv()
const SITE = (process.env.NERA_SITE || "https://edunewera.mn").replace(/\/$/, "")
const COURSE_ID = process.env.NERA_COURSE_ID || "68b5a1553e2a11728224de34"
const BUNNY_LIBRARY = process.env.NERA_BUNNY_LIBRARY || "651322"
const TOKEN_FILE = path.join(ROOT, ".nera", "admin-token")

const die = (msg) => {
  console.error(`✗ ${msg}`)
  process.exit(1)
}

// ── args ──────────────────────────────────────────────────────────
const [, , cmd, ...rest] = process.argv
const args = { _: [] }
for (let i = 0; i < rest.length; i++) {
  const a = rest[i]
  if (a.startsWith("--")) {
    const k = a.slice(2)
    const next = rest[i + 1]
    if (next === undefined || next.startsWith("--")) args[k] = true
    else (args[k] = next), i++
  } else args._.push(a)
}

// ── auth ──────────────────────────────────────────────────────────
let token = fs.existsSync(TOKEN_FILE) ? fs.readFileSync(TOKEN_FILE, "utf8").trim() : ""

async function login() {
  const email = process.env.NERA_ADMIN_EMAIL
  const password = process.env.NERA_ADMIN_PASSWORD
  if (!email || !password) die("NERA_ADMIN_EMAIL болон NERA_ADMIN_PASSWORD-ийг .env.local-д бичнэ үү.")
  const res = await fetch(`${SITE}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) die(`Нэвтэрч чадсангүй (${res.status}): ${(await res.text()).slice(0, 200)}`)
  const setCookie = res.headers.getSetCookie?.() ?? [res.headers.get("set-cookie") || ""]
  const m = setCookie.join(";").match(/admin-token=([^;]+)/)
  if (!m) die("Нэвтрэх хариунд admin-token ирсэнгүй.")
  token = m[1]
  fs.mkdirSync(path.dirname(TOKEN_FILE), { recursive: true })
  fs.writeFileSync(TOKEN_FILE, token)
}

async function api(method, url, body, retry = true) {
  if (!token) await login()
  const res = await fetch(`${SITE}${url}`, {
    method,
    headers: { Cookie: `admin-token=${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  if ((res.status === 401 || res.status === 403) && retry) {
    token = ""
    return api(method, url, body, false)
  }
  const text = await res.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    data = { raw: text }
  }
  if (!res.ok) die(`${method} ${url} → ${res.status}: ${data.error || text.slice(0, 200)}`)
  return data
}

// ── helpers ───────────────────────────────────────────────────────
const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ")

async function modulesOfCourse() {
  const { subCourses = [] } = await api("GET", "/api/admin/sub-courses")
  return subCourses.filter((s) => s.courseId === COURSE_ID).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

async function findModule(name) {
  const mods = await modulesOfCourse()
  const n = norm(name)
  const hit =
    mods.find((m) => m._id === name) ||
    mods.find((m) => norm(m.title) === n) ||
    mods.filter((m) => norm(m.title).includes(n))
  if (Array.isArray(hit)) {
    if (hit.length === 1) return hit[0]
    die(
      `«${name}» модуль ${hit.length ? "олон тааралдлаа" : "олдсонгүй"}. Байгаа модулиуд: ${mods.map((m) => m.title).join(", ")}`,
    )
  }
  return hit
}

async function lessonsOf(moduleId) {
  const { lessons = [] } = await api("GET", `/api/admin/lessons?subCourseId=${moduleId}`)
  return lessons
}

function videoMinutes(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], {
    encoding: "utf8",
  })
  const sec = parseFloat(r.stdout)
  return Number.isFinite(sec) ? Math.max(1, Math.round(sec / 60)) : 0
}

const MIME = { mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", avi: "video/x-msvideo", wmv: "video/x-ms-wmv" }

async function uploadVideo(file) {
  if (!fs.existsSync(file)) die(`Видео олдсонгүй: ${file}`)
  const size = fs.statSync(file).size
  const filename = path.basename(file)
  const contentType = MIME[filename.split(".").pop().toLowerCase()] || "video/mp4"
  const init = await api("POST", "/api/admin/upload/tus", { filename, fileSize: size, contentType })
  if (!init.success || !init.uploadUrl || !init.videoId) die("Bunny upload холбоос авч чадсангүй.")

  console.log(`↑ ${filename} (${(size / 1048576).toFixed(1)} MB) Bunny руу илгээж байна…`)
  let sent = 0
  let last = -1
  const stream = fs.createReadStream(file)
  stream.on("data", (chunk) => {
    sent += chunk.length
    const pct = Math.floor((sent / size) * 100)
    if (pct >= last + 5) {
      last = pct
      process.stdout.write(`\r   ${pct}%`)
    }
  })
  const res = await fetch(init.uploadUrl, {
    method: "PUT",
    headers: { ...init.uploadHeaders, "Content-Type": contentType, "Content-Length": String(size) },
    body: stream,
    duplex: "half",
  })
  process.stdout.write("\n")
  if (!res.ok) die(`Bunny upload амжилтгүй: ${res.status} ${(await res.text()).slice(0, 200)}`)
  return {
    bunnyVideoId: init.videoId,
    videoUrl: `https://iframe.mediadelivery.net/embed/${BUNNY_LIBRARY}/${init.videoId}`,
    duration: videoMinutes(file),
  }
}

const readNotes = (p) => {
  if (!p) return undefined
  if (!fs.existsSync(p)) die(`Тэмдэглэлийн файл олдсонгүй: ${p}`)
  return fs.readFileSync(p, "utf8")
}

// ── commands ──────────────────────────────────────────────────────
async function cmdModules() {
  const mods = await modulesOfCourse()
  if (!mods.length) return console.log("Модуль алга.")
  for (const m of mods) {
    const ls = await lessonsOf(m._id)
    console.log(`\n■ ${m.title}  (${ls.length} хичээл)  id=${m._id}`)
    for (const l of ls)
      console.log(`   ${l.order}. ${l.title}${l.isPreview ? "  [үнэгүй]" : ""}${l.bunnyVideoId ? "" : "  [видеогүй]"}  id=${l._id}`)
  }
}

async function cmdLessons() {
  const m = await findModule(args._[0] || args.module || die("Модулийн нэр өгнө үү."))
  const ls = await lessonsOf(m._id)
  console.log(`■ ${m.title}`)
  for (const l of ls) console.log(`   ${l.order}. ${l.title}  (${l.duration || 0} мин)  id=${l._id}`)
}

async function cmdAdd() {
  if (!args.module || !args.title) die("--module болон --title заавал.")
  const m = await findModule(args.module)
  const existing = await lessonsOf(m._id)
  const order = args.order ? Number(args.order) : existing.reduce((n, l) => Math.max(n, l.order || 0), 0) + 1
  const video = args.video ? await uploadVideo(args.video) : {}
  const created = await api("POST", "/api/admin/lessons", {
    title: args.title,
    description: typeof args.description === "string" ? args.description : "",
    content: readNotes(args.notes) || "",
    subCourseId: m._id,
    order,
    isPreview: args.preview === true || args.preview === "true",
    bunnyVideoId: video.bunnyVideoId || "",
    videoUrl: video.videoUrl || "",
  })
  if (video.duration) await api("PUT", `/api/admin/lessons/${created.lessonId}`, { duration: video.duration })
  console.log(`✓ «${args.title}» → ${m.title}, ${order}-р хичээл. id=${created.lessonId}`)
  console.log(`  ${SITE}/courses/${COURSE_ID}/learn?lesson=${created.lessonId}`)
}

async function cmdUpdate() {
  const id = args._[0] || die("Хичээлийн id өгнө үү.")
  const u = {}
  if (typeof args.title === "string") u.title = args.title
  if (typeof args.description === "string") u.description = args.description
  if (args.notes) u.content = readNotes(args.notes)
  if (args.order) u.order = Number(args.order)
  if (args.preview !== undefined) u.isPreview = args.preview === true || args.preview === "true"
  if (args.video) Object.assign(u, await uploadVideo(args.video))
  if (!Object.keys(u).length) die("Өөрчлөх зүйл алга.")
  await api("PUT", `/api/admin/lessons/${id}`, u)
  console.log(`✓ Хичээл шинэчлэгдлээ: ${Object.keys(u).join(", ")}`)
}

async function cmdModuleAdd() {
  if (!args.title) die("--title заавал.")
  const mods = await modulesOfCourse()
  const order = args.order ? Number(args.order) : mods.reduce((n, m) => Math.max(n, m.order || 0), 0) + 1
  const r = await api("POST", "/api/admin/sub-courses", {
    title: args.title,
    description: typeof args.description === "string" ? args.description : args.title,
    courseId: COURSE_ID,
    order,
    isActive: true,
  })
  console.log(`✓ Модуль нэмэгдлээ: ${args.title}`, r.subCourseId ? `id=${r.subCourseId}` : "")
}

async function cmdDelete() {
  const id = args._[0] || die("Хичээлийн id өгнө үү.")
  if (!args.yes) die("Устгахын тулд --yes нэмнэ үү.")
  await api("DELETE", `/api/admin/lessons/${id}`)
  console.log("✓ Устгагдлаа.")
}

const COMMANDS = { modules: cmdModules, lessons: cmdLessons, add: cmdAdd, update: cmdUpdate, "module-add": cmdModuleAdd, delete: cmdDelete }
const run = COMMANDS[cmd]
if (!run) {
  console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("*/")[0])
  process.exit(cmd ? 1 : 0)
}
run().catch((e) => die(e.message))
