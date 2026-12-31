import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const assignment = await prisma.assignment.findUnique({
      where: { id: params.id },
      include: {
        subject: { select: { id: true, name: true, code: true } },
        class: {
          include: {
            enrollments: {
              include: {
                student: { select: { id: true, name: true, email: true, avatarUrl: true } },
              },
            },
          },
        },
        createdBy: { select: { id: true, name: true, email: true } },
        submissions: {
          include: {
            student: { select: { id: true, name: true, email: true, avatarUrl: true, studentProfile: true } },
            gradedBy: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

    // Authorization check
    if (session.role === "STUDENT") {
      const isEnrolled = assignment.class.enrollments.some((e) => e.student.id === session.userId);
      if (!isEnrolled) {
        return NextResponse.json({ error: "Forbidden: You are not enrolled in this class." }, { status: 403 });
      }
      // Hide other students' submissions from this student!
      assignment.submissions = assignment.submissions.filter((s) => s.studentId === session.userId);
    }

    return NextResponse.json({ assignment });
  } catch (error) {
    console.error("GET /api/assignments/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch assignment" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const assignment = await prisma.assignment.findUnique({ where: { id: params.id } });
    if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

    if (session?.role === "TEACHER" && assignment.createdById !== session.userId) {
      return NextResponse.json({ error: "Forbidden: You can only edit your own assignments." }, { status: 403 });
    }

    const { title, description, instructions, dueDate, maxMarks, status, attachmentUrl, attachmentName } = await req.json();

    const updated = await prisma.assignment.update({
      where: { id: params.id },
      data: {
        title: title?.trim(),
        description: description?.trim(),
        instructions: instructions?.trim(),
        dueDate: dueDate ? new Date(dueDate) : undefined,
        maxMarks: maxMarks ? parseInt(maxMarks, 10) : undefined,
        status,
        attachmentUrl,
        attachmentName,
      },
    });

    return NextResponse.json({ success: true, assignment: updated });
  } catch (error) {
    console.error("PUT /api/assignments/[id] error:", error);
    return NextResponse.json({ error: "Failed to update assignment" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const assignment = await prisma.assignment.findUnique({ where: { id: params.id } });
    if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

    if (session?.role === "TEACHER" && assignment.createdById !== session.userId) {
      return NextResponse.json({ error: "Forbidden: You can only delete your own assignments." }, { status: 403 });
    }

    await prisma.assignment.delete({ where: { id: params.id } });

    await logActivity({
      userId: session?.userId,
      action: "ASSIGNMENT_DELETED",
      entityType: "ASSIGNMENT",
      entityId: params.id,
      details: `${session?.name} deleted assignment: '${assignment.title}'`,
    });

    return NextResponse.json({ success: true, message: "Assignment deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/assignments/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete assignment" }, { status: 500 });
  }
}
