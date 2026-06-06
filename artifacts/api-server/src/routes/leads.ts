import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, leadsTable, usersTable, hostelsTable, studentsTable } from "@workspace/db";

const router: IRouter = Router();

async function formatLead(lead: typeof leadsTable.$inferSelect) {
  // Try to get student name from users or students table
  let studentName = null, studentMobile = null, hostelName = null;
  const [user] = await db.select({ name: usersTable.name, mobile: usersTable.mobile }).from(usersTable).where(eq(usersTable.id, lead.studentId));
  if (user) { studentName = user.name; studentMobile = user.mobile; }
  else {
    const [student] = await db.select({ name: studentsTable.name, mobile: studentsTable.mobile }).from(studentsTable).where(eq(studentsTable.id, lead.studentId));
    if (student) { studentName = student.name; studentMobile = student.mobile; }
  }
  const [hostel] = await db.select({ name: hostelsTable.name }).from(hostelsTable).where(eq(hostelsTable.id, lead.hostelId));
  hostelName = hostel?.name ?? null;
  return { ...lead, studentName, studentMobile, hostelName, createdAt: lead.createdAt.toISOString(), updatedAt: lead.updatedAt.toISOString() };
}

router.get("/leads", async (req, res): Promise<void> => {
  const { hostelId, status, page = "1", limit = "20" } = req.query as Record<string, string>;
  const conditions = [];
  if (hostelId) conditions.push(eq(leadsTable.hostelId, parseInt(hostelId)));
  if (status) conditions.push(eq(leadsTable.status, status));
  const query = conditions.length > 0 ? and(...conditions) : undefined;
  const pageNum = parseInt(page), limitNum = parseInt(limit);
  const leads = await db.select().from(leadsTable).where(query).limit(limitNum).offset((pageNum - 1) * limitNum).orderBy(leadsTable.createdAt);
  const total = await db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(query);
  const totalCount = Number(total[0]?.count ?? 0);
  const enriched = await Promise.all(leads.map(formatLead));
  res.json({ data: enriched, total: totalCount, page: pageNum, totalPages: Math.ceil(totalCount / limitNum) });
});

router.post("/leads", async (req, res): Promise<void> => {
  const { hostelId, type, source, preferredDate, preferredTimeSlot, roomType, notes } = req.body;
  if (!hostelId) { res.status(400).json({ error: "hostelId required" }); return; }
  const authHeader = req.headers.authorization;
  let studentId = 1;
  if (authHeader) {
    try {
      const token = authHeader.replace("Bearer ", "");
      const decoded = Buffer.from(token, "base64").toString("utf-8");
      studentId = parseInt(decoded.split(":")[0], 10);
    } catch { /* use default */ }
  }
  const [lead] = await db.insert(leadsTable).values({
    studentId, hostelId: parseInt(hostelId),
    type: type ?? "visit",
    source: source ?? "search",
    status: "new",
    preferredDate: preferredDate ?? null,
    preferredTimeSlot: preferredTimeSlot ?? null,
    roomType: roomType ?? null,
    notes: notes ?? null,
  }).returning();
  res.status(201).json(await formatLead(lead));
});

router.get("/leads/:leadId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.leadId) ? req.params.leadId[0] : req.params.leadId;
  const leadId = parseInt(raw, 10);
  const [lead] = await db.select().from(leadsTable).where(eq(leadsTable.id, leadId));
  if (!lead) { res.status(404).json({ error: "Lead not found" }); return; }
  res.json(await formatLead(lead));
});

router.patch("/leads/:leadId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.leadId) ? req.params.leadId[0] : req.params.leadId;
  const leadId = parseInt(raw, 10);
  const updates: Record<string, unknown> = {};
  for (const f of ["status", "notes", "preferredDate", "preferredTimeSlot"]) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }
  const [lead] = await db.update(leadsTable).set(updates).where(eq(leadsTable.id, leadId)).returning();
  if (!lead) { res.status(404).json({ error: "Lead not found" }); return; }
  res.json(await formatLead(lead));
});

export default router;
