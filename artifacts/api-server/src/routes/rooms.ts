import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, roomsTable, bedsTable, studentsTable } from "@workspace/db";

const router: IRouter = Router();

async function formatRoom(room: typeof roomsTable.$inferSelect) {
  const beds = await db.select().from(bedsTable).where(eq(bedsTable.roomId, room.id));
  const bedsWithStudents = await Promise.all(beds.map(async bed => {
    let assignedStudentName = null;
    if (bed.assignedStudentId) {
      const [student] = await db.select({ name: studentsTable.name }).from(studentsTable).where(eq(studentsTable.id, bed.assignedStudentId));
      assignedStudentName = student?.name ?? null;
    }
    return { ...bed, assignedStudentName };
  }));
  return {
    ...room,
    availableBeds: bedsWithStudents.filter(b => b.status === "available").length,
    occupiedBeds: bedsWithStudents.filter(b => b.status === "occupied").length,
    beds: bedsWithStudents,
  };
}

router.get("/hostels/:hostelId/rooms", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.hostelId) ? req.params.hostelId[0] : req.params.hostelId;
  const hostelId = parseInt(raw, 10);
  const rooms = await db.select().from(roomsTable).where(eq(roomsTable.hostelId, hostelId));
  const enriched = await Promise.all(rooms.map(formatRoom));
  res.json(enriched);
});

router.post("/hostels/:hostelId/rooms", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.hostelId) ? req.params.hostelId[0] : req.params.hostelId;
  const hostelId = parseInt(raw, 10);
  const { roomNumber, floor, type, capacity } = req.body;
  if (!roomNumber) { res.status(400).json({ error: "roomNumber required" }); return; }
  const [room] = await db.insert(roomsTable).values({
    hostelId, roomNumber,
    floor: floor ?? 0,
    type: type ?? "double",
    capacity: capacity ?? 2,
  }).returning();
  const enriched = await formatRoom(room);
  res.status(201).json(enriched);
});

router.get("/rooms/:roomId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const roomId = parseInt(raw, 10);
  const [room] = await db.select().from(roomsTable).where(eq(roomsTable.id, roomId));
  if (!room) { res.status(404).json({ error: "Room not found" }); return; }
  res.json(await formatRoom(room));
});

router.patch("/rooms/:roomId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const roomId = parseInt(raw, 10);
  const updates: Record<string, unknown> = {};
  for (const f of ["roomNumber", "floor", "type", "capacity", "isActive"]) {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  }
  const [room] = await db.update(roomsTable).set(updates).where(eq(roomsTable.id, roomId)).returning();
  if (!room) { res.status(404).json({ error: "Room not found" }); return; }
  res.json(await formatRoom(room));
});

router.delete("/rooms/:roomId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.roomId) ? req.params.roomId[0] : req.params.roomId;
  const roomId = parseInt(raw, 10);
  await db.delete(roomsTable).where(eq(roomsTable.id, roomId));
  res.json({ message: "Room deleted" });
});

export default router;
