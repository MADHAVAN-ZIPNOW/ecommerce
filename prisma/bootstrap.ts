/* First-run setup. Adds only what the store cannot work without: the default settings and the first admin account. No products, no orders, no fake customers:
   everything else is real data the admin adds. Safe to run on every start. The admin is created only when there are no users, from ADMIN_EMAIL and ADMIN_PASSWORD. */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULTS } from "../lib/settings";

const db = new PrismaClient();

async function main() {
  for (const [key, value] of Object.entries(DEFAULTS)) {
    const v = key === "store.name" && process.env.STORE_NAME ? process.env.STORE_NAME : value;
    await db.setting.upsert({ where: { key }, update: {}, create: { key, value: v } });
  }
  if ((await db.user.count()) === 0) {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password || password.length < 10) console.warn("No users yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters) to create the admin account.");
    else {
      await db.user.create({ data: { email, name: process.env.ADMIN_NAME?.trim() || "Store Admin", role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) } });
      console.log(`Created the admin account: ${email}`);
    }
  }
  console.log("Bootstrap done.");
}
main().then(() => db.$disconnect()).catch(async (e) => { console.error(e); await db.$disconnect(); process.exit(1); });
