import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const requestedStudentId = searchParams.get("studentId");

    let targetStudentId = session.userId;
    if (requestedStudentId && (session.role === "ADMIN" || session.role === "TEACHER")) {
      targetStudentId = requestedStudentId;
    }

    // Get student's enrolled classes and subjects
    const enrollments = await prisma.classEnrollment.findMany({
      where: { studentId: targetStudentId, status: "ACTIVE" },
      include: {
        class: {
          include: {
            course: true,
            subjects: {
              include: {
                teacher: { select: { id: true, name: true } },
                assignments: {
                  where: { status: "PUBLISHED" },
                  include: {
                    submissions: {
                      where: { studentId: targetStudentId },
                    },
                  },
                },
                materials: {
                  select: { id: true },
                },
              },
            },
          },
        },
      },
    });

    // Compute progress metrics per subject
    const subjectProgress = enrollments.flatMap((enrollment) =>
      enrollment.class.subjects.map((subject) => {
        const totalAssignments = subject.assignments.length;
        const submittedAssignments = subject.assignments.filter((a) => a.submissions.length > 0);
        const gradedSubmissions = subject.assignments
          .flatMap((a) => a.submissions)
          .filter((s) => s.status === "GRADED" && s.gradeMarks !== null);

        let totalPercentage = 0;
        gradedSubmissions.forEach((s) => {
          const assign = subject.assignments.find((a) => a.id === s.assignmentId);
          if (assign && assign.maxMarks > 0) {
            totalPercentage += (s.gradeMarks! / assign.maxMarks) * 100;
          }
        });

        const averageScore = gradedSubmissions.length > 0
          ? Math.round(totalPercentage / gradedSubmissions.length)
          : null;

        const completionRate = totalAssignments > 0
          ? Math.round((submittedAssignments.length / totalAssignments) * 100)
          : 100;

        return {
          subjectId: subject.id,
          subjectName: subject.name,
          subjectCode: subject.code,
          className: enrollment.class.name,
          courseName: enrollment.class.course.title,
          teacherName: subject.teacher?.name || "Unassigned",
          totalAssignments,
          submittedCount: submittedAssignments.length,
          pendingCount: totalAssignments - submittedAssignments.length,
          gradedCount: gradedSubmissions.length,
          completionRate,
          averageScore,
          materialsCount: subject.materials.length,
        };
      })
    );

    const totalAssigned = subjectProgress.reduce((acc, curr) => acc + curr.totalAssignments, 0);
    const totalSubmitted = subjectProgress.reduce((acc, curr) => acc + curr.submittedCount, 0);
    const validScores = subjectProgress.filter((s) => s.averageScore !== null);
    const overallGpa = validScores.length > 0
      ? (validScores.reduce((acc, curr) => acc + curr.averageScore!, 0) / validScores.length).toFixed(1)
      : null;

    return NextResponse.json({
      studentId: targetStudentId,
      overallSummary: {
        totalSubjects: subjectProgress.length,
        totalAssignments: totalAssigned,
        totalSubmitted,
        totalPending: totalAssigned - totalSubmitted,
        overallCompletionRate: totalAssigned > 0 ? Math.round((totalSubmitted / totalAssigned) * 100) : 100,
        overallAverageGrade: overallGpa,
      },
      subjectProgress,
    });
  } catch (error) {
    console.error("GET /api/progress error:", error);
    return NextResponse.json({ error: "Failed to fetch student progress" }, { status: 500 });
  }
}
