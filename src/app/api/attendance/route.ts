import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import {
  isTeacherAssignedToClass,
  isTeacherAssignedToSubject,
  requireRole,
} from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

const VALID_STATUSES = new Set(["PRESENT", "ABSENT", "LATE"]);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function calcRate(present: number, late: number, total: number): number {
  if (total === 0) return 0;
  return Math.round(((present + late) / total) * 100);
}

export async function GET(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!session.isActive) {
      return NextResponse.json(
        { error: "Account deactivated: Please contact administrator." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get("classId") || undefined;
    const subjectId = searchParams.get("subjectId") || undefined;
    const date = searchParams.get("date") || undefined;
    const from = searchParams.get("from") || undefined;
    const to = searchParams.get("to") || undefined;
    const view = searchParams.get("view") || undefined;

    if (date && !DATE_REGEX.test(date)) {
      return NextResponse.json(
        { error: "Invalid date format. Use YYYY-MM-DD." },
        { status: 400 }
      );
    }
    if ((from && !DATE_REGEX.test(from)) || (to && !DATE_REGEX.test(to))) {
      return NextResponse.json(
        { error: "Invalid date range format. Use YYYY-MM-DD." },
        { status: 400 }
      );
    }

    // =========================================================================
    // STUDENT VIEW: strictly scoped to the logged-in student's own records
    // =========================================================================
    if (session.role === "STUDENT") {
      const where: any = { studentId: session.userId };
      if (classId) where.classId = classId;
      if (subjectId) where.subjectId = subjectId;
      if (from || to) {
        where.date = {
          ...(from ? { gte: from } : {}),
          ...(to ? { lte: to } : {}),
        };
      }

      const records = await prisma.attendance.findMany({
        where,
        include: {
          class: { select: { id: true, name: true } },
          subject: { select: { id: true, name: true, code: true } },
          markedBy: { select: { id: true, name: true } },
        },
        orderBy: [{ date: "desc" }, { updatedAt: "desc" }],
        take: 300,
      });

      const summary = { total: records.length, present: 0, absent: 0, late: 0, rate: 0 };
      const groupMap = new Map<
        string,
        {
          key: string;
          classId: string;
          className: string;
          subjectId: string | null;
          subjectName: string;
          total: number;
          present: number;
          absent: number;
          late: number;
          rate: number;
        }
      >();

      for (const r of records) {
        if (r.status === "PRESENT") summary.present++;
        else if (r.status === "LATE") summary.late++;
        else if (r.status === "ABSENT") summary.absent++;

        const gKey = `${r.classId}::${r.subjectId || ""}`;
        const existing = groupMap.get(gKey) || {
          key: gKey,
          classId: r.classId,
          className: r.class.name,
          subjectId: r.subjectId,
          subjectName: r.subject ? `${r.subject.name} (${r.subject.code})` : "Class-wide",
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
          rate: 0,
        };
        existing.total++;
        if (r.status === "PRESENT") existing.present++;
        else if (r.status === "LATE") existing.late++;
        else if (r.status === "ABSENT") existing.absent++;
        groupMap.set(gKey, existing);
      }

      summary.rate = calcRate(summary.present, summary.late, summary.total);
      const breakdown = Array.from(groupMap.values()).map((g) => ({
        ...g,
        rate: calcRate(g.present, g.late, g.total),
      }));

      return NextResponse.json({ records, summary, breakdown });
    }

    // =========================================================================
    // ADMIN / TEACHER: Roster mode for marking a specific class + date
    // =========================================================================
    if (view !== "history" && classId && date) {
      if (session.role === "TEACHER") {
        const assignedClass = await isTeacherAssignedToClass(session.userId, classId);
        const assignedSubject = subjectId
          ? await isTeacherAssignedToSubject(session.userId, subjectId)
          : false;
        if (!assignedClass && !assignedSubject) {
          return NextResponse.json(
            { error: "Forbidden: You are not assigned to this class or subject." },
            { status: 403 }
          );
        }
      }

      if (subjectId) {
        const subj = await prisma.subject.findUnique({
          where: { id: subjectId },
          select: { id: true, classId: true },
        });
        if (!subj || subj.classId !== classId) {
          return NextResponse.json(
            { error: "Selected subject does not belong to this class." },
            { status: 400 }
          );
        }
      }

      const subjectKey = subjectId || "";

      const [enrollments, existingRecords] = await Promise.all([
        prisma.classEnrollment.findMany({
          where: { classId, status: "ACTIVE" },
          include: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                studentProfile: { select: { studentId: true } },
              },
            },
          },
          orderBy: { student: { name: "asc" } },
        }),
        prisma.attendance.findMany({
          where: { classId, subjectKey, date },
          select: {
            id: true,
            studentId: true,
            status: true,
            notes: true,
            updatedAt: true,
          },
        }),
      ]);

      const recordByStudent = new Map(existingRecords.map((r) => [r.studentId, r]));

      let marked = 0;
      let present = 0;
      let absent = 0;
      let late = 0;

      const roster = enrollments.map((e) => {
        const rec = recordByStudent.get(e.student.id);
        if (rec) {
          marked++;
          if (rec.status === "PRESENT") present++;
          else if (rec.status === "LATE") late++;
          else if (rec.status === "ABSENT") absent++;
        }
        return {
          studentId: e.student.id,
          name: e.student.name,
          email: e.student.email,
          avatarUrl: e.student.avatarUrl,
          studentCode: e.student.studentProfile?.studentId || null,
          status: rec?.status || null,
          notes: rec?.notes || "",
          recordId: rec?.id || null,
        };
      });

      return NextResponse.json({
        classId,
        subjectId: subjectId || null,
        date,
        roster,
        summary: {
          totalStudents: roster.length,
          marked,
          unmarked: roster.length - marked,
          present,
          absent,
          late,
        },
      });
    }

    // =========================================================================
    // ADMIN / TEACHER: History & per-student summary mode
    // =========================================================================
    const where: any = {};
    if (classId) where.classId = classId;
    if (subjectId) where.subjectId = subjectId;
    if (from || to) {
      where.date = {
        ...(from ? { gte: from } : {}),
        ...(to ? { lte: to } : {}),
      };
    }

    if (session.role === "TEACHER") {
      const [teacherClasses, teacherSubjects] = await Promise.all([
        prisma.teacherAssignment.findMany({
          where: { teacherId: session.userId },
          select: { classId: true, subjectId: true },
        }),
        prisma.subject.findMany({
          where: { teacherId: session.userId },
          select: { id: true, classId: true },
        }),
      ]);

      const classIds = Array.from(
        new Set([
          ...teacherClasses.map((t) => t.classId),
          ...teacherSubjects.map((s) => s.classId),
        ])
      );
      const subjectIds = Array.from(
        new Set([
          ...teacherClasses.map((t) => t.subjectId).filter(Boolean) as string[],
          ...teacherSubjects.map((s) => s.id),
        ])
      );

      if (classId && !classIds.includes(classId)) {
        return NextResponse.json(
          { error: "Forbidden: You are not assigned to this class." },
          { status: 403 }
        );
      }

      if (subjectId && !subjectIds.includes(subjectId) && !classIds.includes(classId || "")) {
        return NextResponse.json(
          { error: "Forbidden: You are not assigned to this subject." },
          { status: 403 }
        );
      }

      where.AND = [
        {
          OR: [
            { classId: { in: classIds } },
            ...(subjectIds.length ? [{ subjectId: { in: subjectIds } }] : []),
          ],
        },
      ];
    }

    const records = await prisma.attendance.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            studentProfile: { select: { studentId: true } },
          },
        },
        class: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true, code: true } },
        markedBy: { select: { id: true, name: true } },
      },
      orderBy: [{ date: "desc" }, { updatedAt: "desc" }],
      take: 300,
    });

    const studentMap = new Map<
      string,
      {
        studentId: string;
        name: string;
        email: string;
        studentCode: string | null;
        total: number;
        present: number;
        absent: number;
        late: number;
        rate: number;
      }
    >();

    for (const r of records) {
      const existing = studentMap.get(r.studentId) || {
        studentId: r.studentId,
        name: r.student.name,
        email: r.student.email,
        studentCode: r.student.studentProfile?.studentId || null,
        total: 0,
        present: 0,
        absent: 0,
        late: 0,
        rate: 0,
      };
      existing.total++;
      if (r.status === "PRESENT") existing.present++;
      else if (r.status === "LATE") existing.late++;
      else if (r.status === "ABSENT") existing.absent++;
      studentMap.set(r.studentId, existing);
    }

    const studentSummaries = Array.from(studentMap.values())
      .map((s) => ({ ...s, rate: calcRate(s.present, s.late, s.total) }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json({ records, studentSummaries });
  } catch (error) {
    console.error("GET /api/attendance error:", error);
    return NextResponse.json(
      { error: "Failed to load attendance data." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const body = await req.json();
    const { classId, subjectId, date, records } = body;

    if (!classId || !date || !Array.isArray(records)) {
      return NextResponse.json(
        { error: "classId, date, and records array are required." },
        { status: 400 }
      );
    }

    if (!DATE_REGEX.test(date)) {
      return NextResponse.json(
        { error: "Invalid date format. Use YYYY-MM-DD." },
        { status: 400 }
      );
    }

    if (records.length === 0) {
      return NextResponse.json(
        { error: "No attendance records to save." },
        { status: 400 }
      );
    }

    const foundClass = await prisma.class.findUnique({
      where: { id: classId },
      select: { id: true, name: true },
    });
    if (!foundClass) {
      return NextResponse.json({ error: "Class not found." }, { status: 404 });
    }

    const normalizedSubjectId = subjectId ? String(subjectId).trim() : null;
    if (normalizedSubjectId) {
      const subj = await prisma.subject.findUnique({
        where: { id: normalizedSubjectId },
        select: { id: true, classId: true },
      });
      if (!subj || subj.classId !== classId) {
        return NextResponse.json(
          { error: "Selected subject does not belong to this class." },
          { status: 400 }
        );
      }
    }

    // Teacher RBAC check
    if (session!.role === "TEACHER") {
      const assignedClass = await isTeacherAssignedToClass(session!.userId, classId);
      const assignedSubject = normalizedSubjectId
        ? await isTeacherAssignedToSubject(session!.userId, normalizedSubjectId)
        : false;
      if (!assignedClass && !assignedSubject) {
        return NextResponse.json(
          { error: "Forbidden: You are not assigned to this class or subject." },
          { status: 403 }
        );
      }
    }

    // Verify all submitted students belong to this class
    const enrolled = await prisma.classEnrollment.findMany({
      where: { classId, status: "ACTIVE" },
      select: { studentId: true },
    });
    const enrolledIds = new Set(enrolled.map((e) => e.studentId));

    const validEntries: Array<{
      studentId: string;
      status: string;
      notes: string | null;
    }> = [];

    for (const item of records) {
      if (!item || typeof item.studentId !== "string") continue;
      if (!enrolledIds.has(item.studentId)) {
        return NextResponse.json(
          { error: "One or more students are not actively enrolled in this class." },
          { status: 400 }
        );
      }
      const status = String(item.status || "").toUpperCase();
      if (!VALID_STATUSES.has(status)) {
        return NextResponse.json(
          { error: `Invalid attendance status: ${status}` },
          { status: 400 }
        );
      }
      validEntries.push({
        studentId: item.studentId,
        status,
        notes:
          typeof item.notes === "string" && item.notes.trim()
            ? item.notes.trim().slice(0, 300)
            : null,
      });
    }

    if (validEntries.length === 0) {
      return NextResponse.json(
        { error: "No valid attendance entries provided." },
        { status: 400 }
      );
    }

    const subjectKey = normalizedSubjectId || "";

    await prisma.$transaction(
      validEntries.map((entry) =>
        prisma.attendance.upsert({
          where: {
            studentId_classId_subjectKey_date: {
              studentId: entry.studentId,
              classId,
              subjectKey,
              date,
            },
          },
          create: {
            studentId: entry.studentId,
            classId,
            subjectId: normalizedSubjectId,
            subjectKey,
            date,
            status: entry.status,
            notes: entry.notes,
            markedById: session!.userId,
          },
          update: {
            status: entry.status,
            notes: entry.notes,
            markedById: session!.userId,
          },
        })
      )
    );

    await logActivity({
      userId: session!.userId,
      action: "ATTENDANCE_MARKED",
      entityType: "CLASS",
      entityId: classId,
      details: `${session!.name} saved attendance for ${foundClass.name} on ${date} (${validEntries.length} students)`,
    });

    return NextResponse.json({
      success: true,
      savedCount: validEntries.length,
      date,
    });
  } catch (error) {
    console.error("POST /api/attendance error:", error);
    return NextResponse.json(
      { error: "Failed to save attendance." },
      { status: 500 }
    );
  }
}
