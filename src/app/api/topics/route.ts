import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get("subjectId");
    if (!subjectId) return NextResponse.json({ error: "subjectId is required" }, { status: 400 });

    const topics = await prisma.topic.findMany({
      where: { subjectId },
      include: { _count: { select: { materials: true } } },
      orderBy: { orderIndex: "asc" },
    });

    return NextResponse.json({ topics });
  } catch (error) {
    console.error("GET /api/topics error:", error);
    return NextResponse.json({ error: "Failed to fetch topics" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const { name, description, subjectId, orderIndex } = await req.json();
    if (!name || !subjectId) {
      return NextResponse.json({ error: "Name and Subject are required." }, { status: 400 });
    }

    const topic = await prisma.topic.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        subjectId,
        orderIndex: orderIndex || 0,
      },
    });

    return NextResponse.json({ success: true, topic }, { status: 201 });
  } catch (error) {
    console.error("POST /api/topics error:", error);
    return NextResponse.json({ error: "Failed to create topic" }, { status: 500 });
  }
}
