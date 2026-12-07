
import "dotenv/config";
import { PrismaClient, UserRole } from "../src/generated/prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("\nSBD + SBL INITIAL ACCOUNT SETUP\n");

  const accounts = [
    {
      name: "Suresh",
      username: "suresh",
      role: UserRole.OWNER,
      password: process.env.SBD_OWNER_PASSWORD,
      permissions: {
        canUseSbdPos: true,
        canVerifySbdPayments: true,
        canManageSbdOrders: true,
        canDispatchSbdOrders: true,
        canManageSbdInventory: true,
        canExecuteApprovedSettlements: true,
      },
    },
    {
      name: "Srinu",
      username: "srinu",
      role: UserRole.PARTNER,
      password: process.env.SBD_PARTNER_PASSWORD,
      permissions: {},
    },
  ];

  for (const account of accounts) {
    if (!account.password || account.password.length < 12) {
      throw new Error(
        `Set a password of at least 12 characters for ${account.username}.`
      );
    }

    const passwordHash = await bcrypt.hash(account.password, 12);

    await prisma.user.upsert({
      where: { username: account.username },
      update: {
        name: account.name,
        passwordHash,
        role: account.role,
        isActive: true,
        ...account.permissions,
      },
      create: {
        name: account.name,
        username: account.username,
        passwordHash,
        role: account.role,
        ...account.permissions,
      },
    });

    console.log(`Account created/updated: ${account.username}`);
  }

  console.log("\nAccount setup completed successfully.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
