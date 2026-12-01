
import bcrypt from "bcrypt";
import db from "../config/db.js";

async function createPlatformAdmin() {
  try {
    const fullName = process.env.PLATFORM_ADMIN_NAME?.trim();
    const email = process.env.PLATFORM_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.PLATFORM_ADMIN_PASSWORD;

    if (!fullName || !email || !password) {
      throw new Error(
        "Set PLATFORM_ADMIN_NAME, PLATFORM_ADMIN_EMAIL and PLATFORM_ADMIN_PASSWORD first."
      );
    }

    if (password.length < 12) {
      throw new Error("Password must contain at least 12 characters.");
    }

    const [existing] = await db.execute(
      "SELECT id FROM platform_admins WHERE email = ? LIMIT 1",
      [email]
    );

    if (existing.length > 0) {
      throw new Error("An administrator with this email already exists.");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await db.execute(
      `INSERT INTO platform_admins
        (full_name, email, password, role, is_active)
       VALUES (?, ?, ?, 'super_admin', 1)`,
      [fullName, email, hashedPassword]
    );

    console.log("Platform super administrator created successfully.");
  } catch (error) {
    console.error("Administrator creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

createPlatformAdmin();
