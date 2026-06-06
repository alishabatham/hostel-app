import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, complaintsTable, studentsTable, usersTable } from "@workspace/db";

const router: IRouter = Router();

async function formatComplaint(complaint: typeof complaintsTable.$inferSelect) {
  let studentName = null;
  const [student] = await db.select({ name: studentsTable.name }).from(studentsTable).where(eq(studentsTable.id, complaint.studentId));
  if (student) { studentName = student.name; }
  else {
    const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, complaint.studentId));
    studentName = user?.name ?? null;
  }
  return {
    ...complaint,
    studentName,
    resolvedAt: complaint.resolvedAt?.toISOString() ?? null,
    createdAt: complaint.createdAt.toISOString(),
    updatedAt: complaint.updatedAt.toISOString(),
  };
}

router.get("/complaints", async (req, res): Promise<void> => {
  const { hostelId, status, category, page = "1", limit = "20" } = req.query as Record<string, string>;
  const conditions = [];
  if (hostelId) conditions.push(eq(complaintsTable.hostelId, parseInt(hostelId)));
  if (status) conditions.push(eq(complaintsTable.status, status));
  if (category) conditions.push(eq(complaintsTable.category, category));
  const query = conditions.length > 0 ? and(...conditions) : undefined;
  const pageNum = parseInt(page), limitNum = parseInt(limit);
  const complaints = await db.select().from(complaintsTable).where(query).limit(limitNum).offset((pageNum - 1) * limitNum).orderBy(complaintsTable.createdAt);
  const total = await db.select({ count: sql<number>`count(*)` }).from(complaintsTable).where(query);
  const totalCount = Number(total[0]?.count ?? 0);
  const enriched = await Promise.all(complaints.map(formatComplaint));
  res.json({ data: enriched, total: totalCount, page: pageNum, totalPages: Math.ceil(totalCount / limitNum) });
});

router.post("/complaints", async (req, res): Promise<void> => {
  const { hostelId, category, description } = req.body;
  if (!hostelId || !category || !description) { res.status(400).json({ error: "hostelId, category, description required" }); return; }
  const authHeader = req.headers.authorization;
  let studentId = 1;
  if (authHeader) {
    try {
      const token = authHeader.replace("Bearer ", "");
      const decoded = Buffer.from(token, "base64").toString("utf-8");
      studentId = parseInt(decoded.split(":")[0], 10);
    } catch { /* use default */ }
  }
  const [complaint] = await db.insert(complaintsTable).values({
    studentId, hostelId: parseInt(hostelId), category, description, status: "open",
  }).returning();
  res.status(201).json(await formatComplaint(complaint));
});

router.get("/complaints/:complaintId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.complaintId) ? req.params.complaintId[0] : req.params.complaintId;
  const complaintId = parseInt(raw, 10);
  const [complaint] = await db.select().from(complaintsTable).where(eq(complaintsTable.id, complaintId));
  if (!complaint) { res.status(404).json({ error: "Complaint not found" }); return; }
  res.json(await formatComplaint(complaint));
});

router.patch("/complaints/:complaintId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.complaintId) ? req.params.complaintId[0] : req.params.complaintId;
  const complaintId = parseInt(raw, 10);
  const updates: Record<string, unknown> = {};
  for (const f of ["status", "assignedTo"]) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }
  const [complaint] = await db.update(complaintsTable).set(updates).where(eq(complaintsTable.id, complaintId)).returning();
  if (!complaint) { res.status(404).json({ error: "Complaint not found" }); return; }
  res.json(await formatComplaint(complaint));
});

router.post("/complaints/:complaintId/assign", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.complaintId) ? req.params.complaintId[0] : req.params.complaintId;
  const complaintId = parseInt(raw, 10);
  const { assignedTo } = req.body;
  if (!assignedTo) { res.status(400).json({ error: "assignedTo required" }); return; }
  const [complaint] = await db.update(complaintsTable).set({ assignedTo, status: "in_progress" }).where(eq(complaintsTable.id, complaintId)).returning();
  if (!complaint) { res.status(404).json({ error: "Complaint not found" }); return; }
  res.json(await formatComplaint(complaint));
});

router.post("/complaints/:complaintId/resolve", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.complaintId) ? req.params.complaintId[0] : req.params.complaintId;
  const complaintId = parseInt(raw, 10);
  const [complaint] = await db.update(complaintsTable).set({ status: "resolved", resolvedAt: new Date() }).where(eq(complaintsTable.id, complaintId)).returning();
  if (!complaint) { res.status(404).json({ error: "Complaint not found" }); return; }
  res.json(await formatComplaint(complaint));
});

export default router;
