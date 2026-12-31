import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const subject = await prisma.subject.findUnique({
      where: { id: params.id },
      include: {
        class: {
          include: {
            course: true,
            enrollments: {
              include: {
                student: {
                  select: { id: true, name: true, email: true, avatarUrl: true, studentProfile: true },
                },
              },
            },
          },
        },
        teacher: { select: { id: true, name: true, email: true, avatarUrl: true, teacherProfile: true } },
        topics: {
          include: {
            materials: true,
          },
          orderBy: { orderIndex: "asc" },
        },
        materials: {
          include: {
            uploadedBy: { select: { id: true, name: true } },
            topic: true,
          },
          orderBy: { createdAt: "desc" },
        },
        assignments: {
          include: {
            _count: { select: { submissions: true } },
          },
          orderBy: { dueDate: "asc" },
        },
      },
    });

    if (!subject) return NextResponse.json({ error: "Subject not found" }, { status: 404 });

    // Authorization check
    if (session.role === "STUDENT") {
      const isEnrolled = subject.class.enrollments.some((e) => e.student.id === session.userId);
      if (!isEnrolled) {
        return NextResponse.json({ error: "Forbidden: You are not enrolled in the class for this subject." }, { status: 403 });
      }
    }

    return NextResponse.json({ subject });
  } catch (error) {
    console.error("GET /api/subjects/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch subject" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const { name, code, description, classId, teacherId, status } = await req.json();

    const updated = await prisma.subject.update({
      where: { id: params.id },
      data: {
        name: name?.trim(),
        code: code?.toUpperCase().trim(),
        description: description?.trim(),
        classId,
        teacherId: teacherId || null,
        status,
      },
      include: { class: true, teacher: true },
    });

    if (teacherId && updated.classId) {
      await prisma.teacherAssignment.upsert({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId: updated.classId,
            subjectId: updated.id,
          },
        },
        update: {},
        create: {
          teacherId,
          classId: updated.classId,
          subjectId: updated.id,
        },
      });
    }

    await logActivity({
      userId: session?.userId,
      action: "SUBJECT_UPDATED",
      entityType: "SUBJECT",
      entityId: updated.id,
      details: `Admin updated subject: ${updated.name}`,
    });

    return NextResponse.json({ success: true, subject: updated });
  } catch (error) {
    console.error("PUT /api/subjects/[id] error:", error);
    return NextResponse.json({ error: "Failed to update subject" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const deleted = await prisma.subject.delete({
      where: { id: params.id },
    });

    await logActivity({
      userId: session?.userId,
      action: "SUBJECT_DELETED",
      entityType: "SUBJECT",
      entityId: deleted.id,
      details: `Admin deleted subject: ${deleted.name}`,
    });

    return NextResponse.json({ success: true, message: "Subject deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/subjects/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete subject" }, { status: 500 });
  }
}
