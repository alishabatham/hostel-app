import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// Simple JWT-like token (base64 encoded user id + role)
function generateToken(userId: number, role: string): string {
  return Buffer.from(`${userId}:${role}:${Date.now()}`).toString("base64");
}

function formatUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    isBlocked: user.isBlocked,
    isVerified: user.isVerified,
    collegeName: user.collegeName ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

router.post("/auth/register/student", async (req, res): Promise<void> => {
  const { name, email, mobile, collegeName, password } = req.body;
  if (!name || !email || !mobile || !password) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing.length > 0) {
    res.status(400).json({ error: "Email already registered" });
    return;
  }
  const [user] = await db.insert(usersTable).values({
    name, email, mobile, collegeName: collegeName ?? null,
    password, // In production: hash with bcrypt
    role: "student",
    isVerified: true,
  }).returning();
  const token = generateToken(user.id, user.role);
  res.status(201).json({ token, user: formatUser(user) });
});

router.post("/auth/register/owner", async (req, res): Promise<void> => {
  const { name, email, mobile, password, hostelName } = req.body;
  if (!name || !email || !mobile || !password) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing.length > 0) {
    res.status(400).json({ error: "Email already registered" });
    return;
  }
  const [user] = await db.insert(usersTable).values({
    name, email, mobile, password,
    role: "owner",
    isVerified: true,
    collegeName: hostelName ?? null,
  }).returning();
  const token = generateToken(user.id, user.role);
  res.status(201).json({ token, user: formatUser(user) });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  // In production: compare hashed password
  if (user.password !== password) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  if (user.isBlocked) {
    res.status(403).json({ error: "Account is blocked" });
    return;
  }
  const token = generateToken(user.id, user.role);
  res.json({ token, user: formatUser(user) });
});

router.post("/auth/logout", async (_req, res): Promise<void> => {
  res.json({ message: "Logged out successfully" });
});

router.post("/auth/verify-otp", async (req, res): Promise<void> => {
  // Simplified: always succeeds in demo
  res.json({ message: "OTP verified successfully" });
});

router.post("/auth/forgot-password", async (req, res): Promise<void> => {
  res.json({ message: "OTP sent to registered email" });
});

router.post("/auth/reset-password", async (req, res): Promise<void> => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Missing fields" });
    return;
  }
  await db.update(usersTable).set({ password }).where(eq(usersTable.email, email));
  res.json({ message: "Password reset successfully" });
});

router.get("/users/me", async (req, res): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    // Return demo student for unauthenticated requests
    const [user] = await db.select().from(usersTable).where(eq(usersTable.role, "student"));
    if (user) { res.json(formatUser(user)); return; }
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const token = authHeader.replace("Bearer ", "");
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const userId = parseInt(decoded.split(":")[0], 10);
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
    if (!user) { res.status(404).json({ error: "User not found" }); return; }
    res.json(formatUser(user));
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});

router.patch("/users/me", async (req, res): Promise<void> => {
  const authHeader = req.headers.authorization;
  let userId = 1;
  if (authHeader) {
    try {
      const token = authHeader.replace("Bearer ", "");
      const decoded = Buffer.from(token, "base64").toString("utf-8");
      userId = parseInt(decoded.split(":")[0], 10);
    } catch { /* use default */ }
  }
  const { name, mobile, collegeName } = req.body;
  const updates: Record<string, string> = {};
  if (name) updates.name = name;
  if (mobile) updates.mobile = mobile;
  if (collegeName) updates.collegeName = collegeName;
  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, userId)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(formatUser(user));
});

export default router;
