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

// GET: list all boards or single board by ?id=
export async function GET(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const client = await (await import("@/lib/mongodb")).default
  const col = client.db("new-era-platform").collection("personal_flow")

  const id = request.nextUrl.searchParams.get("id")
  if (id) {
    const doc = await col.findOne({ _id: new ObjectId(id) })
    if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 })
    return NextResponse.json({ board: { ...doc, _id: doc._id.toString() } })
  }

  const boards = await col.find({}).sort({ updatedAt: -1 }).toArray()
  return NextResponse.json({
    boards: boards
      .filter(b => b.name !== undefined && b.docId === undefined) // exclude legacy docId docs
      .map(b => ({
        _id: b._id.toString(),
        name: b.name ?? "Нэргүй",
        nodeCount: b.nodes?.length ?? 0,
        updatedAt: b.updatedAt,
      }))
  })
}

// POST: create or update board
export async function POST(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id, name, nodes, edges } = await request.json()
  const client = await (await import("@/lib/mongodb")).default
  const col = client.db("new-era-platform").collection("personal_flow")

  if (id) {
    await col.updateOne(
      { _id: new ObjectId(id) },
      { $set: { name: name || "Нэргүй", nodes, edges, updatedAt: new Date() } }
    )
    return NextResponse.json({ success: true, id })
  }

  const result = await col.insertOne({
    name: name || "Шинэ зураглал",
    nodes: nodes || [],
    edges: edges || [],
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  return NextResponse.json({ success: true, id: result.insertedId.toString() })
}

// PATCH: rename board
export async function PATCH(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id, name } = await request.json()
  const client = await (await import("@/lib/mongodb")).default
  await client.db("new-era-platform").collection("personal_flow").updateOne(
    { _id: new ObjectId(id) },
    { $set: { name, updatedAt: new Date() } }
  )
  return NextResponse.json({ success: true })
}

// DELETE: remove board
export async function DELETE(request: NextRequest) {
  const admin = await getAdmin(request)
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await request.json()
  const client = await (await import("@/lib/mongodb")).default
  await client.db("new-era-platform").collection("personal_flow").deleteOne({ _id: new ObjectId(id) })
  return NextResponse.json({ success: true })
}
