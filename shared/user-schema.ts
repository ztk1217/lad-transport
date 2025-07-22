import { pgTable, varchar, timestamp, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("app_users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role", { enum: ["admin", "operator", "viewer"] }).default("viewer").notNull(),
  isActive: varchar("is_active", { enum: ["true", "false"] }).default("true").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const adminUsers = pgTable("admin_users", {
  id: varchar("id").primaryKey().notNull(),
  username: varchar("username", { length: 50 }).unique().notNull(),
  password: varchar("password").notNull(), // Will be hashed
  role: varchar("role", { enum: ["super_admin", "admin"] }).default("admin").notNull(),
  isActive: varchar("is_active", { enum: ["true", "false"] }).default("true").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users);
export const insertAdminUserSchema = createInsertSchema(adminUsers);

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = typeof users.$inferInsert;

export type AdminUser = typeof adminUsers.$inferSelect;
export type InsertAdminUser = z.infer<typeof insertAdminUserSchema>;

// User role permissions
export const ROLE_PERMISSIONS = {
  viewer: {
    canView: true,
    canEdit: false,
    canApprove: false,
    canDelete: false,
    canManageUsers: false,
  },
  operator: {
    canView: true,
    canEdit: true,
    canApprove: false, // Requires admin password
    canDelete: false, // Requires admin password
    canManageUsers: false,
  },
  admin: {
    canView: true,
    canEdit: true,
    canApprove: true,
    canDelete: true,
    canManageUsers: true,
  },
} as const;

export type UserRole = keyof typeof ROLE_PERMISSIONS;