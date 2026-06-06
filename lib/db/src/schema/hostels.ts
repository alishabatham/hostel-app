import { pgTable, text, serial, timestamp, boolean, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const hostelsTable = pgTable("hostels", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ownerId: integer("owner_id").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  latitude: real("latitude"),
  longitude: real("longitude"),
  gender: text("gender").notNull().default("coed"), // boys | girls | coed
  amenities: text("amenities").array().notNull().default([]),
  photos: text("photos").array().notNull().default([]),
  minPrice: integer("min_price").notNull().default(0),
  maxPrice: integer("max_price").notNull().default(0),
  hasFood: boolean("has_food").notNull().default(false),
  hasAC: boolean("has_ac").notNull().default(false),
  hasWifi: boolean("has_wifi").notNull().default(false),
  hasParking: boolean("has_parking").notNull().default(false),
  hasLaundry: boolean("has_laundry").notNull().default(false),
  hasGym: boolean("has_gym").notNull().default(false),
  hasCctv: boolean("has_cctv").notNull().default(true),
  rules: text("rules"),
  description: text("description"),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  isVerified: boolean("is_verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertHostelSchema = createInsertSchema(hostelsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertHostel = z.infer<typeof insertHostelSchema>;
export type Hostel = typeof hostelsTable.$inferSelect;
