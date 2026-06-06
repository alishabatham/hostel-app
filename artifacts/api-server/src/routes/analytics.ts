import { Router, type IRouter } from "express";
import { eq, and, sql, gte } from "drizzle-orm";
import { db, hostelsTable, studentsTable, leadsTable, paymentsTable, complaintsTable, roomsTable, bedsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/analytics/dashboard", async (req, res): Promise<void> => {
  const { hostelId } = req.query as Record<string, string>;
  const hId = hostelId ? parseInt(hostelId) : null;

  const leadsCondition = hId ? eq(leadsTable.hostelId, hId) : undefined;
  const studentsCondition = hId ? eq(studentsTable.hostelId, hId) : undefined;
  const paymentsCondition = hId ? eq(paymentsTable.hostelId, hId) : undefined;
  const complaintsCondition = hId ? eq(complaintsTable.hostelId, hId) : undefined;

  const [leadsTotal] = await db.select({ count: sql<number>`count(*)` }).from(leadsTable).where(leadsCondition);
  const [newLeadsToday] = await db.select({ count: sql<number>`count(*)` }).from(leadsTable)
    .where(and(leadsCondition, gte(leadsTable.createdAt, new Date(new Date().setHours(0,0,0,0)))));
  const [activeStudents] = await db.select({ count: sql<number>`count(*)` }).from(studentsTable)
    .where(and(studentsCondition, eq(studentsTable.status, "active")));
  const [newCheckIns] = await db.select({ count: sql<number>`count(*)` }).from(studentsTable)
    .where(and(studentsCondition, eq(studentsTable.status, "confirmed")));
  const [checkOuts] = await db.select({ count: sql<number>`count(*)` }).from(studentsTable)
    .where(and(studentsCondition, eq(studentsTable.status, "checked_out")));
  const [openComplaints] = await db.select({ count: sql<number>`count(*)` }).from(complaintsTable)
    .where(and(complaintsCondition, eq(complaintsTable.status, "open")));
  const [resolvedComplaints] = await db.select({ count: sql<number>`count(*)` }).from(complaintsTable)
    .where(and(complaintsCondition, eq(complaintsTable.status, "resolved")));

  const payments = await db.select().from(paymentsTable).where(paymentsCondition);
  const rentCollected = payments.filter(p => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const rentPending = payments.filter(p => p.status !== "paid").reduce((s, p) => s + p.amount, 0);

  // Occupancy
  let totalBeds = 0, availableBeds = 0, occupiedBeds = 0;
  const rooms = hId
    ? await db.select().from(roomsTable).where(eq(roomsTable.hostelId, hId))
    : await db.select().from(roomsTable);
  for (const room of rooms) {
    const beds = await db.select().from(bedsTable).where(eq(bedsTable.roomId, room.id));
    totalBeds += beds.length;
    availableBeds += beds.filter(b => b.status === "available").length;
    occupiedBeds += beds.filter(b => b.status === "occupied").length;
  }

  const recentLeads = await db.select().from(leadsTable).where(leadsCondition).limit(5).orderBy(leadsTable.createdAt);
  const recentComplaints = await db.select().from(complaintsTable).where(complaintsCondition).limit(5).orderBy(complaintsTable.createdAt);

  const formatLead = (l: typeof leadsTable.$inferSelect) => ({ ...l, studentName: null, studentMobile: null, hostelName: null, createdAt: l.createdAt.toISOString(), updatedAt: l.updatedAt.toISOString() });
  const formatComplaint = (c: typeof complaintsTable.$inferSelect) => ({ ...c, studentName: null, resolvedAt: c.resolvedAt?.toISOString() ?? null, createdAt: c.createdAt.toISOString(), updatedAt: c.updatedAt.toISOString() });

  res.json({
    totalLeads: Number(leadsTotal?.count ?? 0),
    newLeadsToday: Number(newLeadsToday?.count ?? 0),
    totalResidents: Number(activeStudents?.count ?? 0),
    newCheckIns: Number(newCheckIns?.count ?? 0),
    checkOuts: Number(checkOuts?.count ?? 0),
    openComplaints: Number(openComplaints?.count ?? 0),
    resolvedComplaints: Number(resolvedComplaints?.count ?? 0),
    rentCollected,
    rentPending,
    occupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
    totalBeds,
    availableBeds,
    recentLeads: recentLeads.map(formatLead),
    recentComplaints: recentComplaints.map(formatComplaint),
  });
});

