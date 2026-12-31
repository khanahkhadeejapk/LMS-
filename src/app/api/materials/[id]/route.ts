import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const material = await prisma.material.findUnique({
      where: { id: params.id },
      include: {
        subject: {
          include: {
            class: {
              include: { enrollments: true },
            },
          },
        },
        topic: true,
        uploadedBy: { select: { id: true, name: true, email: true } },
      },
    });

    if (!material) return NextResponse.json({ error: "Material not found" }, { status: 404 });

    // Authorization check for student
    if (session.role === "STUDENT") {
      const isEnrolled = material.subject.class.enrollments.some((e) => e.studentId === session.userId);
      if (!isEnrolled && material.visibility !== "PUBLIC") {
        return NextResponse.json({ error: "Forbidden: You do not have access to this material." }, { status: 403 });
      }
    }

    // Increment download/view count
    await prisma.material.update({
      where: { id: params.id },
      data: { downloadCount: { increment: 1 } },
    });

    return NextResponse.json({ material });
  } catch (error) {
    console.error("GET /api/materials/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch material" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const material = await prisma.material.findUnique({ where: { id: params.id } });
    if (!material) return NextResponse.json({ error: "Material not found" }, { status: 404 });

    if (session?.role === "TEACHER" && material.uploadedById !== session.userId) {
      return NextResponse.json({ error: "Forbidden: You can only edit materials you uploaded." }, { status: 403 });
    }

    const { title, description, topicId, visibility, fileUrl, fileName, fileType, fileSize } = await req.json();

    const updated = await prisma.material.update({
      where: { id: params.id },
      data: {
        title: title?.trim(),
        description: description?.trim(),
        topicId: topicId || null,
        visibility,
        ...(fileUrl && { fileUrl, fileName, fileType, fileSize }),
      },
    });

    return NextResponse.json({ success: true, material: updated });
  } catch (error) {
    console.error("PUT /api/materials/[id] error:", error);
    return NextResponse.json({ error: "Failed to update material" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const material = await prisma.material.findUnique({ where: { id: params.id } });
    if (!material) return NextResponse.json({ error: "Material not found" }, { status: 404 });

    if (session?.role === "TEACHER" && material.uploadedById !== session.userId) {
      return NextResponse.json({ error: "Forbidden: You can only delete materials you uploaded." }, { status: 403 });
    }

    await prisma.material.delete({ where: { id: params.id } });

    await logActivity({
      userId: session?.userId,
      action: "MATERIAL_DELETED",
      entityType: "MATERIAL",
      entityId: params.id,
      details: `${session?.name} deleted material: '${material.title}'`,
    });

    return NextResponse.json({ success: true, message: "Material deleted successfully" });
  } catch (error) {
    console.error("DELETE /api/materials/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete material" }, { status: 500 });
  }
}
