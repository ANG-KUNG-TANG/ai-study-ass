import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { connectDb, disconnectDB } from "@/server/config/database";
import { User } from "@/server/models/User";
import { validatePasswordStrength } from "@/server/entities/user.entity";
import { registerSchema } from "@/server/validators/auth.validators";
import { BCRYPT_ROUNDS } from "@/server/utils/constants";

// A one-time local CLI. Never promote or reactivate a pre-existing account.
async function seedAdmin() {
  const { name, email, password } = registerSchema.parse({
    name: process.env.ADMIN_NAME ?? "Study Administrator",
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  validatePasswordStrength(password);
  if (Buffer.byteLength(password) > 72)
    throw new Error("Password exceeds bcrypt limit");
  await connectDb();
  const existing = await User.findOne({ email });
  if (existing) {
    if (
      existing.role === "admin" &&
      existing.isActive &&
      existing.emailVerified
    ) {
      console.log("Admin already exists. No changes made.");
      return;
    }
    throw new Error("Account already exists");
  }
  await User.create({
    _id: randomUUID(),
    name,
    email,
    passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
    role: "admin",
    isActive: true,
    emailVerified: true,
    passwordConfigured: true,
  });
  console.log("Admin account created.");
}
seedAdmin()
  .catch(() => {
    console.error(
      "Could not create admin. Check database access, unused ADMIN_EMAIL and password requirements.",
    );
    process.exitCode = 1;
  })
  .finally(disconnectDB);
