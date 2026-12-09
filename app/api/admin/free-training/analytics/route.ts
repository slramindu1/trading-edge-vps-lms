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

    const records = await prisma.freeTrainingAccess.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isBlocked: true,
        requiresReverify: true,
        createdAt: true,
      },
    });

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const sevenDaysAgo = new Date(startOfToday);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const uniqueEmailSet = new Set<string>();
    let todaySignups = 0;
    let last7DaysSignups = 0;

    // Build 30-day bucket map
    const dailyCounts = new Map<string, number>();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyCounts.set(key, 0);
    }

    for (const r of records) {
      uniqueEmailSet.add(r.email.toLowerCase());
      const created = new Date(r.createdAt);
      if (created >= startOfToday) todaySignups++;
      if (created >= sevenDaysAgo) last7DaysSignups++;

      const dateKey = created.toISOString().slice(0, 10);
      if (dailyCounts.has(dateKey)) {
        dailyCounts.set(dateKey, (dailyCounts.get(dateKey) || 0) + 1);
      }
    }

    const chartData = Array.from(dailyCounts.entries()).map(
      ([date, signups]) => ({
        date,
        signups,
      })
    );

    return NextResponse.json({
      stats: {
        totalRequests: records.length,
        uniqueEmails: uniqueEmailSet.size,
        last7DaysSignups,
        todaySignups,
      },
      chartData,
      leads: records,
    });
  } catch (error) {
    console.error("Error fetching free training analytics:", error);
    return NextResponse.json(
      { error: "Failed to load analytics" },
      { status: 500 }
    );
  }
}
