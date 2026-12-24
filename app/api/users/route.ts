// app/api/users/route.ts
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { isUserAccountExpired } from "@/lib/account-expiry"

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const searchQuery   = params.get("searchQuery")   || "";
  const statusFilter  = params.get("statusFilter")  || "all";
  const studentType   = params.get("studentType")   || "all";   // FREE | PAID | all
  const isPaidFilter  = params.get("isPaid")        || "all";   // true | false | all
  const page          = Math.max(1, parseInt(params.get("page")  || "1"));
  const limit         = Math.min(100, parseInt(params.get("limit") || "20"));

  const statusFilterToId = (status: string) => {
    switch (status) {
      case "active":   return 1;
      case "inactive": return 2;
      case "pending":  return 3;
      default:         return undefined;
    }
  };

  const isComputedFilter = statusFilter === "expired" || statusFilter === "active";

  const where: any = {
    AND: [
      searchQuery ? {
        OR: [
          { fname:  { contains: searchQuery, mode: "insensitive" } },
          { lname:  { contains: searchQuery, mode: "insensitive" } },
          { email:  { contains: searchQuery, mode: "insensitive" } },
        ],
      } : {},
      !isComputedFilter && statusFilter !== "all" ? { status_id: statusFilterToId(statusFilter) } : {},
      statusFilter === "active" ? { status_id: 1 } : {},
      studentType  !== "all" ? { student_type: studentType  } : {},
      isPaidFilter !== "all" ? { is_paid: isPaidFilter === "true" } : {},
    ],
  };

  const userSelect = {
    id:               true,
    fname:            true,
    lname:            true,
    email:            true,
    status_id:        true,
    user_type_id:     true,
    student_type:     true,
    is_paid:          true,
    joined_date:      true,
    expiry_disabled:  true,
    expiry_date:      true,
    payment_date:     true,
    sessions: {
      orderBy: { lastSeenAt: "desc" as const },
      take:    1,
      select:  { lastSeenAt: true },
    },
  };

  let total: number;
  let users: any[];

  if (isComputedFilter) {
    const allMatching = await prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: { joined_date: "desc" },
    });
    const filtered = allMatching.filter((u) =>
      statusFilter === "expired" ? isUserAccountExpired(u) : !isUserAccountExpired(u)
    );
    total = filtered.length;
    users = filtered.slice((page - 1) * limit, page * limit);
  } else {
    [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: { joined_date: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
  }

  const usersWithLastLogin = users.map((u) => ({
    ...u,
    lastLogin: u.sessions[0]?.lastSeenAt ?? null,
    sessions: undefined,
  }));

  return NextResponse.json({
    users: usersWithLastLogin,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    limit,
  });
}

