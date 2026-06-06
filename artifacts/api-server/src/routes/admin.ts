import { Router, type IRouter } from "express";
import { eq, and, ilike, sql } from "drizzle-orm";
import { db, hostelsTable, usersTable, studentsTable, paymentsTable } from "@workspace/db";

const router: IRouter = Router();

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

router.get("/admin/stats", async (_req, res): Promise<void> => {
  const [totalHostels] = await db.select({ count: sql<number>`count(*)` }).from(hostelsTable);
  const [pending] = await db.select({ count: sql<number>`count(*)` }).from(hostelsTable).where(eq(hostelsTable.status, "pending"));
  const [approved] = await db.select({ count: sql<number>`count(*)` }).from(hostelsTable).where(eq(hostelsTable.status, "approved"));
  const [totalStudents] = await db.select({ count: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.role, "student"));
  const [totalOwners] = await db.select({ count: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.role, "owner"));
  const [blocked] = await db.select({ count: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.isBlocked, true));
  const payments = await db.select().from(paymentsTable);
  const totalRevenue = payments.filter(p => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const [newUsers] = await db.select({ count: sql<number>`count(*)` }).from(usersTable)
    .where(sql`${usersTable.createdAt} >= ${startOfMonth}`);
  const cities = await db.selectDistinct({ city: hostelsTable.city }).from(hostelsTable);
  res.json({
    totalHostels: Number(totalHostels?.count ?? 0),
    pendingApprovals: Number(pending?.count ?? 0),
    approvedHostels: Number(approved?.count ?? 0),
    totalStudents: Number(totalStudents?.count ?? 0),
    totalOwners: Number(totalOwners?.count ?? 0),
    blockedUsers: Number(blocked?.count ?? 0),
    totalRevenue,
    newUsersThisMonth: Number(newUsers?.count ?? 0),
    cities: cities.map(c => c.city),
  });
});

router.get("/admin/hostels", async (req, res): Promise<void> => {
  const { status, page = "1", limit = "20" } = req.query as Record<string, string>;
  const condition = status ? eq(hostelsTable.status, status) : undefined;
  const pageNum = parseInt(page), limitNum = parseInt(limit);
  const hostels = await db.select().from(hostelsTable).where(condition).limit(limitNum).offset((pageNum - 1) * limitNum);
  const total = await db.select({ count: sql<number>`count(*)` }).from(hostelsTable).where(condition);
  const totalCount = Number(total[0]?.count ?? 0);
  const enriched = hostels.map(h => ({ ...h, ownerName: null, totalBeds: 0, availableBeds: 0, occupiedBeds: 0, createdAt: h.createdAt.toISOString() }));
  res.json({ data: enriched, total: totalCount, page: pageNum, totalPages: Math.ceil(totalCount / limitNum) });
});

router.post("/admin/hostels/:hostelId/approve", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.hostelId) ? req.params.hostelId[0] : req.params.hostelId;
  const hostelId = parseInt(raw, 10);
  const [hostel] = await db.update(hostelsTable).set({ status: "approved", isVerified: true }).where(eq(hostelsTable.id, hostelId)).returning();
  if (!hostel) { res.status(404).json({ error: "Hostel not found" }); return; }
  res.json({ ...hostel, ownerName: null, totalBeds: 0, availableBeds: 0, occupiedBeds: 0, createdAt: hostel.createdAt.toISOString() });
});

router.post("/admin/hostels/:hostelId/reject", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.hostelId) ? req.params.hostelId[0] : req.params.hostelId;
  const hostelId = parseInt(raw, 10);
  const [hostel] = await db.update(hostelsTable).set({ status: "rejected" }).where(eq(hostelsTable.id, hostelId)).returning();
  if (!hostel) { res.status(404).json({ error: "Hostel not found" }); return; }
  res.json({ ...hostel, ownerName: null, totalBeds: 0, availableBeds: 0, occupiedBeds: 0, createdAt: hostel.createdAt.toISOString() });
});

router.get("/admin/users", async (req, res): Promise<void> => {
  const { role, search, isBlocked, page = "1", limit = "20" } = req.query as Record<string, string>;
  const conditions = [];
  if (role) conditions.push(eq(usersTable.role, role));
  if (search) conditions.push(ilike(usersTable.name, `%${search}%`));
  if (isBlocked === "true") conditions.push(eq(usersTable.isBlocked, true));
  if (isBlocked === "false") conditions.push(eq(usersTable.isBlocked, false));
  const query = conditions.length > 0 ? and(...conditions) : undefined;
  const pageNum = parseInt(page), limitNum = parseInt(limit);
  const users = await db.select().from(usersTable).where(query).limit(limitNum).offset((pageNum - 1) * limitNum);
  const total = await db.select({ count: sql<number>`count(*)` }).from(usersTable).where(query);
  const totalCount = Number(total[0]?.count ?? 0);
  res.json({ data: users.map(formatUser), total: totalCount, page: pageNum, totalPages: Math.ceil(totalCount / limitNum) });
});

router.post("/admin/users/:userId/block", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  const [user] = await db.update(usersTable).set({ isBlocked: true }).where(eq(usersTable.id, userId)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(formatUser(user));
});

router.post("/admin/users/:userId/unblock", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  const [user] = await db.update(usersTable).set({ isBlocked: false }).where(eq(usersTable.id, userId)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(formatUser(user));
});

export default router;
