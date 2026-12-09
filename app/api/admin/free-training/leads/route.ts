import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/getServerSession";

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, action } = await req.json();
    if (!id || typeof id !== "string") {
      return NextResponse.json(
        { error: "Lead ID is required" },
        { status: 400 }
      );
    }

    const target = await prisma.freeTrainingAccess.findUnique({
      where: { id },
    });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (action === "block") {
      await prisma.freeTrainingAccess.updateMany({
        where: { email: target.email },
        data: { isBlocked: true },
      });
    } else if (action === "unblock") {
      await prisma.freeTrainingAccess.updateMany({
        where: { email: target.email },
        data: { isBlocked: false },
      });
    } else if (action === "reverify") {
      await prisma.freeTrainingAccess.updateMany({
        where: { email: target.email },
        data: { requiresReverify: true },
      });
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating free training lead:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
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
        { error: "Lead ID is required" },
        { status: 400 }
      );
    }

    const target = await prisma.freeTrainingAccess.findUnique({
      where: { id },
    });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    await prisma.freeTrainingAccess.deleteMany({
      where: { email: target.email },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting free training lead:", error);
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 }
    );
  }
}
