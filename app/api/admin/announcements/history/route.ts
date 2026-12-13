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
