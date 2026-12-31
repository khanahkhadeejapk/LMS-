import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest, hashPassword } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role"); // "STUDENT", "TEACHER", "ADMIN"
    const search = searchParams.get("search")?.trim();
    const status = searchParams.get("status"); // "active", "inactive"
    const classId = searchParams.get("classId");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const skip = (page - 1) * limit;

    const where: any = {};

    if (role) {
      where.role = role.toUpperCase();
    }

    if (status === "active") where.isActive = true;
    if (status === "inactive") where.isActive = false;

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { studentProfile: { studentId: { contains: search } } },
      ];
    }

    // Role-specific scope: If user is TEACHER, they can ONLY access students in their assigned classes!
    if (session?.role === "TEACHER") {
      // Find classes assigned to this teacher
      const assignments = await prisma.teacherAssignment.findMany({
        where: { teacherId: session.userId },
        select: { classId: true },
      });
      const assignedClassIds = assignments.map((a) => a.classId);

      where.role = "STUDENT";
      where.enrollments = {
        some: {
          classId: classId ? classId : { in: assignedClassIds },
          status: "ACTIVE",
        },
      };
    } else if (classId) {
      where.enrollments = {
        some: { classId, status: "ACTIVE" },
      };
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          avatarUrl: true,
          phone: true,
          isActive: true,
          createdAt: true,
          studentProfile: true,
          teacherProfile: true,
          enrollments: {
            include: {
              class: {
                select: { id: true, name: true, course: { select: { title: true } } },
              },
            },
          },
          teacherAssignments: {
            include: {
              class: { select: { id: true, name: true } },
              subject: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      users,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/users error:", error);
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const data = await req.json();
    const { email, password, name, role, phone, qualification, bio, studentId, gradeLevel, classId } = data;

    if (!email || !password || !name || !role) {
      return NextResponse.json({ error: "Missing required fields: email, password, name, role." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
    if (existing) {
      return NextResponse.json({ error: "A user with this email address already exists." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`;

    const newUser = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        passwordHash,
        name: name.trim(),
        role: role.toUpperCase(),
        phone: phone || null,
        avatarUrl,
        isActive: true,
        ...(role.toUpperCase() === "ADMIN" && {
          adminProfile: { create: {} },
        }),
        ...(role.toUpperCase() === "TEACHER" && {
          teacherProfile: {
            create: {
              qualification: qualification || null,
              bio: bio || null,
            },
          },
        }),
        ...(role.toUpperCase() === "STUDENT" && {
          studentProfile: {
            create: {
              studentId: studentId || `STU-${Date.now().toString().slice(-6)}`,
              gradeLevel: gradeLevel || null,
            },
          },
          ...(classId && {
            enrollments: {
              create: {
                classId,
                status: "ACTIVE",
              },
            },
          }),
        }),
      },
      include: {
        studentProfile: true,
        teacherProfile: true,
      },
    });

    await logActivity({
      userId: session?.userId,
      action: "USER_CREATED",
      entityType: "USER",
      entityId: newUser.id,
      details: `Admin created ${newUser.role} user: ${newUser.name} (${newUser.email})`,
    });

    return NextResponse.json({ success: true, user: newUser }, { status: 201 });
  } catch (error) {
    console.error("POST /api/users error:", error);
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
  }
}
