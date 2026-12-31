import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest, hashPassword } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Admins can see anyone; Teachers can see themselves and their assigned students; Students can see themselves
    if (session.role === "STUDENT" && session.userId !== params.id) {
      return NextResponse.json({ error: "Forbidden: You can only view your own profile." }, { status: 403 });
    }

    const user = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        adminProfile: true,
        teacherProfile: true,
        studentProfile: true,
        enrollments: {
          include: {
            class: {
              include: {
                course: true,
                subjects: true,
              },
            },
          },
        },
        teacherAssignments: {
          include: {
            class: true,
            subject: true,
          },
        },
        submissions: {
          include: {
            assignment: {
              include: { subject: true },
            },
          },
          orderBy: { submittedAt: "desc" },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("GET /api/users/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch user" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Only Admin can edit other users; regular users can only edit their own profile fields
    const isSelf = session.userId === params.id;
    const isAdmin = session.role === "ADMIN";

    if (!isSelf && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const data = await req.json();
    const { name, phone, avatarUrl, qualification, bio, officeHours, gradeLevel, guardianName, guardianContact, password } = data;

    const updateData: any = {};
    if (name) updateData.name = name.trim();
    if (phone !== undefined) updateData.phone = phone;
    if (avatarUrl) updateData.avatarUrl = avatarUrl;
    if (password && isAdmin) {
      updateData.passwordHash = await hashPassword(password);
    }

    // Role-specific profile updates
    const user = await prisma.user.findUnique({
      where: { id: params.id },
      include: { teacherProfile: true, studentProfile: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.role === "TEACHER" && (qualification !== undefined || bio !== undefined || officeHours !== undefined)) {
      await prisma.teacherProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          qualification: qualification || null,
          bio: bio || null,
          officeHours: officeHours || null,
        },
        update: {
          qualification: qualification !== undefined ? qualification : undefined,
          bio: bio !== undefined ? bio : undefined,
          officeHours: officeHours !== undefined ? officeHours : undefined,
        },
      });
    }

    if (user.role === "STUDENT" && (gradeLevel !== undefined || guardianName !== undefined || guardianContact !== undefined)) {
      await prisma.studentProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          studentId: `STU-${Date.now().toString().slice(-6)}`,
          gradeLevel: gradeLevel || null,
          guardianName: guardianName || null,
          guardianContact: guardianContact || null,
        },
        update: {
          gradeLevel: gradeLevel !== undefined ? gradeLevel : undefined,
          guardianName: guardianName !== undefined ? guardianName : undefined,
          guardianContact: guardianContact !== undefined ? guardianContact : undefined,
        },
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: params.id },
      data: updateData,
      include: {
        teacherProfile: true,
        studentProfile: true,
      },
    });

    await logActivity({
      userId: session.userId,
      action: "USER_UPDATED",
      entityType: "USER",
      entityId: user.id,
      details: `${session.name} updated profile for ${user.name}`,
    });

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error("PUT /api/users/[id] error:", error);
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 });
  }
}

// PATCH for toggling active/inactive status (Admin only)
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const { isActive } = await req.json();

    if (typeof isActive !== "boolean") {
      return NextResponse.json({ error: "isActive boolean is required" }, { status: 400 });
    }

    // Prevent admin from deactivating themselves
    if (session?.userId === params.id && !isActive) {
      return NextResponse.json({ error: "You cannot deactivate your own admin account." }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: params.id },
      data: { isActive },
    });

    await logActivity({
      userId: session?.userId,
      action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
      entityType: "USER",
      entityId: updatedUser.id,
      details: `Admin ${isActive ? "activated" : "deactivated"} user: ${updatedUser.name} (${updatedUser.email})`,
    });

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error("PATCH /api/users/[id] error:", error);
    return NextResponse.json({ error: "Failed to update user status" }, { status: 500 });
  }
}
