import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { createNotification } from "@/lib/notify";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const { studentId } = await req.json();
    if (!studentId) {
      return NextResponse.json({ error: "studentId is required" }, { status: 400 });
    }

    const targetClass = await prisma.class.findUnique({
      where: { id: params.id },
      include: { course: true },
    });
    if (!targetClass) return NextResponse.json({ error: "Class not found" }, { status: 404 });

    const student = await prisma.user.findUnique({
      where: { id: studentId },
    });
    if (!student || student.role !== "STUDENT") {
      return NextResponse.json({ error: "Invalid student user" }, { status: 400 });
    }

    const enrollment = await prisma.classEnrollment.upsert({
      where: {
        studentId_classId: {
          studentId,
          classId: params.id,
        },
      },
      update: { status: "ACTIVE" },
      create: {
        studentId,
        classId: params.id,
        status: "ACTIVE",
      },
    });

    await createNotification({
      userId: student.id,
      title: "Enrolled in New Class",
      message: `You have been enrolled in ${targetClass.name} (${targetClass.course.title}).`,
      type: "SYSTEM",
      link: `/student/courses`,
    });

    await logActivity({
      userId: session?.userId,
      action: "STUDENT_ENROLLED",
      entityType: "CLASS",
      entityId: params.id,
      details: `Enrolled student ${student.name} into class ${targetClass.name}`,
    });

    return NextResponse.json({ success: true, enrollment });
  } catch (error) {
    console.error("POST /api/classes/[id]/enrollments error:", error);
    return NextResponse.json({ error: "Failed to enroll student" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const { studentId } = await req.json();
    if (!studentId) {
      return NextResponse.json({ error: "studentId is required" }, { status: 400 });
    }

    await prisma.classEnrollment.delete({
      where: {
        studentId_classId: {
          studentId,
          classId: params.id,
        },
      },
    });

    return NextResponse.json({ success: true, message: "Student removed from class" });
  } catch (error) {
    console.error("DELETE /api/classes/[id]/enrollments error:", error);
    return NextResponse.json({ error: "Failed to remove enrollment" }, { status: 500 });
  }
}
