import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, bedsTable, studentsTable } from "@workspace/db";

const router: IRouter = Router();

async function formatBed(bed: typeof bedsTable.$inferSelect) {
  let assignedStudentName = null;
  if (bed.assignedStudentId) {
    const [student] = await db.select({ name: studentsTable.name }).from(studentsTable).where(eq(studentsTable.id, bed.assignedStudentId));
    assignedStudentName = student?.name ?? null;
  }
  return { ...bed, assignedStudentName };
}

router.get("/rooms/:roomId/beds", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const roomId = parseInt(raw, 10);
  const beds = await db.select().from(bedsTable).where(eq(bedsTable.roomId, roomId));
  const enriched = await Promise.all(beds.map(formatBed));
  res.json(enriched);
});

router.post("/rooms/:roomId/beds", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const roomId = parseInt(raw, 10);
  const { bedNumber } = req.body;
  if (!bedNumber) { res.status(400).json({ error: "bedNumber required" }); return; }
  const [bed] = await db.insert(bedsTable).values({ roomId, bedNumber, status: "available" }).returning();
  res.status(201).json(await formatBed(bed));
});

router.patch("/beds/:bedId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.bedId) ? req.params.bedId[0] : req.params.bedId;
  const bedId = parseInt(raw, 10);
  const updates: Record<string, unknown> = {};
  for (const f of ["bedNumber", "status"]) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }
  const [bed] = await db.update(bedsTable).set(updates).where(eq(bedsTable.id, bedId)).returning();
  if (!bed) { res.status(404).json({ error: "Bed not found" }); return; }
  res.json(await formatBed(bed));
});

router.post("/beds/:bedId/assign", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.bedId) ? req.params.bedId[0] : req.params.bedId;
  const bedId = parseInt(raw, 10);
  const { studentId } = req.body;
  if (!studentId) { res.status(400).json({ error: "studentId required" }); return; }
  const [bed] = await db.update(bedsTable).set({ assignedStudentId: studentId, status: "occupied" }).where(eq(bedsTable.id, bedId)).returning();
  if (!bed) { res.status(404).json({ error: "Bed not found" }); return; }
  // Update student's bedId
  await db.update(studentsTable).set({ bedId, roomId: bed.roomId }).where(eq(studentsTable.id, studentId));
  res.json(await formatBed(bed));
});

router.post("/beds/:bedId/vacate", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.bedId) ? req.params.bedId[0] : req.params.bedId;
  const bedId = parseInt(raw, 10);
  const [bed] = await db.select().from(bedsTable).where(eq(bedsTable.id, bedId));
  if (!bed) { res.status(404).json({ error: "Bed not found" }); return; }
  if (bed.assignedStudentId) {
    await db.update(studentsTable).set({ bedId: null, roomId: null, status: "checked_out" }).where(eq(studentsTable.id, bed.assignedStudentId));
  }
  const [updated] = await db.update(bedsTable).set({ assignedStudentId: null, status: "available" }).where(eq(bedsTable.id, bedId)).returning();
  res.json(await formatBed(updated));
});

export default router;
