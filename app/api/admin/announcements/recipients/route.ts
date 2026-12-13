import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/getServerSession";

export const dynamic = "force-dynamic";

export interface AnnouncementRecipientOption {
  id: string;
  name: string;
  email: string;
  studentType: "PAID" | "FREE";
}

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session || session.user.user_type_id !== 1) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [users, freeTrainingLeads] = await Promise.all([
      prisma.user.findMany({
        where: {
          user_type_id: 2,
        },
        select: {
          id: true,
          email: true,
          fname: true,
          lname: true,
          student_type: true,
          is_paid: true,
          enrollments: {
            select: { id: true },
            take: 1,
          },
        },
      }),
      prisma.freeTrainingAccess.findMany({
        where: {
          isBlocked: false,
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      }),
    ]);

    const recipientMap = new Map<string, AnnouncementRecipientOption>();

    // 1. Add all Users (prioritizing PAID status)
    for (const u of users) {
      const normalizedEmail = u.email?.trim().toLowerCase();
      if (!normalizedEmail || !normalizedEmail.includes("@")) continue;

      const isPaid =
        u.student_type === "PAID" ||
        u.is_paid === true ||
        u.enrollments.length > 0;

      const fullName = [u.fname, u.lname]
        .filter((part) => part && part.trim() !== "")
        .join(" ")
        .trim();

      const existing = recipientMap.get(normalizedEmail);
      if (existing) {
        if (isPaid) existing.studentType = "PAID";
        if (!existing.name && fullName) existing.name = fullName;
      } else {
        recipientMap.set(normalizedEmail, {
          id: u.id,
          name: fullName,
          email: normalizedEmail,
          studentType: isPaid ? "PAID" : "FREE",
        });
      }
    }

    // 2. Merge Free Training leads (never downgrade an existing PAID user)
    for (const lead of freeTrainingLeads) {
      const normalizedEmail = lead.email?.trim().toLowerCase();
      if (!normalizedEmail || !normalizedEmail.includes("@")) continue;

      const leadName = [lead.firstName, lead.lastName]
        .filter((part) => part && part.trim() !== "")
        .join(" ")
        .trim();

      const existing = recipientMap.get(normalizedEmail);
      if (existing) {
        if (!existing.name && leadName) existing.name = leadName;
      } else {
        recipientMap.set(normalizedEmail, {
          id: `ft_${lead.id}`,
          name: leadName,
          email: normalizedEmail,
          studentType: "FREE",
        });
      }
    }

    const recipients = Array.from(recipientMap.values()).sort((a, b) => {
      if (a.studentType !== b.studentType) {
        return a.studentType === "PAID" ? -1 : 1;
      }
      return (a.name || a.email).localeCompare(b.name || b.email);
    });

    const paidCount = recipients.filter((r) => r.studentType === "PAID").length;
    const freeCount = recipients.filter((r) => r.studentType === "FREE").length;

    return NextResponse.json({
      recipients,
      counts: {
        total: recipients.length,
        paid: paidCount,
        free: freeCount,
      },
    });
  } catch (error) {
    console.error("Error fetching announcement recipients:", error);
    return NextResponse.json(
      { error: "Failed to load recipients" },
      { status: 500 }
    );
  }
}
