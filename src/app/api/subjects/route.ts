import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get("classId");
    const search = searchParams.get("search")?.trim();

    const where: any = {};
    if (classId) where.classId = classId;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { code: { contains: search } },
        { description: { contains: search } },
      ];
    }

    if (session.role === "TEACHER") {
      where.OR = [
        { teacherId: session.userId },
        { teacherAssignments: { some: { teacherId: session.userId } } },
      ];
    } else if (session.role === "STUDENT") {
      // Find classes the student is enrolled in
      const enrollments = await prisma.classEnrollment.findMany({
        where: { studentId: session.userId, status: "ACTIVE" },
        select: { classId: true },
      });
      const enrolledClassIds = enrollments.map((e) => e.classId);

      where.classId = { in: enrolledClassIds };
    }

    const subjects = await prisma.subject.findMany({
      where,
      include: {
        class: { select: { id: true, name: true, course: { select: { title: true } } } },
        teacher: { select: { id: true, name: true, email: true, avatarUrl: true } },
        topics: {
          orderBy: { orderIndex: "asc" },
        },
        _count: {
          select: {
            materials: true,
            assignments: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ subjects });
  } catch (error) {
    console.error("GET /api/subjects error:", error);
    return NextResponse.json({ error: "Failed to fetch subjects" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const { name, code, description, classId, teacherId, status } = await req.json();

    if (!name || !code || !classId) {
      return NextResponse.json({ error: "Name, Code, and Class are required." }, { status: 400 });
    }

    const subject = await prisma.subject.create({
      data: {
        name: name.trim(),
        code: code.toUpperCase().trim(),
        description: description?.trim() || null,
        classId,
        teacherId: teacherId || null,
        status: status || "ACTIVE",
      },
      include: {
        class: true,
        teacher: true,
      },
    });

    // Also add to TeacherAssignment if teacherId is provided
    if (teacherId) {
      await prisma.teacherAssignment.upsert({
        where: {
          teacherId_classId_subjectId: {
            teacherId,
            classId,
            subjectId: subject.id,
          },
        },
        update: {},
        create: {
          teacherId,
          classId,
          subjectId: subject.id,
        },
      });
    }

    await logActivity({
      userId: session?.userId,
      action: "SUBJECT_CREATED",
      entityType: "SUBJECT",
      entityId: subject.id,
      details: `Admin created subject ${subject.name} (${subject.code})`,
    });

    return NextResponse.json({ success: true, subject }, { status: 201 });
  } catch (error) {
    console.error("POST /api/subjects error:", error);
    return NextResponse.json({ error: "Failed to create subject" }, { status: 500 });
  }
}
