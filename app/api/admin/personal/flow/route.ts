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

const DOC_ID = "main-flow"

export async function GET(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const client = await (await import("@/lib/mongodb")).default
  const db_conn = client.db("new-era-platform")
  const doc = await db_conn.collection("personal_flow").findOne({ docId: DOC_ID })

  return NextResponse.json({
    nodes: doc?.nodes ?? [],
    edges: doc?.edges ?? [],
  })
}

export async function POST(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { nodes, edges } = await request.json()

  const client = await (await import("@/lib/mongodb")).default
  const db_conn = client.db("new-era-platform")
  await db_conn.collection("personal_flow").updateOne(
    { docId: DOC_ID },
    { $set: { docId: DOC_ID, nodes, edges, updatedAt: new Date() } },
    { upsert: true }
  )

  return NextResponse.json({ success: true })
}
