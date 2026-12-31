import prisma from "@/lib/prisma";

export interface CreateNotificationParams {
  userId: string;
  title: string;
  message: string;
  type?: "MATERIAL" | "ASSIGNMENT" | "GRADE" | "ANNOUNCEMENT" | "SYSTEM";
  link?: string;
}

export async function createNotification(params: CreateNotificationParams) {
  try {
    return await prisma.notification.create({
      data: {
        userId: params.userId,
        title: params.title,
        message: params.message,
        type: params.type || "SYSTEM",
        link: params.link,
      },
    });
  } catch (error) {
    console.error("Failed to create notification:", error);
    return null;
  }
}

export async function notifyUsers(userIds: string[], title: string, message: string, type: "MATERIAL" | "ASSIGNMENT" | "GRADE" | "ANNOUNCEMENT" | "SYSTEM" = "SYSTEM", link?: string) {
  if (userIds.length === 0) return;
  try {
    return await prisma.notification.createMany({
      data: userIds.map((userId) => ({
        userId,
        title,
        message,
        type,
        link,
      })),
    });
  } catch (error) {
    console.error("Failed to notify users:", error);
  }
}
