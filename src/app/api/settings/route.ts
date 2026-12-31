import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { logActivity } from "@/lib/activity";

const SECRET_SETTING_KEYS = new Set(["ai_cloud_api_key"]);

export async function GET() {
  try {
    const settings = await prisma.systemSetting.findMany();
    const settingsMap: Record<string, string> = {};
    let hasCloudKey = Boolean(
      (process.env.GEMINI_API_KEY || "").trim() ||
        (process.env.OPENAI_API_KEY || "").trim()
    );

    for (const curr of settings) {
      if (SECRET_SETTING_KEYS.has(curr.key)) {
        if (curr.value && curr.value.trim().length > 0) {
          hasCloudKey = true;
        }
        continue;
      }
      settingsMap[curr.key] = curr.value;
    }

    settingsMap.ai_cloud_api_key_configured = hasCloudKey ? "true" : "false";

    return NextResponse.json({ settings: settingsMap });
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN"]);
    if (authErr) return authErr;

    const data = await req.json();
    const clearCloudKey = Boolean(data.ai_cloud_api_key_clear);

    const updates: Promise<any>[] = [];

    if (clearCloudKey) {
      updates.push(
        prisma.systemSetting.deleteMany({
          where: { key: "ai_cloud_api_key" },
        })
      );
    }

    for (const [key, value] of Object.entries(data)) {
      if (
        key === "ai_cloud_api_key_configured" ||
        key === "ai_cloud_api_key_clear"
      ) {
        continue;
      }

      // Don't overwrite an existing stored API key if left blank
      if (key === "ai_cloud_api_key") {
        const trimmed = String(value ?? "").trim();
        if (!trimmed || clearCloudKey) continue;
        updates.push(
          prisma.systemSetting.upsert({
            where: { key },
            create: { key, value: trimmed },
            update: { value: trimmed },
          })
        );
        continue;
      }

      updates.push(
        prisma.systemSetting.upsert({
          where: { key },
          create: { key, value: String(value ?? "") },
          update: { value: String(value ?? "") },
        })
      );
    }

    await Promise.all(updates);

    await logActivity({
      userId: session?.userId,
      action: "SETTINGS_UPDATED",
      entityType: "SETTINGS",
      details: "Admin updated platform configuration settings",
    });

    return NextResponse.json({
      success: true,
      message: "Settings updated successfully",
    });
  } catch (error) {
    console.error("PUT /api/settings error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
