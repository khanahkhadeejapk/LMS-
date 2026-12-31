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
    const classId = searchParams.get("classId");
    const subjectId = searchParams.get("subjectId");
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();

    const where: any = {};
    if (classId) where.classId = classId;
    if (subjectId) where.subjectId = subjectId;
    if (status && status !== "ALL") where.status = status;

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { subject: { name: { contains: search } } },
      ];
    }

    if (session.role === "STUDENT") {
      // Find classes the student is enrolled in
      const enrollments = await prisma.classEnrollment.findMany({
        where: { studentId: session.userId, status: "ACTIVE" },
        select: { classId: true },
      });
      const enrolledClassIds = enrollments.map((e) => e.classId);

      where.classId = { in: enrolledClassIds };
      where.status = "PUBLISHED";
    } else if (session.role === "TEACHER") {
      // Teacher sees assignments in their assigned classes/subjects or created by them
      const teacherAssignments = await prisma.teacherAssignment.findMany({
        where: { teacherId: session.userId },
        select: { classId: true },
      });
      const assignedClassIds = teacherAssignments.map((t) => t.classId);

      where.OR = [
        { createdById: session.userId },
        { classId: { in: assignedClassIds } },
      ];
    }

    const assignments = await prisma.assignment.findMany({
      where,
      include: {
        subject: { select: { id: true, name: true, code: true } },
        class: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
        submissions: {
          where: session.role === "STUDENT" ? { studentId: session.userId } : undefined,
          select: {
            id: true,
            studentId: true,
            status: true,
            gradeMarks: true,
            gradeFeedback: true,
            submittedAt: true,
            fileUrl: true,
            fileName: true,
          },
        },
        _count: {
          select: { submissions: true },
        },
      },
      orderBy: { dueDate: "asc" },
    });

    return NextResponse.json({ assignments });
  } catch (error) {
    console.error("GET /api/assignments error:", error);
    return NextResponse.json({ error: "Failed to fetch assignments" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const data = await req.json();
    const { title, description, instructions, subjectId, classId, dueDate, startDate, maxMarks, attachmentUrl, attachmentName, status } = data;

    if (!title || !subjectId || !classId || !dueDate) {
      return NextResponse.json({ error: "Title, Subject, Class, and Due Date are required." }, { status: 400 });
    }

    const assignment = await prisma.assignment.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        instructions: instructions?.trim() || null,
        subjectId,
        classId,
        createdById: session!.userId,
        startDate: startDate ? new Date(startDate) : new Date(),
        dueDate: new Date(dueDate),
        maxMarks: maxMarks ? parseInt(maxMarks, 10) : 100,
        status: status || "PUBLISHED",
        attachmentUrl: attachmentUrl || null,
        attachmentName: attachmentName || null,
      },
      include: {
        class: { include: { enrollments: true } },
        subject: true,
      },
    });

    // Notify enrolled students
    if (assignment.status === "PUBLISHED") {
      const studentUserIds = assignment.class.enrollments.map((e) => e.studentId);
      if (studentUserIds.length > 0) {
        await notifyUsers(
          studentUserIds,
          "New Assignment Posted",
          `'${assignment.title}' has been assigned in ${assignment.subject.name}. Due on ${new Date(assignment.dueDate).toLocaleDateString()}.`,
          "ASSIGNMENT",
          "/student/assignments"
        );
      }
    }

    await logActivity({
      userId: session?.userId,
      action: "ASSIGNMENT_CREATED",
      entityType: "ASSIGNMENT",
      entityId: assignment.id,
      details: `${session?.name} created assignment: '${assignment.title}'`,
    });

    return NextResponse.json({ success: true, assignment }, { status: 201 });
  } catch (error) {
    console.error("POST /api/assignments error:", error);
    return NextResponse.json({ error: "Failed to create assignment" }, { status: 500 });
  }
}
