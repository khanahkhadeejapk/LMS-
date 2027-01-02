import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { isTeacherAssignedToClass, isTeacherAssignedToSubject } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";
import { summarizeMaterial } from "@/lib/ai/summarizer";
import {
  AIProviderMode,
  UserCloudOverride,
  getResolvedAIConfig,
} from "@/lib/ai/cloud-runtime";

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized: Please log in." },
        { status: 401 }
      );
    }
    if (!session.isActive) {
      return NextResponse.json(
        { error: "Account deactivated: Please contact administrator." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { materialId, provider: requestedProvider, cloudOverride } = body;

    if (!materialId || typeof materialId !== "string") {
      return NextResponse.json(
        { error: "materialId is required." },
        { status: 400 }
      );
    }

    // Fetch material for RBAC verification
    const material = await prisma.material.findUnique({
      where: { id: materialId },
      select: {
        id: true,
        title: true,
        visibility: true,
        uploadedById: true,
        subjectId: true,
        subject: {
          select: {
            classId: true,
            class: {
              select: {
                enrollments: {
                  where: { studentId: session.userId, status: "ACTIVE" },
                  select: { id: true },
                },
              },
            },
          },
        },
      },
    });

    if (!material) {
      return NextResponse.json(
        { error: "Material not found." },
        { status: 404 }
      );
    }

    if (session.role === "STUDENT") {
      const isEnrolled = material.subject.class.enrollments.length > 0;
      if (material.visibility === "DRAFT" || (!isEnrolled && material.visibility !== "PUBLIC")) {
        return NextResponse.json(
          { error: "Forbidden: You do not have access to this material." },
          { status: 403 }
        );
      }
    } else if (session.role === "TEACHER") {
      const isOwner = material.uploadedById === session.userId;
      const assignedSubject = await isTeacherAssignedToSubject(
        session.userId,
        material.subjectId
      );
      const assignedClass = await isTeacherAssignedToClass(
        session.userId,
        material.subject.classId
      );
      if (!isOwner && !assignedSubject && !assignedClass) {
        return NextResponse.json(
          { error: "Forbidden: You are not assigned to this material's class or subject." },
          { status: 403 }
        );
      }
    }

    const baseConfig = await getResolvedAIConfig();
    const canChoose = baseConfig.allowUserChoice || session.role === "ADMIN";
    const normalizedRequested: AIProviderMode | undefined =
      requestedProvider === "cloud" || requestedProvider === "local"
        ? requestedProvider
        : undefined;

    const effectiveProvider: AIProviderMode =
      canChoose && normalizedRequested
        ? normalizedRequested
        : baseConfig.defaultProvider;

    const safeOverride: UserCloudOverride | null =
      canChoose &&
      effectiveProvider === "cloud" &&
      cloudOverride &&
      typeof cloudOverride === "object"
        ? {
            provider: cloudOverride.provider === "openai" ? "openai" : "gemini",
            model: typeof cloudOverride.model === "string" ? cloudOverride.model : undefined,
            baseUrl: typeof cloudOverride.baseUrl === "string" ? cloudOverride.baseUrl : undefined,
            apiKey: typeof cloudOverride.apiKey === "string" ? cloudOverride.apiKey : undefined,
          }
        : null;

    const summary = await summarizeMaterial(materialId, {
      provider: effectiveProvider,
      cloudOverride: safeOverride,
    });

    await logActivity({
      userId: session.userId,
      action: "MATERIAL_SUMMARIZED",
      entityType: "MATERIAL",
      entityId: materialId,
      details: `${session.name} generated AI study pack for '${material.title}' (${effectiveProvider})`,
    });

    return NextResponse.json({ success: true, summary });
  } catch (error: any) {
    console.error("[API /api/ai/summarize] Error:", error?.message || "unknown error");
    return NextResponse.json(
      {
        error:
          error?.message ||
          "Failed to summarize material. Please try again.",
      },
      { status: 500 }
    );
  }
}
