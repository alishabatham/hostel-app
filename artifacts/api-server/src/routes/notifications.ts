import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, notificationsTable } from "@workspace/db";

const router: IRouter = Router();

function getUserIdFromAuth(authHeader?: string): number {
  if (!authHeader) return 1;
  try {
    const token = authHeader.replace("Bearer ", "");
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    return parseInt(decoded.split(":")[0], 10);
  } catch { return 1; }
}

function formatNotification(n: typeof notificationsTable.$inferSelect) {
  return { ...n, createdAt: n.createdAt.toISOString() };
}

router.get("/notifications", async (req, res): Promise<void> => {
  const { isRead, page = "1", limit = "20" } = req.query as Record<string, string>;
  const userId = getUserIdFromAuth(req.headers.authorization);
  const conditions = [eq(notificationsTable.userId, userId)];
  if (isRead === "true") conditions.push(eq(notificationsTable.isRead, true));
  if (isRead === "false") conditions.push(eq(notificationsTable.isRead, false));
  const query = and(...conditions);
  const pageNum = parseInt(page), limitNum = parseInt(limit);
  const notifications = await db.select().from(notificationsTable).where(query).limit(limitNum).offset((pageNum - 1) * limitNum).orderBy(notificationsTable.createdAt);
  const total = await db.select({ count: sql<number>`count(*)` }).from(notificationsTable).where(query);
  const [unread] = await db.select({ count: sql<number>`count(*)` }).from(notificationsTable)
    .where(and(eq(notificationsTable.userId, userId), eq(notificationsTable.isRead, false)));
  const totalCount = Number(total[0]?.count ?? 0);
  res.json({
    data: notifications.map(formatNotification),
    total: totalCount,
    unreadCount: Number(unread?.count ?? 0),
    page: pageNum,
    totalPages: Math.ceil(totalCount / limitNum),
  });
});

router.patch("/notifications/:notificationId/read", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.notificationId) ? req.params.notificationId[0] : req.params.notificationId;
  const notificationId = parseInt(raw, 10);
  const [notification] = await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.id, notificationId)).returning();
  if (!notification) { res.status(404).json({ error: "Notification not found" }); return; }
  res.json(formatNotification(notification));
});

router.post("/notifications/mark-all-read", async (req, res): Promise<void> => {
  const userId = getUserIdFromAuth(req.headers.authorization);
  await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.userId, userId));
  res.json({ message: "All notifications marked as read" });
});

export default router;
