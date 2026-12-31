import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const course = await prisma.course.findUnique({
      where: { id: params.id },
      include: {
        classes: {
          include: {
            subjects: {
              include: { teacher: { select: { id: true, name: true, email: true } } },
            },
            enrollments: {
              include: {
                student: {
                  select: { id: true, name: true, email: true, studentProfile: true },
                },
              },
            },
          },
        },
      },
    });

    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    return NextResponse.json({ course });
  } catch (error) {
    console.error("GET /api/courses/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch course" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const { title, code, description, academicYear, status } = await req.json();

    const course = await prisma.course.update({
      where: { id: params.id },
      data: {
        title: title?.trim(),
        code: code?.toUpperCase().trim(),
        description: description?.trim(),
        academicYear: academicYear?.trim(),
        status,
      },
    });

    await logActivity({
      userId: session?.userId,
      action: "COURSE_UPDATED",
      entityType: "COURSE",
      entityId: course.id,
      details: `Updated course: ${course.title}`,
    });

    return NextResponse.json({ success: true, course });
  } catch (error) {
    console.error("PUT /api/courses/[id] error:", error);
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const course = await prisma.course.delete({
      where: { id: params.id },
    });

    await logActivity({
      userId: session?.userId,
      action: "COURSE_DELETED",
      entityType: "COURSE",
      entityId: course.id,
      details: `Deleted course: ${course.title}`,
    });

    return NextResponse.json({ success: true, message: "Course deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/courses/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete course" }, { status: 500 });
  }
}
