import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/getServerSession";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const videos = await prisma.freeTrainingVideo.findMany({
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    });

    return NextResponse.json({ videos });
  } catch (error) {
    console.error("Error fetching free training videos:", error);
    return NextResponse.json(
      { error: "Failed to fetch videos" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const videoUrl =
      typeof body.videoUrl === "string" ? body.videoUrl.trim() : "";
    const thumbnailUrl =
      typeof body.thumbnailUrl === "string" ? body.thumbnailUrl.trim() : "";
    const duration =
      typeof body.duration === "string" ? body.duration.trim() : "";
    const isPublished =
      typeof body.isPublished === "boolean" ? body.isPublished : true;
    const isIntro = typeof body.isIntro === "boolean" ? body.isIntro : false;

    if (!title || !videoUrl) {
      return NextResponse.json(
        { error: "Title and Video ID/URL are required" },
        { status: 400 }
      );
    }

    const maxPos = await prisma.freeTrainingVideo.aggregate({
      _max: { position: true },
    });
    const nextPosition = (maxPos._max.position ?? -1) + 1;

    if (isIntro) {
      await prisma.freeTrainingVideo.updateMany({
        where: { isIntro: true },
        data: { isIntro: false },
      });
    }

    const video = await prisma.freeTrainingVideo.create({
      data: {
        title,
        description: description || null,
        videoUrl,
        thumbnailUrl: thumbnailUrl || null,
        duration: duration || null,
        position: nextPosition,
        isPublished,
        isIntro,
      },
    });

    return NextResponse.json({ video }, { status: 201 });
  } catch (error) {
    console.error("Error creating free training video:", error);
    return NextResponse.json(
      { error: "Failed to create video" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const id = typeof body.id === "string" ? body.id.trim() : "";

    if (!id) {
      return NextResponse.json(
        { error: "Video ID is required" },
        { status: 400 }
      );
    }

    const existing = await prisma.freeTrainingVideo.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const title =
      typeof body.title === "string" ? body.title.trim() : existing.title;
    const description =
      body.description !== undefined
        ? typeof body.description === "string"
          ? body.description.trim() || null
          : null
        : existing.description;
    const videoUrl =
      typeof body.videoUrl === "string"
        ? body.videoUrl.trim()
        : existing.videoUrl;
    const thumbnailUrl =
      body.thumbnailUrl !== undefined
        ? typeof body.thumbnailUrl === "string"
          ? body.thumbnailUrl.trim() || null
          : null
        : existing.thumbnailUrl;
    const duration =
      body.duration !== undefined
        ? typeof body.duration === "string"
          ? body.duration.trim() || null
          : null
        : existing.duration;
    const isPublished =
      typeof body.isPublished === "boolean"
        ? body.isPublished
        : existing.isPublished;
    const isIntro =
      typeof body.isIntro === "boolean" ? body.isIntro : existing.isIntro;

    if (!title || !videoUrl) {
      return NextResponse.json(
        { error: "Title and Video ID/URL are required" },
        { status: 400 }
      );
    }

    if (isIntro && !existing.isIntro) {
      await prisma.freeTrainingVideo.updateMany({
        where: { isIntro: true, NOT: { id } },
        data: { isIntro: false },
      });
    }

    const video = await prisma.freeTrainingVideo.update({
      where: { id },
      data: {
        title,
        description,
        videoUrl,
        thumbnailUrl,
        duration,
        isPublished,
        isIntro,
      },
    });

    return NextResponse.json({ video });
  } catch (error) {
    console.error("Error updating free training video:", error);
    return NextResponse.json(
      { error: "Failed to update video" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Video ID is required" },
        { status: 400 }
      );
    }

    await prisma.freeTrainingVideo.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting free training video:", error);
    return NextResponse.json(
      { error: "Failed to delete video" },
      { status: 500 }
    );
  }
}
