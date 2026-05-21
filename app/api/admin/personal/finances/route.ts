import { NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth-server"
import { auth } from "@/auth"
import { db } from "@/lib/database"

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
  const items = await db_conn.collection("personal_finances")
    .find({}).sort({ date: -1 }).limit(200).toArray()

  return NextResponse.json({ items: items.map(i => ({ ...i, _id: i._id.toString() })) })
}

export async function POST(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { type, amount, description, category, date } = await request.json()
  if (!type || !amount || !description) {
    return NextResponse.json({ error: "Дутуу мэдээлэл" }, { status: 400 })
  }

  const client = await (await import("@/lib/mongodb")).default
  const db_conn = client.db("new-era-platform")
  const result = await db_conn.collection("personal_finances").insertOne({
    type, // "income" | "expense"
    amount: Number(amount),
    description,
    category: category || "Бусад",
    date: date ? new Date(date) : new Date(),
    createdAt: new Date()
  })

  return NextResponse.json({ success: true, id: result.insertedId.toString() })
}

export async function DELETE(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await request.json()
  const { ObjectId } = await import("mongodb")
  const client = await (await import("@/lib/mongodb")).default
  const db_conn = client.db("new-era-platform")
  await db_conn.collection("personal_finances").deleteOne({ _id: new ObjectId(id) })

  return NextResponse.json({ success: true })
}
