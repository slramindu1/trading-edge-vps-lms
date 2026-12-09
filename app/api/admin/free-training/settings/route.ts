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

    let setting = await prisma.systemSetting.findUnique({
      where: { id: "global" },
    });

    if (!setting) {
      setting = await prisma.systemSetting.create({
        data: {
          id: "global",
          emailSecurityEnabled: true,
          freeTrainingEnabled: true,
        },
      });
    }

    return NextResponse.json({
      freeTrainingEnabled: setting.freeTrainingEnabled,
    });
  } catch (error) {
    console.error("Error fetching free training setting:", error);
    return NextResponse.json(
      { error: "Failed to fetch setting" },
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

    const { enabled } = await req.json();
    if (typeof enabled !== "boolean") {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const setting = await prisma.systemSetting.upsert({
      where: { id: "global" },
      update: { freeTrainingEnabled: enabled },
      create: {
        id: "global",
        emailSecurityEnabled: true,
        freeTrainingEnabled: enabled,
      },
    });

    return NextResponse.json({
      success: true,
      freeTrainingEnabled: setting.freeTrainingEnabled,
    });
  } catch (error) {
    console.error("Error updating free training setting:", error);
    return NextResponse.json(
      { error: "Failed to update setting" },
      { status: 500 }
    );
  }
}
