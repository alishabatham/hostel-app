import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const leadsTable = pgTable("leads", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  hostelId: integer("hostel_id").notNull(),
  type: text("type").notNull().default("visit"), // visit | reservation
  source: text("source").notNull().default("search"), // search | referral | direct
  status: text("status").notNull().default("new"), // new | contacted | visit_scheduled | converted | rejected
  preferredDate: text("preferred_date"),
  preferredTimeSlot: text("preferred_time_slot"),
  roomType: text("room_type"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertLeadSchema = createInsertSchema(leadsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leadsTable.$inferSelect;
