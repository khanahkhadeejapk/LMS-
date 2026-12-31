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
    const courseId = searchParams.get("courseId");
    const search = searchParams.get("search")?.trim();

    const where: any = {};
    if (courseId) where.courseId = courseId;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }

    // Role-specific scoping:
    if (session.role === "TEACHER") {
      where.teacherAssignments = {
        some: { teacherId: session.userId },
      };
    } else if (session.role === "STUDENT") {
      where.enrollments = {
        some: { studentId: session.userId, status: "ACTIVE" },
      };
    }

    const classes = await prisma.class.findMany({
      where,
      include: {
        course: { select: { id: true, title: true, code: true } },
        subjects: {
          include: {
            teacher: { select: { id: true, name: true, email: true } },
            _count: { select: { materials: true, assignments: true } },
          },
        },
        _count: {
          select: {
            enrollments: true,
            subjects: true,
            assignments: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ classes });
  } catch (error) {
    console.error("GET /api/classes error:", error);
    return NextResponse.json({ error: "Failed to fetch classes" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const { name, description, academicYear, status, courseId } = await req.json();
    if (!name || !academicYear || !courseId) {
      return NextResponse.json({ error: "Name, Academic Year, and Course are required." }, { status: 400 });
    }

    const newClass = await prisma.class.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        academicYear: academicYear.trim(),
        status: status || "ACTIVE",
        courseId,
      },
      include: {
        course: true,
      },
    });

    await logActivity({
      userId: session?.userId,
      action: "CLASS_CREATED",
      entityType: "CLASS",
      entityId: newClass.id,
      details: `Admin created class: ${newClass.name} under ${newClass.course.title}`,
    });

    return NextResponse.json({ success: true, class: newClass }, { status: 201 });
  } catch (error) {
    console.error("POST /api/classes error:", error);
    return NextResponse.json({ error: "Failed to create class" }, { status: 500 });
  }
}
