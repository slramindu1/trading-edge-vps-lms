import { prisma } from "@/lib/prisma";

export interface ExpiryUserFields {
  user_type_id?: number;
  is_paid?: boolean;
  student_type?: string;
  expiry_disabled?: boolean;
  expiry_date: Date | null;
  payment_date: Date | null;
  joined_date: Date;
}

/**
 * Computes the effective 1-year expiration timestamp for a student account.
 * Priority: explicit expiry_date > payment_date + 1yr > joined_date + 1yr.
 */
export function getEffectiveExpiryDate(user: {
  expiry_date: Date | null;
  payment_date: Date | null;
  joined_date: Date;
}): Date {
  if (user.expiry_date) {
    return new Date(user.expiry_date);
  }
  const base = user.payment_date
    ? new Date(user.payment_date)
    : new Date(user.joined_date);
  base.setFullYear(base.getFullYear() + 1);
  return base;
}

/**
 * Returns true when a paid student account has passed its effective expiry date
 * and does not have `expiry_disabled` enabled.
 */
export function isUserAccountExpired(
  user: ExpiryUserFields,
  now: Date = new Date()
): boolean {
  if (user.expiry_disabled) return false;
  if (user.user_type_id !== undefined && user.user_type_id !== 2) return false;
  const isPaid = Boolean(user.is_paid) || user.student_type === "PAID";
  if (!isPaid) return false;

  const expiryDate = getEffectiveExpiryDate(user);
  return now.getTime() > expiryDate.getTime();
}

/**
 * Marks all active paid students whose effective expiry date has passed as inactive (status_id = 2).
 */
export async function deactivateExpiredUsers(
  now: Date = new Date()
): Promise<number> {
  const candidates = await prisma.user.findMany({
    where: {
      status_id: 1,
      is_paid: true,
      expiry_disabled: false,
      user_type_id: 2,
    },
    select: {
      id: true,
      expiry_date: true,
      payment_date: true,
      joined_date: true,
      expiry_disabled: true,
      is_paid: true,
      user_type_id: true,
    },
  });

  const expiredIds = candidates
    .filter((u) => isUserAccountExpired(u, now))
    .map((u) => u.id);

  if (expiredIds.length === 0) return 0;

  await prisma.user.updateMany({
    where: { id: { in: expiredIds } },
    data: { status_id: 2 },
  });

  return expiredIds.length;
}
