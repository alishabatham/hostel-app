import { Router, type IRouter } from "express";
import { eq, and, gte, lte, ilike, or, sql, inArray } from "drizzle-orm";
import { db, hostelsTable, roomsTable, bedsTable, usersTable } from "@workspace/db";

const router: IRouter = Router();

async function getHostelWithStats(hostelId: number) {
  const [hostel] = await db.select().from(hostelsTable).where(eq(hostelsTable.id, hostelId));
  if (!hostel) return null;
  
  const rooms = await db.select().from(roomsTable).where(eq(roomsTable.hostelId, hostelId));
  const roomIds = rooms.map(r => r.id);
  
  let totalBeds = 0, occupiedBeds = 0, availableBeds = 0;
  
  if (roomIds.length > 0) {
    const beds = await db.select().from(bedsTable).where(inArray(bedsTable.roomId, roomIds));
    totalBeds = beds.length;
    occupiedBeds = beds.filter(b => b.status === "occupied").length;
    availableBeds = beds.filter(b => b.status === "available").length;
  }
  
  const [owner] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, hostel.ownerId));
  
  return {
    ...hostel,
    ownerName: owner?.name ?? null,
    totalBeds,
    occupiedBeds,
    availableBeds,
    createdAt: hostel.createdAt.toISOString(),
    updatedAt: undefined,
  };
}

router.get("/hostels", async (req, res): Promise<void> => {
  const { city, search, gender, minPrice, maxPrice, hasFood, hasAC, status, page = "1", limit = "20" } = req.query as Record<string, string>;
  
  const conditions = [];
  if (city) conditions.push(ilike(hostelsTable.city, `%${city}%`));
  if (search) conditions.push(or(ilike(hostelsTable.name, `%${search}%`), ilike(hostelsTable.city, `%${search}%`))!);
  if (gender) conditions.push(eq(hostelsTable.gender, gender));
  if (minPrice) conditions.push(gte(hostelsTable.minPrice, parseInt(minPrice)));
  if (maxPrice) conditions.push(lte(hostelsTable.maxPrice, parseInt(maxPrice)));
  if (hasFood === "true") conditions.push(eq(hostelsTable.hasFood, true));
  if (hasAC === "true") conditions.push(eq(hostelsTable.hasAC, true));
  if (status) conditions.push(eq(hostelsTable.status, status));
  else conditions.push(eq(hostelsTable.status, "approved"));

  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  
  const query = conditions.length > 0 ? and(...conditions) : undefined;
  
  const hostels = await db.select().from(hostelsTable)
    .where(query)
    .limit(limitNum)
    .offset(offset);
  
  const total = await db.select({ count: sql<number>`count(*)` }).from(hostelsTable).where(query);
  const totalCount = Number(total[0]?.count ?? 0);
  
  const enriched = await Promise.all(hostels.map(async h => {
    const rooms = await db.select().from(roomsTable).where(eq(roomsTable.hostelId, h.id));
    const roomIds = rooms.map(r => r.id);
    let totalBeds = 0, occupiedBeds = 0, availableBeds = 0;
    if (roomIds.length > 0) {
      const beds = await db.select().from(bedsTable).where(inArray(bedsTable.roomId, roomIds));
      totalBeds = beds.length;
      occupiedBeds = beds.filter(b => b.status === "occupied").length;
      availableBeds = beds.filter(b => b.status === "available").length;
    }
    const [owner] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, h.ownerId));
    return { ...h, ownerName: owner?.name ?? null, totalBeds, occupiedBeds, availableBeds, createdAt: h.createdAt.toISOString() };
  }));
  
  res.json({ data: enriched, total: totalCount, page: pageNum, totalPages: Math.ceil(totalCount / limitNum) });
});

