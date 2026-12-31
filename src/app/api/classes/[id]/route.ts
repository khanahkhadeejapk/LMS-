import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const foundClass = await prisma.class.findUnique({
      where: { id: params.id },
      include: {
        course: true,
        subjects: {
          include: {
            teacher: { select: { id: true, name: true, email: true, avatarUrl: true } },
            topics: true,
            _count: { select: { materials: true, assignments: true } },
          },
        },
        enrollments: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                isActive: true,
                studentProfile: true,
              },
            },
          },
        },
        teacherAssignments: {
          include: {
            teacher: { select: { id: true, name: true, email: true, avatarUrl: true } },
            subject: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!foundClass) return NextResponse.json({ error: "Class not found" }, { status: 404 });

    // Check authorization for Teacher or Student
    if (session.role === "STUDENT") {
      const isEnrolled = foundClass.enrollments.some((e) => e.student.id === session.userId);
      if (!isEnrolled) {
        return NextResponse.json({ error: "Forbidden: You are not enrolled in this class." }, { status: 403 });
      }
    } else if (session.role === "TEACHER") {
      const isAssigned = foundClass.teacherAssignments.some((ta) => ta.teacher.id === session.userId);
      if (!isAssigned) {
        return NextResponse.json({ error: "Forbidden: You are not assigned to this class." }, { status: 403 });
      }
    }

    return NextResponse.json({ class: foundClass });
  } catch (error) {
    console.error("GET /api/classes/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch class" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const { name, description, academicYear, status, courseId } = await req.json();

    const updated = await prisma.class.update({
      where: { id: params.id },
      data: {
        name: name?.trim(),
        description: description?.trim(),
        academicYear: academicYear?.trim(),
        status,
        courseId,
      },
    });

    await logActivity({
      userId: session?.userId,
      action: "CLASS_UPDATED",
      entityType: "CLASS",
      entityId: updated.id,
      details: `Admin updated class ${updated.name}`,
    });

    return NextResponse.json({ success: true, class: updated });
  } catch (error) {
    console.error("PUT /api/classes/[id] error:", error);
    return NextResponse.json({ error: "Failed to update class" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const deleted = await prisma.class.delete({
      where: { id: params.id },
    });

    await logActivity({
      userId: session?.userId,
      action: "CLASS_DELETED",
      entityType: "CLASS",
      entityId: deleted.id,
      details: `Admin deleted class ${deleted.name}`,
    });

    return NextResponse.json({ success: true, message: "Class deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/classes/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete class" }, { status: 500 });
  }
}
