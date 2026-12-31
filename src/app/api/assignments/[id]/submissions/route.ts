import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";
import { createNotification } from "@/lib/notify";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const assignment = await prisma.assignment.findUnique({
      where: { id: params.id },
      include: { class: { include: { enrollments: true } } },
    });

    if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

    if (session.role === "STUDENT") {
      const submission = await prisma.submission.findUnique({
        where: {
          assignmentId_studentId: {
            assignmentId: params.id,
            studentId: session.userId,
          },
        },
        include: {
          gradedBy: { select: { id: true, name: true } },
        },
      });
      return NextResponse.json({ submission });
    }

    // Teacher or Admin:
    const submissions = await prisma.submission.findMany({
      where: { assignmentId: params.id },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            studentProfile: true,
          },
        },
        gradedBy: { select: { id: true, name: true } },
      },
      orderBy: { submittedAt: "desc" },
    });

    return NextResponse.json({ submissions });
  } catch (error) {
    console.error("GET submissions error:", error);
    return NextResponse.json({ error: "Failed to fetch submissions" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["STUDENT"]);
    if (authErr) return authErr;

    const assignment = await prisma.assignment.findUnique({
      where: { id: params.id },
      include: {
        class: { include: { enrollments: true } },
        createdBy: true,
      },
    });

    if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

    const isEnrolled = assignment.class.enrollments.some((e) => e.studentId === session!.userId);
    if (!isEnrolled) {
      return NextResponse.json({ error: "Forbidden: You are not enrolled in this class." }, { status: 403 });
    }

    const { fileUrl, fileName, fileSize, comments } = await req.json();

    if (!fileUrl && !comments) {
      return NextResponse.json({ error: "Either a file or comments must be submitted." }, { status: 400 });
    }

    const isLate = new Date() > new Date(assignment.dueDate);
    const submissionStatus = isLate ? "LATE" : "SUBMITTED";

    const submission = await prisma.submission.upsert({
      where: {
        assignmentId_studentId: {
          assignmentId: params.id,
          studentId: session!.userId,
        },
      },
      update: {
        fileUrl: fileUrl || undefined,
        fileName: fileName || undefined,
        fileSize: fileSize !== undefined ? fileSize : undefined,
        comments: comments?.trim(),
        status: submissionStatus,
        submittedAt: new Date(),
      },
      create: {
        assignmentId: params.id,
        studentId: session!.userId,
        fileUrl: fileUrl || null,
        fileName: fileName || null,
        fileSize: fileSize || 0,
        comments: comments?.trim() || null,
        status: submissionStatus,
        submittedAt: new Date(),
      },
    });

    // Notify Teacher
    await createNotification({
      userId: assignment.createdById,
      title: "New Student Submission",
      message: `${session!.name} submitted '${assignment.title}'${isLate ? " (LATE)" : ""}.`,
      type: "ASSIGNMENT",
      link: `/teacher/submissions`,
    });

    await logActivity({
      userId: session?.userId,
      action: "ASSIGNMENT_SUBMITTED",
      entityType: "SUBMISSION",
      entityId: submission.id,
      details: `${session?.name} submitted '${assignment.title}' (${submissionStatus})`,
    });

    return NextResponse.json({ success: true, submission }, { status: 201 });
  } catch (error) {
    console.error("POST submission error:", error);
    return NextResponse.json({ error: "Failed to submit assignment" }, { status: 500 });
  }
}
