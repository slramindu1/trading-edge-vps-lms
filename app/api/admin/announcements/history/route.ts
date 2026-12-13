import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/getServerSession";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        recipients: {
          orderBy: { email: "asc" },
          select: {
            id: true,
            email: true,
            name: true,
            studentType: true,
            status: true,
            error: true,
            sentAt: true,
          },
        },
      },
    });

    return NextResponse.json({ announcements });
  } catch (error) {
    console.error("Error fetching announcement history:", error);
    return NextResponse.json(
      { error: "Failed to load announcement history" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = req.nextUrl.searchParams.get("id")?.trim();

    if (id) {
      await prisma.$transaction([
        prisma.announcementRecipient.deleteMany({
          where: { announcementId: id },
        }),
        prisma.announcement.delete({
          where: { id },
        }),
      ]);
      return NextResponse.json({ success: true, deletedId: id });
    }

    await prisma.$transaction([
      prisma.announcementRecipient.deleteMany(),
      prisma.announcement.deleteMany(),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error clearing announcement history:", error);
    return NextResponse.json(
      { error: "Failed to clear announcement history" },
      { status: 500 }
    );
  }
}
