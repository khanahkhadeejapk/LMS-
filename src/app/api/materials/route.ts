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
    const subjectId = searchParams.get("subjectId");
    const topicId = searchParams.get("topicId");
    const fileType = searchParams.get("fileType"); // e.g. "pdf", "docx"
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "30", 10);
    const skip = (page - 1) * limit;

    const where: any = {};

    if (subjectId) where.subjectId = subjectId;
    if (topicId) where.topicId = topicId;
    if (fileType && fileType !== "all") {
      where.fileType = fileType.toLowerCase();
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { subject: { name: { contains: search } } },
        { topic: { name: { contains: search } } },
      ];
    }

    // Role-based scoping:
    if (session.role === "STUDENT") {
      // Find classes the student is enrolled in
      const enrollments = await prisma.classEnrollment.findMany({
        where: { studentId: session.userId, status: "ACTIVE" },
        select: { classId: true },
      });
      const enrolledClassIds = enrollments.map((e) => e.classId);

      // Student can only see materials in their enrolled classes, and not DRAFT status
      where.visibility = { not: "DRAFT" };
      where.subject = {
        classId: { in: enrolledClassIds },
      };
    } else if (session.role === "TEACHER") {
      // Find subjects assigned to teacher or classes assigned
      const teacherAssignments = await prisma.teacherAssignment.findMany({
        where: { teacherId: session.userId },
        select: { subjectId: true, classId: true },
      });
      const assignedSubjectIds = teacherAssignments
        .map((t) => t.subjectId)
        .filter(Boolean) as string[];

      // Or subjects where teacherId is set directly
      where.OR = [
        { uploadedById: session.userId },
        { subjectId: { in: assignedSubjectIds } },
        { subject: { teacherId: session.userId } },
      ];
    }

    const [total, materials] = await Promise.all([
      prisma.material.count({ where }),
      prisma.material.findMany({
        where,
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
              class: { select: { id: true, name: true } },
            },
          },
          topic: { select: { id: true, name: true } },
          uploadedBy: { select: { id: true, name: true, role: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      materials,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/materials error:", error);
    return NextResponse.json({ error: "Failed to fetch materials" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const data = await req.json();
    const { title, description, subjectId, topicId, fileUrl, fileName, fileType, fileSize, visibility } = data;

    if (!title || !subjectId || !fileUrl || !fileName) {
      return NextResponse.json({ error: "Title, Subject, and File are required." }, { status: 400 });
    }

    // Verify teacher owns or is assigned to this subject (unless ADMIN)
    if (session?.role === "TEACHER") {
      const subject = await prisma.subject.findFirst({
        where: {
          id: subjectId,
          OR: [
            { teacherId: session.userId },
            { teacherAssignments: { some: { teacherId: session.userId } } },
          ],
        },
      });
      if (!subject) {
        return NextResponse.json({ error: "Forbidden: You are not assigned to this subject." }, { status: 403 });
      }
    }

    const material = await prisma.material.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        subjectId,
        topicId: topicId || null,
        fileUrl,
        fileName,
        fileType: fileType?.toLowerCase() || "pdf",
        fileSize: fileSize || 0,
        uploadedById: session!.userId,
        visibility: visibility || "ENROLLED_ONLY",
      },
      include: {
        subject: { include: { class: { include: { enrollments: true } } } },
      },
    });

    // Notify all enrolled students in the class
    const studentUserIds = material.subject.class.enrollments.map((e) => e.studentId);
    if (studentUserIds.length > 0) {
      await notifyUsers(
        studentUserIds,
        "New Learning Material Uploaded",
        `'${material.title}' is now available in ${material.subject.name}.`,
        "MATERIAL",
        "/student/materials"
      );
    }

    await logActivity({
      userId: session?.userId,
      action: "MATERIAL_UPLOAD",
      entityType: "MATERIAL",
      details: `${session?.name} uploaded material: '${material.title}' in ${material.subject.name}`,
    });

    // Asynchronously trigger Local RAG vector indexing without blocking the HTTP response
    import("@/lib/ai/document-processor").then(({ ingestDocumentForRAG }) => {
      ingestDocumentForRAG(material.id).catch((err) =>
        console.warn(`[RAG Auto-Ingest] Background indexing error for material ${material.id}:`, err)
      );
    });

    return NextResponse.json({ success: true, material }, { status: 201 });
  } catch (error) {
    console.error("POST /api/materials error:", error);
    return NextResponse.json({ error: "Failed to create material" }, { status: 500 });
  }
}
