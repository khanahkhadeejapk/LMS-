import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (session.role === "ADMIN") {
      const [
        totalStudents,
        totalTeachers,
        totalCourses,
        totalClasses,
        totalSubjects,
        activeUsers,
        inactiveUsers,
        totalMaterials,
        totalAssignments,
        pendingSubmissions,
        recentActivity,
        recentUsers,
        recentMaterialsList,
        classesWithStats,
      ] = await Promise.all([
        prisma.user.count({ where: { role: "STUDENT" } }),
        prisma.user.count({ where: { role: "TEACHER" } }),
        prisma.course.count(),
        prisma.class.count(),
        prisma.subject.count(),
        prisma.user.count({ where: { isActive: true } }),
        prisma.user.count({ where: { isActive: false } }),
        prisma.material.count(),
        prisma.assignment.count(),
        prisma.submission.count({ where: { status: "SUBMITTED" } }),
        prisma.activityLog.findMany({
          take: 10,
          orderBy: { createdAt: "desc" },
          include: { user: { select: { name: true, role: true, avatarUrl: true } } },
        }),
        prisma.user.findMany({
          take: 5,
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
        }),
        prisma.material.findMany({
          take: 5,
          orderBy: { createdAt: "desc" },
          include: {
            subject: { select: { name: true } },
            uploadedBy: { select: { name: true } },
          },
        }),
        prisma.class.findMany({
          take: 6,
          include: {
            course: { select: { title: true } },
            _count: { select: { enrollments: true, subjects: true } },
          },
        }),
      ]);

      // Calculate submission status distribution
      const [submittedCount, lateCount, gradedCount] = await Promise.all([
        prisma.submission.count({ where: { status: "SUBMITTED" } }),
        prisma.submission.count({ where: { status: "LATE" } }),
        prisma.submission.count({ where: { status: "GRADED" } }),
      ]);

      return NextResponse.json({
        stats: {
          totalStudents,
          totalTeachers,
          totalCourses,
          totalClasses,
          totalSubjects,
          activeUsers,
          inactiveUsers,
          totalMaterials,
          totalAssignments,
          pendingSubmissions,
        },
        charts: {
          submissions: [
            { name: "Graded", count: gradedCount, color: "#10b981" },
            { name: "Pending", count: submittedCount, color: "#f59e0b" },
            { name: "Late", count: lateCount, color: "#ef4444" },
          ],
          classDistribution: classesWithStats.map((c) => ({
            name: c.name,
            students: c._count.enrollments,
            subjects: c._count.subjects,
          })),
        },
        recentActivity,
        recentUsers,
        recentMaterials: recentMaterialsList,
      });
    }

    if (session.role === "TEACHER") {
      const teacherAssignments = await prisma.teacherAssignment.findMany({
        where: { teacherId: session.userId },
        select: { classId: true, subjectId: true },
      });
      const assignedClassIds = Array.from(new Set(teacherAssignments.map((t) => t.classId)));
      const assignedSubjectIds = Array.from(new Set(teacherAssignments.map((t) => t.subjectId).filter(Boolean))) as string[];

      // Unique students count across teacher's classes
      const enrollments = await prisma.classEnrollment.findMany({
        where: { classId: { in: assignedClassIds }, status: "ACTIVE" },
        select: { studentId: true },
      });
      const uniqueStudentIds = Array.from(new Set(enrollments.map((e) => e.studentId)));

      const [
        uploadedMaterialsCount,
        assignmentsCount,
        pendingSubmissionsToGrade,
        recentSubmissions,
        recentUploads,
        recentAnnouncements,
      ] = await Promise.all([
        prisma.material.count({ where: { uploadedById: session.userId } }),
        prisma.assignment.count({ where: { createdById: session.userId } }),
        prisma.submission.count({
          where: {
            assignment: { createdById: session.userId },
            status: "SUBMITTED",
          },
        }),
        prisma.submission.findMany({
          where: { assignment: { createdById: session.userId } },
          take: 6,
          orderBy: { submittedAt: "desc" },
          include: {
            student: { select: { name: true, email: true, avatarUrl: true } },
            assignment: { select: { title: true, maxMarks: true } },
          },
        }),
        prisma.material.findMany({
          where: { uploadedById: session.userId },
          take: 5,
          orderBy: { createdAt: "desc" },
          include: { subject: { select: { name: true } } },
        }),
        prisma.announcement.findMany({
          where: { authorId: session.userId },
          take: 5,
          orderBy: { createdAt: "desc" },
        }),
      ]);

      return NextResponse.json({
        stats: {
          assignedStudents: uniqueStudentIds.length,
          classesCount: assignedClassIds.length,
          subjectsCount: assignedSubjectIds.length,
          uploadedMaterials: uploadedMaterialsCount,
          assignments: assignmentsCount,
          pendingSubmissions: pendingSubmissionsToGrade,
        },
        recentSubmissions,
        recentUploads,
        recentAnnouncements,
      });
    }

    if (session.role === "STUDENT") {
      const enrollments = await prisma.classEnrollment.findMany({
        where: { studentId: session.userId, status: "ACTIVE" },
        include: {
          class: {
            include: {
              course: true,
              subjects: {
                include: {
                  teacher: { select: { name: true } },
                  _count: { select: { materials: true, assignments: true } },
                },
              },
            },
          },
        },
      });

      const classIds = enrollments.map((e) => e.classId);
      const subjects = enrollments.flatMap((e) => e.class.subjects);
      const subjectIds = subjects.map((s) => s.id);

      // Student assignments
      const assignments = await prisma.assignment.findMany({
        where: { classId: { in: classIds }, status: "PUBLISHED" },
        include: {
          subject: { select: { name: true, code: true } },
          submissions: {
            where: { studentId: session.userId },
          },
        },
        orderBy: { dueDate: "asc" },
      });

      const submittedAssignmentIds = new Set(
        assignments.filter((a) => a.submissions.length > 0).map((a) => a.id)
      );

      const pendingAssignments = assignments.filter((a) => !submittedAssignmentIds.has(a.id));
      const submittedAssignments = assignments.filter((a) => submittedAssignmentIds.has(a.id));

      // Graded submissions & average calculation
      const studentSubmissions = await prisma.submission.findMany({
        where: { studentId: session.userId },
        include: {
          assignment: { select: { title: true, maxMarks: true, subject: { select: { name: true } } } },
        },
        orderBy: { submittedAt: "desc" },
      });

      const gradedSubmissions = studentSubmissions.filter((s) => s.status === "GRADED" && s.gradeMarks !== null);
      let totalPercentage = 0;
      gradedSubmissions.forEach((s) => {
        const pct = (s.gradeMarks! / s.assignment.maxMarks) * 100;
        totalPercentage += pct;
      });
      const averageGrade = gradedSubmissions.length > 0 ? (totalPercentage / gradedSubmissions.length).toFixed(1) : null;

      // Recent materials
      const recentMaterials = await prisma.material.findMany({
        where: { subjectId: { in: subjectIds }, visibility: { not: "DRAFT" } },
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { subject: { select: { name: true } } },
      });

      // Recent announcements
      const recentAnnouncements = await prisma.announcement.findMany({
        where: {
          status: "PUBLISHED",
          OR: [
            { targetType: "ALL" },
            { targetType: "CLASS", targetClassId: { in: classIds } },
            { targetType: "SUBJECT", targetSubjectId: { in: subjectIds } },
          ],
        },
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { author: { select: { name: true, role: true } } },
      });

      return NextResponse.json({
        stats: {
          enrolledClasses: enrollments.length,
          subjectsCount: subjects.length,
          pendingAssignmentsCount: pendingAssignments.length,
          completedAssignmentsCount: submittedAssignments.length,
          averageGrade,
        },
        enrollments,
        pendingAssignments: pendingAssignments.slice(0, 5),
        recentMaterials,
        recentAnnouncements,
        recentSubmissions: studentSubmissions.slice(0, 5),
      });
    }

    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  } catch (error) {
    console.error("GET /api/dashboard/stats error:", error);
    return NextResponse.json({ error: "Failed to fetch dashboard stats" }, { status: 500 });
  }
}
