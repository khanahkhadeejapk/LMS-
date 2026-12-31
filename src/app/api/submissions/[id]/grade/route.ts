import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";
import { createNotification } from "@/lib/notify";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const { marks, feedback } = await req.json();

    if (marks === undefined || marks === null || isNaN(Number(marks))) {
      return NextResponse.json({ error: "Valid marks score is required." }, { status: 400 });
    }

    const submission = await prisma.submission.findUnique({
      where: { id: params.id },
      include: {
        assignment: { select: { id: true, title: true, maxMarks: true, createdById: true } },
        student: { select: { id: true, name: true } },
      },
    });

    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }

    const numericMarks = parseFloat(marks);
    if (numericMarks < 0 || numericMarks > submission.assignment.maxMarks) {
      return NextResponse.json(
        { error: `Marks must be between 0 and maximum possible marks (${submission.assignment.maxMarks}).` },
        { status: 400 }
      );
    }

    const updatedSubmission = await prisma.submission.update({
      where: { id: params.id },
      data: {
        gradeMarks: numericMarks,
        gradeFeedback: feedback?.trim() || null,
        status: "GRADED",
        gradedAt: new Date(),
        gradedById: session!.userId,
      },
      include: {
        assignment: true,
        student: { select: { id: true, name: true, email: true } },
        gradedBy: { select: { id: true, name: true } },
      },
    });

    // Notify student of their grade and feedback
    await createNotification({
      userId: submission.student.id,
      title: `Assignment Graded: ${submission.assignment.title}`,
      message: `${session!.name} graded your submission with ${numericMarks}/${submission.assignment.maxMarks} marks. ${feedback ? `Feedback: "${feedback}"` : ""}`,
      type: "GRADE",
      link: `/student/assignments`,
    });

    await logActivity({
      userId: session?.userId,
      action: "SUBMISSION_GRADED",
      entityType: "SUBMISSION",
      entityId: updatedSubmission.id,
      details: `${session?.name} awarded ${numericMarks}/${submission.assignment.maxMarks} to ${submission.student.name}`,
    });

    return NextResponse.json({ success: true, submission: updatedSubmission });
  } catch (error) {
    console.error("Grading error:", error);
    return NextResponse.json({ error: "Failed to submit grade" }, { status: 500 });
  }
}
