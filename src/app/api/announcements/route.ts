import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";
import { notifyUsers } from "@/lib/notify";

export async function GET(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const priority = searchParams.get("priority");

    const where: any = {
      status: "PUBLISHED",
    };

    if (priority && priority !== "ALL") {
      where.priority = priority;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { content: { contains: search } },
      ];
    }

    if (session.role === "STUDENT") {
      // Find classes student is enrolled in
      const enrollments = await prisma.classEnrollment.findMany({
        where: { studentId: session.userId, status: "ACTIVE" },
        include: { class: { include: { subjects: true } } },
      });
      const classIds = enrollments.map((e) => e.classId);
      const courseIds = enrollments.map((e) => e.class.courseId);
      const subjectIds = enrollments.flatMap((e) => e.class.subjects.map((s) => s.id));

      where.OR = [
        { targetType: "ALL" },
        { targetType: "COURSE", targetCourseId: { in: courseIds } },
        { targetType: "CLASS", targetClassId: { in: classIds } },
        { targetType: "SUBJECT", targetSubjectId: { in: subjectIds } },
      ];
    } else if (session.role === "TEACHER") {
      const teacherAssignments = await prisma.teacherAssignment.findMany({
        where: { teacherId: session.userId },
        select: { classId: true, subjectId: true },
      });
      const classIds = teacherAssignments.map((t) => t.classId);
      const subjectIds = teacherAssignments.map((t) => t.subjectId).filter(Boolean) as string[];

      where.OR = [
        { authorId: session.userId },
        { targetType: "ALL" },
        { targetType: "CLASS", targetClassId: { in: classIds } },
        { targetType: "SUBJECT", targetSubjectId: { in: subjectIds } },
      ];
    }

    const announcements = await prisma.announcement.findMany({
      where,
      include: {
        author: { select: { id: true, name: true, role: true, avatarUrl: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ announcements });
  } catch (error) {
    console.error("GET /api/announcements error:", error);
    return NextResponse.json({ error: "Failed to fetch announcements" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const { title, content, targetType, targetCourseId, targetClassId, targetSubjectId, priority } = await req.json();

    if (!title || !content) {
      return NextResponse.json({ error: "Title and content are required." }, { status: 400 });
    }

    const announcement = await prisma.announcement.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        authorId: session!.userId,
        targetType: targetType || "ALL",
        targetCourseId: targetCourseId || null,
        targetClassId: targetClassId || null,
        targetSubjectId: targetSubjectId || null,
        priority: priority || "NORMAL",
        status: "PUBLISHED",
      },
      include: {
        author: { select: { id: true, name: true } },
      },
    });

    // Determine target users to notify
    let recipientIds: string[] = [];
    if (targetType === "ALL") {
      const allActiveUsers = await prisma.user.findMany({
        where: { isActive: true, id: { not: session!.userId } },
        select: { id: true },
      });
      recipientIds = allActiveUsers.map((u) => u.id);
    } else if (targetClassId) {
      const enrollments = await prisma.classEnrollment.findMany({
        where: { classId: targetClassId, status: "ACTIVE" },
        select: { studentId: true },
      });
      recipientIds = enrollments.map((e) => e.studentId);
    } else if (targetSubjectId) {
      const subject = await prisma.subject.findUnique({
        where: { id: targetSubjectId },
        include: { class: { include: { enrollments: true } } },
      });
      if (subject) {
        recipientIds = subject.class.enrollments.map((e) => e.studentId);
      }
    }

    if (recipientIds.length > 0) {
      await notifyUsers(
        recipientIds,
        `Announcement: ${announcement.title}`,
        announcement.content.slice(0, 120) + (announcement.content.length > 120 ? "..." : ""),
        "ANNOUNCEMENT",
        "/student/announcements"
      );
    }

    await logActivity({
      userId: session?.userId,
      action: "ANNOUNCEMENT_PUBLISHED",
      entityType: "ANNOUNCEMENT",
      entityId: announcement.id,
      details: `${session?.name} published announcement: '${announcement.title}'`,
    });

    return NextResponse.json({ success: true, announcement }, { status: 201 });
  } catch (error) {
    console.error("POST /api/announcements error:", error);
    return NextResponse.json({ error: "Failed to publish announcement" }, { status: 500 });
  }
}
