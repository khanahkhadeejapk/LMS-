import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { TokenPayload } from "@/lib/auth";

export function requireRole(user: TokenPayload | null, allowedRoles: ("ADMIN" | "TEACHER" | "STUDENT")[]) {
  if (!user) {
    return NextResponse.json({ error: "Unauthorized: Please log in." }, { status: 401 });
  }
  if (!user.isActive) {
    return NextResponse.json({ error: "Account deactivated: Please contact administrator." }, { status: 403 });
  }
  if (!allowedRoles.includes(user.role)) {
    return NextResponse.json({ error: "Forbidden: You do not have permission to access this resource." }, { status: 403 });
  }
  return null;
}

export async function isTeacherAssignedToClass(teacherId: string, classId: string): Promise<boolean> {
  const assignment = await prisma.teacherAssignment.findFirst({
    where: { teacherId, classId },
  });
  return !!assignment;
}

export async function isTeacherAssignedToSubject(teacherId: string, subjectId: string): Promise<boolean> {
  const subject = await prisma.subject.findFirst({
    where: { id: subjectId, teacherId },
  });
  if (subject) return true;

  const assignment = await prisma.teacherAssignment.findFirst({
    where: { teacherId, subjectId },
  });
  return !!assignment;
}

export async function isStudentEnrolledInClass(studentId: string, classId: string): Promise<boolean> {
  const enrollment = await prisma.classEnrollment.findFirst({
    where: { studentId, classId, status: "ACTIVE" },
  });
  return !!enrollment;
}

export async function isStudentEnrolledInSubject(studentId: string, subjectId: string): Promise<boolean> {
  const subject = await prisma.subject.findUnique({
    where: { id: subjectId },
    select: { classId: true },
  });
  if (!subject) return false;
  return isStudentEnrolledInClass(studentId, subject.classId);
}
