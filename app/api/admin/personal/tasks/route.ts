import { NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth-server"
import { auth } from "@/auth"
import { db } from "@/lib/database"
import { ObjectId } from "mongodb"

async function getAdmin(request: NextRequest) {
  const session = await auth()
  if (session?.user?.email) {
    const u = await db.getUserByEmail(session.user.email)
    if (u?.role === "admin") return u
  }
  const token = request.cookies.get("admin-token")?.value
  if (token) {
    const u = verifyToken(token) as any
    if (u?.role === "admin") return u
  }
  return null
}

export async function GET(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const client = await (await import("@/lib/mongodb")).default
  const db_conn = client.db("new-era-platform")
  const tasks = await db_conn.collection("personal_tasks")
    .find({}).sort({ createdAt: -1 }).toArray()

  return NextResponse.json({ tasks: tasks.map(t => ({ ...t, _id: t._id.toString() })) })
}

export async function POST(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { title, description, status, priority, dueDate } = await request.json()
  if (!title) return NextResponse.json({ error: "Гарчиг оруулна уу" }, { status: 400 })

  const client = await (await import("@/lib/mongodb")).default
  const db_conn = client.db("new-era-platform")
  const result = await db_conn.collection("personal_tasks").insertOne({
    title,
    description: description || "",
    status: status || "todo", // todo | doing | done
    priority: priority || "normal", // low | normal | high
    dueDate: dueDate ? new Date(dueDate) : null,
    createdAt: new Date()
  })

  return NextResponse.json({ success: true, id: result.insertedId.toString() })
}

export async function PUT(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id, ...updates } = await request.json()
  if (!id) return NextResponse.json({ error: "ID шаардлагатай" }, { status: 400 })

  const client = await (await import("@/lib/mongodb")).default
  const db_conn = client.db("new-era-platform")
  await db_conn.collection("personal_tasks").updateOne(
    { _id: new ObjectId(id) },
    { $set: { ...updates, updatedAt: new Date() } }
  )

  return NextResponse.json({ success: true })
}

export async function DELETE(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await request.json()
  const client = await (await import("@/lib/mongodb")).default
  const db_conn = client.db("new-era-platform")
  await db_conn.collection("personal_tasks").deleteOne({ _id: new ObjectId(id) })

  return NextResponse.json({ success: true })
}
