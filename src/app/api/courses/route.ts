import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status");

    const where: any = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { code: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const courses = await prisma.course.findMany({
      where,
      include: {
        classes: {
          include: {
            _count: {
              select: { enrollments: true, subjects: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ courses });
  } catch (error) {
    console.error("GET /api/courses error:", error);
    return NextResponse.json({ error: "Failed to fetch courses" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const { title, code, description, academicYear, status } = await req.json();
    if (!title || !code || !academicYear) {
      return NextResponse.json({ error: "Title, Code, and Academic Year are required." }, { status: 400 });
    }

    const existing = await prisma.course.findUnique({
      where: { code: code.toUpperCase().trim() },
    });
    if (existing) {
      return NextResponse.json({ error: "A course with this code already exists." }, { status: 400 });
    }

    const course = await prisma.course.create({
      data: {
        title: title.trim(),
        code: code.toUpperCase().trim(),
        description: description?.trim() || null,
        academicYear: academicYear.trim(),
        status: status || "ACTIVE",
      },
    });

    await logActivity({
      userId: session?.userId,
      action: "COURSE_CREATED",
      entityType: "COURSE",
      entityId: course.id,
      details: `Created course: ${course.title} (${course.code})`,
    });

    return NextResponse.json({ success: true, course }, { status: 201 });
  } catch (error) {
    console.error("POST /api/courses error:", error);
    return NextResponse.json({ error: "Failed to create course" }, { status: 500 });
  }
}
