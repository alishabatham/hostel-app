import { pgTable, text, serial, timestamp, integer, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const studentsTable = pgTable("students", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  hostelId: integer("hostel_id").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  mobile: text("mobile").notNull(),
  collegeName: text("college_name"),
  emergencyContact: text("emergency_contact"),
  emergencyName: text("emergency_name"),
  documentUrl: text("document_url"),
  status: text("status").notNull().default("enquiry"), // enquiry | confirmed | active | checked_out
  roomId: integer("room_id"),
  bedId: integer("bed_id"),
  moveInDate: date("move_in_date", { mode: "string" }),
  moveOutDate: date("move_out_date", { mode: "string" }),
  monthlyRent: integer("monthly_rent"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertStudentSchema = createInsertSchema(studentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof studentsTable.$inferSelect;
