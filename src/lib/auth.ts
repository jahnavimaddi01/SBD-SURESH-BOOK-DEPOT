
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/session";

export async function verifyLogin(
  username: string,
  password: string
): Promise<SessionUser | null> {
  const normalizedUsername = username.trim().toLowerCase();

  if (!normalizedUsername || !password) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: {
      username: normalizedUsername,
    },
    select: {
      id: true,
      name: true,
      username: true,
      passwordHash: true,
      role: true,
      isActive: true,

      canUseSbdPos: true,
      canVerifySbdPayments: true,
      canManageSbdOrders: true,
      canDispatchSbdOrders: true,
      canManageSbdInventory: true,
      canExecuteApprovedSettlements: true,
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  const passwordMatches = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!passwordMatches) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    canUseSbdPos: user.canUseSbdPos,
    canVerifySbdPayments: user.canVerifySbdPayments,
    canManageSbdOrders: user.canManageSbdOrders,
    canDispatchSbdOrders: user.canDispatchSbdOrders,
    canManageSbdInventory: user.canManageSbdInventory,
    canExecuteApprovedSettlements:
      user.canExecuteApprovedSettlements,
  };
}