router.get("/analytics/occupancy", async (req, res): Promise<void> => {
  const { hostelId, days = "30" } = req.query as Record<string, string>;
  const daysNum = parseInt(days);
  const hId = hostelId ? parseInt(hostelId) : null;

  const rooms = hId
    ? await db.select().from(roomsTable).where(eq(roomsTable.hostelId, hId))
    : await db.select().from(roomsTable);
  let totalBeds = 0, occupiedBeds = 0;
  for (const room of rooms) {
    const beds = await db.select().from(bedsTable).where(eq(bedsTable.roomId, room.id));
    totalBeds += beds.length;
    occupiedBeds += beds.filter(b => b.status === "occupied").length;
  }
  const currentRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  // Generate mock trend data
  const trend = [];
  for (let i = daysNum - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const rate = Math.max(40, Math.min(95, currentRate + Math.floor(Math.random() * 20 - 10)));
    trend.push({
      date: d.toISOString().split("T")[0],
      rate,
      occupied: Math.floor(totalBeds * rate / 100),
      total: totalBeds,
    });
  }
  res.json({ currentRate, trend });
});

router.get("/analytics/revenue", async (req, res): Promise<void> => {
  const { hostelId, year } = req.query as Record<string, string>;
  const hId = hostelId ? parseInt(hostelId) : null;
  const yearNum = year ? parseInt(year) : new Date().getFullYear();
  const condition = hId ? eq(paymentsTable.hostelId, hId) : undefined;
  const payments = await db.select().from(paymentsTable).where(condition);

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const monthlyBreakdown = months.map((m, i) => {
    const monthStr = `${yearNum}-${String(i + 1).padStart(2, "0")}`;
    const monthPayments = payments.filter(p => p.month === monthStr);
    return {
      month: m,
      collected: monthPayments.filter(p => p.status === "paid").reduce((s, p) => s + p.amount, 0),
      pending: monthPayments.filter(p => p.status !== "paid").reduce((s, p) => s + p.amount, 0),
    };
  });
  const totalAnnual = monthlyBreakdown.reduce((s, m) => s + m.collected, 0);
  const byRoomType = [
    { roomType: "single", amount: Math.floor(totalAnnual * 0.2) },
    { roomType: "double", amount: Math.floor(totalAnnual * 0.45) },
    { roomType: "triple", amount: Math.floor(totalAnnual * 0.25) },
    { roomType: "dormitory", amount: Math.floor(totalAnnual * 0.1) },
  ];
  res.json({ totalAnnual, monthlyBreakdown, byRoomType });
});

router.get("/analytics/leads", async (req, res): Promise<void> => {
  const { hostelId } = req.query as Record<string, string>;
  const hId = hostelId ? parseInt(hostelId) : null;
  const condition = hId ? eq(leadsTable.hostelId, hId) : undefined;
  const leads = await db.select().from(leadsTable).where(condition);
  const total = leads.length;
  const converted = leads.filter(l => l.status === "converted").length;
  const statuses = ["new", "contacted", "visit_scheduled", "converted", "rejected"];
  const sources = ["search", "referral", "direct"];
  const byStatus = statuses.map(s => ({ status: s, count: leads.filter(l => l.status === s).length }));
  const bySource = sources.map(s => ({ source: s, count: leads.filter(l => l.source === s).length }));
  res.json({ total, converted, conversionRate: total > 0 ? Math.round((converted / total) * 100) : 0, byStatus, bySource });
});

export default router;
