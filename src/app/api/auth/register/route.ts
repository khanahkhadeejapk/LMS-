import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Class list for the sign-up form
export async function GET() {
  const classes = await prisma.class.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  return NextResponse.json({ classes });
}

// Public sign-up. It always creates a STUDENT; only an admin can create staff accounts.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim() || null;
    const classId = String(body.classId || "");

    if (!name || !/^\S+@\S+\.\S+$/.test(email) || password.length < 6) {
      return NextResponse.json(
        { error: "Enter your name, a valid email and a password of at least 6 characters." },
        { status: 400 }
      );
    }

    if (await prisma.user.findUnique({ where: { email } })) {
      return NextResponse.json({ error: "This email is already registered. Please sign in." }, { status: 409 });
    }

    if (classId && !(await prisma.class.findUnique({ where: { id: classId } }))) {
      return NextResponse.json({ error: "That class does not exist." }, { status: 400 });
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash: await hashPassword(password),
        role: "STUDENT",
        studentProfile: { create: { studentId: `STU-${Date.now()}` } },
      },
    });

    if (classId) {
      await prisma.classEnrollment.create({ data: { studentId: user.id, classId, status: "ACTIVE" } });
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "Could not create the account." }, { status: 500 });
  }
}