router.post("/hostels", async (req, res): Promise<void> => {
  const { name, address, city, gender, minPrice, maxPrice, latitude, longitude, amenities, photos, hasFood, hasAC, hasWifi, hasParking, hasLaundry, hasGym, hasCctv, rules, description } = req.body;
  if (!name || !address || !city) {
    res.status(400).json({ error: "name, address, city required" });
    return;
  }
  // Get owner from auth header or use first owner
  const authHeader = req.headers.authorization;
  let ownerId = 2;
  if (authHeader) {
    try {
      const token = authHeader.replace("Bearer ", "");
      const decoded = Buffer.from(token, "base64").toString("utf-8");
      ownerId = parseInt(decoded.split(":")[0], 10);
    } catch { /* use default */ }
  }
  const [hostel] = await db.insert(hostelsTable).values({
    name, address, city,
    gender: gender ?? "coed",
    minPrice: minPrice ?? 0,
    maxPrice: maxPrice ?? 0,
    ownerId,
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    amenities: amenities ?? [],
    photos: photos ?? [],
    hasFood: hasFood ?? false,
    hasAC: hasAC ?? false,
    hasWifi: hasWifi ?? false,
    hasParking: hasParking ?? false,
    hasLaundry: hasLaundry ?? false,
    hasGym: hasGym ?? false,
    hasCctv: hasCctv ?? true,
    rules: rules ?? null,
    description: description ?? null,
    status: "pending",
  }).returning();
  
  const enriched = await getHostelWithStats(hostel.id);
  res.status(201).json(enriched);
});

router.get("/hostels/:hostelId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.hostelId) ? req.params.hostelId[0] : req.params.hostelId;
  const hostelId = parseInt(raw, 10);
  const hostel = await getHostelWithStats(hostelId);
  if (!hostel) { res.status(404).json({ error: "Hostel not found" }); return; }
  res.json(hostel);
});

router.patch("/hostels/:hostelId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.hostelId) ? req.params.hostelId[0] : req.params.hostelId;
  const hostelId = parseInt(raw, 10);
  const updates: Record<string, unknown> = {};
  const fields = ["name", "address", "city", "gender", "minPrice", "maxPrice", "amenities", "photos", "hasFood", "hasAC", "hasWifi", "hasParking", "hasLaundry", "hasGym", "hasCctv", "rules", "description"];
  for (const f of fields) { if (req.body[f] !== undefined) updates[f] = req.body[f]; }
  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "Nothing to update" }); return; }
  await db.update(hostelsTable).set(updates).where(eq(hostelsTable.id, hostelId));
  const hostel = await getHostelWithStats(hostelId);
  if (!hostel) { res.status(404).json({ error: "Hostel not found" }); return; }
  res.json(hostel);
});

router.delete("/hostels/:hostelId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.hostelId) ? req.params.hostelId[0] : req.params.hostelId;
  const hostelId = parseInt(raw, 10);
  await db.delete(hostelsTable).where(eq(hostelsTable.id, hostelId));
  res.json({ message: "Hostel deleted" });
});

router.get("/hostels/:hostelId/occupancy", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.hostelId) ? req.params.hostelId[0] : req.params.hostelId;
  const hostelId = parseInt(raw, 10);
  const rooms = await db.select().from(roomsTable).where(eq(roomsTable.hostelId, hostelId));
  const roomsWithBeds = await Promise.all(rooms.map(async room => {
    const beds = await db.select().from(bedsTable).where(eq(bedsTable.roomId, room.id));
    return {
      roomId: room.id,
      roomNumber: room.roomNumber,
      totalBeds: beds.length,
      occupiedBeds: beds.filter(b => b.status === "occupied").length,
      availableBeds: beds.filter(b => b.status === "available").length,
    };
  }));
  const totalBeds = roomsWithBeds.reduce((s, r) => s + r.totalBeds, 0);
  const occupiedBeds = roomsWithBeds.reduce((s, r) => s + r.occupiedBeds, 0);
  const availableBeds = roomsWithBeds.reduce((s, r) => s + r.availableBeds, 0);
  const reservedBeds = totalBeds - occupiedBeds - availableBeds;
  res.json({
    hostelId,
    totalBeds,
    occupiedBeds,
    availableBeds,
    reservedBeds: reservedBeds < 0 ? 0 : reservedBeds,
    occupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
    rooms: roomsWithBeds,
  });
});

export default router;
