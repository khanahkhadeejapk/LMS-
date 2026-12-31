import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest, AUTH_COOKIE_NAME } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (user) {
    await logActivity({
      userId: user.userId,
      action: "USER_LOGOUT",
      entityType: "USER",
      entityId: user.userId,
      details: `${user.name} logged out`,
    });
  }

  const response = NextResponse.json({ success: true, message: "Logged out successfully" });
  response.cookies.delete(AUTH_COOKIE_NAME);
  return response;
}
