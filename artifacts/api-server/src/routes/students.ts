import { Router, type IRouter } from "express";
import { eq, and, ilike, sql } from "drizzle-orm";
import { db, studentsTable, roomsTable, bedsTable } from "@workspace/db";

const router: IRouter = Router();

async function formatStudent(student: typeof studentsTable.$inferSelect) {
  let roomNumber = null, bedNumber = null;
  if (student.roomId) {
    const [room] = await db.select({ roomNumber: roomsTable.roomNumber }).from(roomsTable).where(eq(roomsTable.id, student.roomId));
    roomNumber = room?.roomNumber ?? null;
  }
  if (student.bedId) {
    const [bed] = await db.select({ bedNumber: bedsTable.bedNumber }).from(bedsTable).where(eq(bedsTable.id, student.bedId));
    bedNumber = bed?.bedNumber ?? null;
  }
  return { ...student, roomNumber, bedNumber, createdAt: student.createdAt.toISOString() };
}

router.get("/students", async (req, res): Promise<void> => {
  const { hostelId, status, search, page = "1", limit = "20" } = req.query as Record<string, string>;
  const conditions = [];
  if (hostelId) conditions.push(eq(studentsTable.hostelId, parseInt(hostelId)));
  if (status) conditions.push(eq(studentsTable.status, status));
  if (search) conditions.push(ilike(studentsTable.name, `%${search}%`));
  const query = conditions.length > 0 ? and(...conditions) : undefined;
  const pageNum = parseInt(page), limitNum = parseInt(limit);
  const students = await db.select().from(studentsTable).where(query).limit(limitNum).offset((pageNum - 1) * limitNum);
  const total = await db.select({ count: sql<number>`count(*)` }).from(studentsTable).where(query);
  const totalCount = Number(total[0]?.count ?? 0);
  const enriched = await Promise.all(students.map(formatStudent));
  res.json({ data: enriched, total: totalCount, page: pageNum, totalPages: Math.ceil(totalCount / limitNum) });
});

router.post("/students", async (req, res): Promise<void> => {
  const { hostelId, name, email, mobile, collegeName, emergencyContact, emergencyName, monthlyRent, moveInDate } = req.body;
  if (!hostelId || !name || !email || !mobile) { res.status(400).json({ error: "hostelId, name, email, mobile required" }); return; }
  const [student] = await db.insert(studentsTable).values({
    hostelId: parseInt(hostelId), name, email, mobile,
    collegeName: collegeName ?? null,
    emergencyContact: emergencyContact ?? null,
    emergencyName: emergencyName ?? null,
    monthlyRent: monthlyRent ?? null,
    moveInDate: moveInDate ?? null,
    status: "enquiry",
  }).returning();
  res.status(201).json(await formatStudent(student));
});

router.get("/students/:studentId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId;
  const studentId = parseInt(raw, 10);
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }
  res.json(await formatStudent(student));
});

router.patch("/students/:studentId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId;
  const studentId = parseInt(raw, 10);
  const updates: Record<string, unknown> = {};
  for (const f of ["name", "mobile", "collegeName", "emergencyContact", "emergencyName", "status", "monthlyRent", "moveOutDate"]) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }
  const [student] = await db.update(studentsTable).set(updates).where(eq(studentsTable.id, studentId)).returning();
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }
  res.json(await formatStudent(student));
});

router.post("/students/:studentId/assign-room", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId;
  const studentId = parseInt(raw, 10);
  const { roomId, bedId } = req.body;
  if (!roomId || !bedId) { res.status(400).json({ error: "roomId and bedId required" }); return; }
  await db.update(bedsTable).set({ assignedStudentId: studentId, status: "occupied" }).where(eq(bedsTable.id, bedId));
  const [student] = await db.update(studentsTable).set({ roomId, bedId, status: "active" }).where(eq(studentsTable.id, studentId)).returning();
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }
  res.json(await formatStudent(student));
});

export default router;
