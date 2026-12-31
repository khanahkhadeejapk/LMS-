import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const announcement = await prisma.announcement.findUnique({ where: { id: params.id } });
    if (!announcement) return NextResponse.json({ error: "Announcement not found" }, { status: 404 });

    if (session?.role === "TEACHER" && announcement.authorId !== session.userId) {
      return NextResponse.json({ error: "Forbidden: You can only delete announcements you published." }, { status: 403 });
    }

    await prisma.announcement.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true, message: "Announcement deleted" });
  } catch (error) {
    console.error("DELETE /api/announcements/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete announcement" }, { status: 500 });
  }
}
