import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { requireRole } from "@/lib/rbac";
import { ingestDocumentForRAG } from "@/lib/ai/document-processor";
import prisma from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    const authErr = requireRole(session, ["ADMIN", "TEACHER"]);
    if (authErr) return authErr;

    const body = await req.json();
    const { materialId } = body;

    if (!materialId) {
      return NextResponse.json(
        { error: "materialId is required." },
        { status: 400 }
      );
    }

    const result = await ingestDocumentForRAG(materialId);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to process document for RAG." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error: any) {
    console.error("[API /api/ai/ingest] Error:", error);
    return NextResponse.json(
      { error: "Internal error processing document for RAG." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getUserFromRequest(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const materialId = searchParams.get("materialId");

    if (materialId) {
      const count = await prisma.documentChunk.count({
        where: { materialId },
      });
      return NextResponse.json({ materialId, chunkCount: count });
    }

    const totalChunks = await prisma.documentChunk.count();
    return NextResponse.json({ totalIndexedChunks: totalChunks });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
