import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, paymentsTable, studentsTable } from "@workspace/db";

const router: IRouter = Router();

async function formatPayment(payment: typeof paymentsTable.$inferSelect) {
  const [student] = await db.select({ name: studentsTable.name }).from(studentsTable).where(eq(studentsTable.id, payment.studentId));
  return { ...payment, studentName: student?.name ?? null, createdAt: payment.createdAt.toISOString() };
}

router.get("/payments", async (req, res): Promise<void> => {
  const { hostelId, studentId, status, month, page = "1", limit = "20" } = req.query as Record<string, string>;
  const conditions = [];
  if (hostelId) conditions.push(eq(paymentsTable.hostelId, parseInt(hostelId)));
  if (studentId) conditions.push(eq(paymentsTable.studentId, parseInt(studentId)));
  if (status) conditions.push(eq(paymentsTable.status, status));
  if (month) conditions.push(eq(paymentsTable.month, month));
  const query = conditions.length > 0 ? and(...conditions) : undefined;
  const pageNum = parseInt(page), limitNum = parseInt(limit);
  const payments = await db.select().from(paymentsTable).where(query).limit(limitNum).offset((pageNum - 1) * limitNum).orderBy(paymentsTable.dueDate);
  const total = await db.select({ count: sql<number>`count(*)` }).from(paymentsTable).where(query);
  const totalCount = Number(total[0]?.count ?? 0);
  const enriched = await Promise.all(payments.map(formatPayment));
  const totalCollected = enriched.filter(p => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const totalPending = enriched.filter(p => p.status !== "paid").reduce((s, p) => s + p.amount, 0);
  res.json({ data: enriched, total: totalCount, page: pageNum, totalPages: Math.ceil(totalCount / limitNum), totalCollected, totalPending });
});

router.post("/payments", async (req, res): Promise<void> => {
  const { studentId, hostelId, amount, dueDate, month } = req.body;
  if (!studentId || !hostelId || !amount || !dueDate || !month) { res.status(400).json({ error: "Missing required fields" }); return; }
  const [payment] = await db.insert(paymentsTable).values({
    studentId: parseInt(studentId), hostelId: parseInt(hostelId), amount: parseInt(amount), dueDate, month, status: "pending",
  }).returning();
  res.status(201).json(await formatPayment(payment));
});

router.get("/payments/:paymentId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.paymentId) ? req.params.paymentId[0] : req.params.paymentId;
  const paymentId = parseInt(raw, 10);
  const [payment] = await db.select().from(paymentsTable).where(eq(paymentsTable.id, paymentId));
  if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }
  res.json(await formatPayment(payment));
});

router.post("/payments/:paymentId/record", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.paymentId) ? req.params.paymentId[0] : req.params.paymentId;
  const paymentId = parseInt(raw, 10);
  const { method, paidDate, amount } = req.body;
  if (!method || !paidDate) { res.status(400).json({ error: "method and paidDate required" }); return; }
  const updates: Record<string, unknown> = { method, paidDate, status: "paid" };
  if (amount) updates.amount = parseInt(amount);
  const [payment] = await db.update(paymentsTable).set(updates).where(eq(paymentsTable.id, paymentId)).returning();
  if (!payment) { res.status(404).json({ error: "Payment not found" }); return; }
  res.json(await formatPayment(payment));
});

export default router;
