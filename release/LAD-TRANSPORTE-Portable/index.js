var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/index.ts
import express2 from "express";

// server/routes.ts
import { createServer } from "http";
import multer from "multer";

// shared/schema.ts
var schema_exports = {};
__export(schema_exports, {
  customers: () => customers,
  customersRelations: () => customersRelations,
  drivers: () => drivers,
  driversRelations: () => driversRelations,
  expenses: () => expenses,
  expensesRelations: () => expensesRelations,
  freightPriceTables: () => freightPriceTables,
  freightPriceTablesRelations: () => freightPriceTablesRelations,
  freightPrices: () => freightPrices,
  freightPricesRelations: () => freightPricesRelations,
  freights: () => freights,
  freightsRelations: () => freightsRelations,
  insertCustomerSchema: () => insertCustomerSchema,
  insertDriverSchema: () => insertDriverSchema,
  insertFreightPriceSchema: () => insertFreightPriceSchema,
  insertFreightPriceTableSchema: () => insertFreightPriceTableSchema,
  insertFreightSchema: () => insertFreightSchema,
  insertOrderSchema: () => insertOrderSchema,
  insertRouteSchema: () => insertRouteSchema,
  insertTrackingEventSchema: () => insertTrackingEventSchema,
  insertVehicleSchema: () => insertVehicleSchema,
  orders: () => orders,
  ordersRelations: () => ordersRelations,
  routes: () => routes,
  sessions: () => sessions,
  suppliers: () => suppliers,
  suppliersRelations: () => suppliersRelations,
  trackingEvents: () => trackingEvents,
  trackingEventsRelations: () => trackingEventsRelations,
  users: () => users,
  vehicles: () => vehicles,
  vehiclesRelations: () => vehiclesRelations
});
import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  integer,
  decimal,
  boolean,
  date
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";
var sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull()
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);
var users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default("operator"),
  // admin, operator, viewer
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  document: varchar("document", { length: 18 }),
  // CPF/CNPJ
  email: varchar("email"),
  phone: varchar("phone"),
  address: text("address"),
  city: varchar("city"),
  state: varchar("state", { length: 2 }),
  zipCode: varchar("zip_code", { length: 9 }),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var drivers = pgTable("drivers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  document: varchar("document", { length: 14 }).notNull(),
  // CPF
  licenseNumber: varchar("license_number").notNull(),
  licenseCategory: varchar("license_category"),
  phone: varchar("phone"),
  email: varchar("email"),
  address: text("address"),
  city: varchar("city"),
  state: varchar("state", { length: 2 }),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var vehicles = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  licensePlate: varchar("license_plate", { length: 8 }).notNull().unique(),
  model: varchar("model"),
  brand: varchar("brand"),
  year: integer("year"),
  capacity: decimal("capacity", { precision: 10, scale: 2 }),
  fuelType: varchar("fuel_type"),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: varchar("order_number").notNull().unique(),
  customerId: integer("customer_id").references(() => customers.id),
  driverId: integer("driver_id").references(() => drivers.id),
  vehicleId: integer("vehicle_id").references(() => vehicles.id),
  originAddress: text("origin_address").notNull(),
  originCity: varchar("origin_city"),
  originState: varchar("origin_state", { length: 2 }),
  destinationAddress: text("destination_address").notNull(),
  destinationCity: varchar("destination_city"),
  destinationState: varchar("destination_state", { length: 2 }),
  distance: decimal("distance", { precision: 10, scale: 2 }),
  value: decimal("value", { precision: 10, scale: 2 }),
  status: varchar("status").default("pending"),
  // pending, in_transit, delivered, cancelled
  pickupDate: date("pickup_date"),
  deliveryDate: date("delivery_date"),
  estimatedDelivery: timestamp("estimated_delivery"),
  actualDelivery: timestamp("actual_delivery"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var routes = pgTable("routes", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull(),
  origin: varchar("origin").notNull(),
  destination: varchar("destination").notNull(),
  distance: decimal("distance", { precision: 10, scale: 2 }),
  estimatedTime: integer("estimated_time"),
  // in minutes
  tollCost: decimal("toll_cost", { precision: 10, scale: 2 }),
  fuelCost: decimal("fuel_cost", { precision: 10, scale: 2 }),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var trackingEvents = pgTable("tracking_events", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id),
  eventType: varchar("event_type").notNull(),
  // pickup, transit, delivery, delay
  description: text("description"),
  location: varchar("location"),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  timestamp: timestamp("timestamp").defaultNow(),
  createdAt: timestamp("created_at").defaultNow()
});
var freightPriceTables = pgTable("freight_price_tables", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var freightPrices = pgTable("freight_prices", {
  id: serial("id").primaryKey(),
  tableId: integer("table_id").references(() => freightPriceTables.id),
  kilometers: integer("kilometers").notNull(),
  truckPrice: decimal("truck_price", { precision: 10, scale: 2 }),
  carreta22Price: decimal("carreta_22_price", { precision: 10, scale: 2 }),
  carreta27Price: decimal("carreta_27_price", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow()
});
var freights = pgTable("freights", {
  id: serial("id").primaryKey(),
  freightNumber: varchar("freight_number").unique().notNull(),
  driverId: integer("driver_id").references(() => drivers.id),
  vehicleId: integer("vehicle_id").references(() => vehicles.id),
  vehicleType: varchar("vehicle_type").notNull(),
  // truck, carreta_22, carreta_27
  kilometers: integer("kilometers").notNull(),
  pricePerKm: decimal("price_per_km", { precision: 10, scale: 2 }),
  totalValue: decimal("total_value", { precision: 10, scale: 2 }),
  origin: varchar("origin"),
  destination: varchar("destination"),
  freightDate: date("freight_date"),
  status: varchar("status").default("pending"),
  // pending, approved, in_progress, completed, cancelled, rejected
  notes: text("notes"),
  approvedAt: timestamp("approved_at"),
  approvedBy: varchar("approved_by"),
  rejectedAt: timestamp("rejected_at"),
  rejectedBy: varchar("rejected_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders)
}));
var driversRelations = relations(drivers, ({ many }) => ({
  orders: many(orders),
  freights: many(freights)
}));
var vehiclesRelations = relations(vehicles, ({ many }) => ({
  orders: many(orders),
  freights: many(freights)
}));
var ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id]
  }),
  driver: one(drivers, {
    fields: [orders.driverId],
    references: [drivers.id]
  }),
  vehicle: one(vehicles, {
    fields: [orders.vehicleId],
    references: [vehicles.id]
  }),
  trackingEvents: many(trackingEvents)
}));
var trackingEventsRelations = relations(trackingEvents, ({ one }) => ({
  order: one(orders, {
    fields: [trackingEvents.orderId],
    references: [orders.id]
  })
}));
var freightPriceTablesRelations = relations(freightPriceTables, ({ many }) => ({
  prices: many(freightPrices)
}));
var freightPricesRelations = relations(freightPrices, ({ one }) => ({
  table: one(freightPriceTables, {
    fields: [freightPrices.tableId],
    references: [freightPriceTables.id]
  })
}));
var freightsRelations = relations(freights, ({ one }) => ({
  driver: one(drivers, {
    fields: [freights.driverId],
    references: [drivers.id]
  }),
  vehicle: one(vehicles, {
    fields: [freights.vehicleId],
    references: [vehicles.id]
  })
}));
var insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});
var insertDriverSchema = createInsertSchema(drivers).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});
var insertVehicleSchema = createInsertSchema(vehicles).omit({
  id: true,
  createdAt: true,
  updatedAt: true
}).extend({
  capacity: z.coerce.number().optional(),
  year: z.coerce.number().optional()
});
var insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  orderNumber: true,
  createdAt: true,
  updatedAt: true
});
var insertRouteSchema = createInsertSchema(routes).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});
var insertTrackingEventSchema = createInsertSchema(trackingEvents).omit({
  id: true,
  createdAt: true
});
var insertFreightPriceTableSchema = createInsertSchema(freightPriceTables).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});
var insertFreightPriceSchema = createInsertSchema(freightPrices).omit({
  id: true,
  createdAt: true
});
var insertFreightSchema = createInsertSchema(freights).omit({
  id: true,
  freightNumber: true,
  createdAt: true,
  updatedAt: true
});
var suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  document: varchar("document", { length: 20 }).unique(),
  type: varchar("type", { length: 50 }).notNull(),
  // posto, oficina, pedágio, etc.
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 20 }),
  address: varchar("address", { length: 500 }),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 2 }),
  zipCode: varchar("zip_code", { length: 10 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  supplierId: integer("supplier_id").references(() => suppliers.id),
  description: varchar("description", { length: 500 }).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  // combustível, manutenção, pedágio, etc.
  expenseDate: date("expense_date").notNull(),
  paymentDate: date("payment_date"),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  // pending, approved, rejected, paid, overdue
  invoiceNumber: varchar("invoice_number", { length: 100 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var suppliersRelations = relations(suppliers, ({ many }) => ({
  expenses: many(expenses)
}));
var expensesRelations = relations(expenses, ({ one }) => ({
  supplier: one(suppliers, {
    fields: [expenses.supplierId],
    references: [suppliers.id]
  })
}));

// server/db.ts - Desktop SQLite version
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import os from "os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Create database directory in user's home folder
const userDataPath = path.join(os.homedir(), 'LAD-TRANSPORTE');
const dbPath = path.join(userDataPath, 'database.db');

console.log('🖥️  Desktop mode: Using SQLite database at', dbPath);

if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true });
}

const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

var db = drizzle(sqlite, { schema: schema_exports });

// server/storage.ts
import { eq, desc, like, and, count, sql, or, gte, lte, ilike } from "drizzle-orm";
var adminUsers = [
  {
    id: "1",
    username: "operator1",
    password: "op123",
    role: "operator",
    isActive: "true",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  },
  {
    id: "2",
    username: "viewer1",
    password: "view123",
    role: "viewer",
    isActive: "true",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  }
];
var DatabaseStorage = class {
  // User operations (mandatory for Replit Auth)
  async getUser(id) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }
  async upsertUser(userData) {
    const [user] = await db.insert(users).values(userData).onConflictDoUpdate({
      target: users.id,
      set: {
        ...userData,
        updatedAt: /* @__PURE__ */ new Date()
      }
    }).returning();
    return user;
  }
  // Customer operations
  async getCustomers() {
    return await db.select().from(customers).where(eq(customers.active, true)).orderBy(desc(customers.createdAt));
  }
  async getCustomer(id) {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }
  async createCustomer(customer) {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }
  async updateCustomer(id, customer) {
    const [updatedCustomer] = await db.update(customers).set({ ...customer, updatedAt: /* @__PURE__ */ new Date() }).where(eq(customers.id, id)).returning();
    return updatedCustomer;
  }
  async deleteCustomer(id) {
    await db.update(customers).set({ active: false }).where(eq(customers.id, id));
  }
  async searchCustomers(query) {
    return await db.select().from(customers).where(
      and(
        eq(customers.active, true),
        like(customers.name, `%${query}%`)
      )
    );
  }
  // Driver operations
  async getDrivers() {
    return await db.select().from(drivers).where(eq(drivers.active, true)).orderBy(desc(drivers.createdAt));
  }
  async getDriver(id) {
    const [driver] = await db.select().from(drivers).where(eq(drivers.id, id));
    return driver;
  }
  async createDriver(driver) {
    const [newDriver] = await db.insert(drivers).values(driver).returning();
    return newDriver;
  }
  async updateDriver(id, driver) {
    const [updatedDriver] = await db.update(drivers).set({ ...driver, updatedAt: /* @__PURE__ */ new Date() }).where(eq(drivers.id, id)).returning();
    return updatedDriver;
  }
  async deleteDriver(id) {
    await db.update(drivers).set({ active: false }).where(eq(drivers.id, id));
  }
  async searchDrivers(query) {
    return await db.select().from(drivers).where(
      and(
        eq(drivers.active, true),
        like(drivers.name, `%${query}%`)
      )
    );
  }
  // Vehicle operations
  async getVehicles() {
    return await db.select().from(vehicles).where(eq(vehicles.active, true)).orderBy(desc(vehicles.createdAt));
  }
  async getVehicle(id) {
    const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, id));
    return vehicle;
  }
  async createVehicle(vehicle) {
    const vehicleData = {
      licensePlate: vehicle.licensePlate,
      brand: vehicle.brand || null,
      model: vehicle.model || null,
      year: vehicle.year || null,
      capacity: vehicle.capacity ? vehicle.capacity.toString() : null,
      fuelType: vehicle.fuelType || null,
      active: vehicle.active !== void 0 ? vehicle.active : true
    };
    const [newVehicle] = await db.insert(vehicles).values(vehicleData).returning();
    return newVehicle;
  }
  async updateVehicle(id, vehicle) {
    const vehicleData = {
      updatedAt: /* @__PURE__ */ new Date()
    };
    if (vehicle.licensePlate !== void 0) vehicleData.licensePlate = vehicle.licensePlate;
    if (vehicle.brand !== void 0) vehicleData.brand = vehicle.brand;
    if (vehicle.model !== void 0) vehicleData.model = vehicle.model;
    if (vehicle.year !== void 0) vehicleData.year = vehicle.year;
    if (vehicle.capacity !== void 0) vehicleData.capacity = vehicle.capacity ? vehicle.capacity.toString() : null;
    if (vehicle.fuelType !== void 0) vehicleData.fuelType = vehicle.fuelType;
    if (vehicle.active !== void 0) vehicleData.active = vehicle.active;
    const [updatedVehicle] = await db.update(vehicles).set(vehicleData).where(eq(vehicles.id, id)).returning();
    return updatedVehicle;
  }
  async deleteVehicle(id) {
    await db.update(vehicles).set({ active: false }).where(eq(vehicles.id, id));
  }
  async searchVehicles(query) {
    return await db.select().from(vehicles).where(
      and(
        eq(vehicles.active, true),
        like(vehicles.licensePlate, `%${query}%`)
      )
    );
  }
  // Order operations
  async getOrders(limit = 50, offset = 0) {
    const ordersData = await db.select().from(orders).leftJoin(customers, eq(orders.customerId, customers.id)).leftJoin(drivers, eq(orders.driverId, drivers.id)).leftJoin(vehicles, eq(orders.vehicleId, vehicles.id)).orderBy(desc(orders.createdAt)).limit(limit).offset(offset);
    const [{ count: totalCount }] = await db.select({ count: count() }).from(orders);
    const ordersWithRelations = ordersData.map((row) => ({
      ...row.orders,
      customer: row.customers || void 0,
      driver: row.drivers || void 0,
      vehicle: row.vehicles || void 0
    }));
    return {
      orders: ordersWithRelations,
      total: totalCount
    };
  }
  async getOrder(id) {
    const [orderData] = await db.select().from(orders).leftJoin(customers, eq(orders.customerId, customers.id)).leftJoin(drivers, eq(orders.driverId, drivers.id)).leftJoin(vehicles, eq(orders.vehicleId, vehicles.id)).where(eq(orders.id, id));
    if (!orderData) return void 0;
    const trackingEventsData = await this.getTrackingEvents(id);
    return {
      ...orderData.orders,
      customer: orderData.customers || void 0,
      driver: orderData.drivers || void 0,
      vehicle: orderData.vehicles || void 0,
      trackingEvents: trackingEventsData
    };
  }
  async createOrder(order) {
    const orderNumber = `LAD-${(/* @__PURE__ */ new Date()).getFullYear()}-${String(Date.now()).slice(-6)}`;
    const [newOrder] = await db.insert(orders).values({ ...order, orderNumber }).returning();
    return newOrder;
  }
  async updateOrder(id, order) {
    const [updatedOrder] = await db.update(orders).set({ ...order, updatedAt: /* @__PURE__ */ new Date() }).where(eq(orders.id, id)).returning();
    return updatedOrder;
  }
  async deleteOrder(id) {
    await db.delete(orders).where(eq(orders.id, id));
  }
  async searchOrders(query) {
    const ordersData = await db.select().from(orders).leftJoin(customers, eq(orders.customerId, customers.id)).leftJoin(drivers, eq(orders.driverId, drivers.id)).leftJoin(vehicles, eq(orders.vehicleId, vehicles.id)).where(like(orders.orderNumber, `%${query}%`));
    return ordersData.map((row) => ({
      ...row.orders,
      customer: row.customers || void 0,
      driver: row.drivers || void 0,
      vehicle: row.vehicles || void 0
    }));
  }
  async getOrdersByStatus(status) {
    const ordersData = await db.select().from(orders).leftJoin(customers, eq(orders.customerId, customers.id)).leftJoin(drivers, eq(orders.driverId, drivers.id)).leftJoin(vehicles, eq(orders.vehicleId, vehicles.id)).where(eq(orders.status, status));
    return ordersData.map((row) => ({
      ...row.orders,
      customer: row.customers || void 0,
      driver: row.drivers || void 0,
      vehicle: row.vehicles || void 0
    }));
  }
  // Route operations
  async getRoutes() {
    return await db.select().from(routes).where(eq(routes.active, true)).orderBy(desc(routes.createdAt));
  }
  async getRoute(id) {
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    return route;
  }
  async createRoute(route) {
    const [newRoute] = await db.insert(routes).values(route).returning();
    return newRoute;
  }
  async updateRoute(id, route) {
    const [updatedRoute] = await db.update(routes).set({ ...route, updatedAt: /* @__PURE__ */ new Date() }).where(eq(routes.id, id)).returning();
    return updatedRoute;
  }
  async deleteRoute(id) {
    await db.update(routes).set({ active: false }).where(eq(routes.id, id));
  }
  // Tracking operations
  async getTrackingEvents(orderId) {
    return await db.select().from(trackingEvents).where(eq(trackingEvents.orderId, orderId)).orderBy(desc(trackingEvents.timestamp));
  }
  async createTrackingEvent(event) {
    const [newEvent] = await db.insert(trackingEvents).values(event).returning();
    return newEvent;
  }
  // Dashboard KPIs
  async getDashboardKPIs() {
    const today = /* @__PURE__ */ new Date();
    const todayStr = today.toISOString().split("T")[0];
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfMonthStr = startOfMonth.toISOString().split("T")[0];
    console.log(`[DASHBOARD KPIs] Calculating for today: ${todayStr}, month start: ${startOfMonthStr}`);
    const [{ count: deliveredOrdersToday }] = await db.select({ count: count() }).from(orders).where(
      and(
        eq(orders.status, "delivered"),
        sql`DATE(${orders.actualDelivery}) = ${todayStr}`
      )
    );
    const [{ count: deliveredFreightsToday }] = await db.select({ count: count() }).from(freights).where(
      and(
        eq(freights.status, "approved"),
        sql`DATE(${freights.approvedAt}) = ${todayStr}`
      )
    );
    const deliveriesToday = deliveredOrdersToday + deliveredFreightsToday;
    const [{ count: inTransitOrders }] = await db.select({ count: count() }).from(orders).where(eq(orders.status, "in_transit"));
    const [{ count: approvedFreights }] = await db.select({ count: count() }).from(freights).where(eq(freights.status, "approved"));
    const inTransit = inTransitOrders + approvedFreights;
    const [{ count: pendingOrders }] = await db.select({ count: count() }).from(orders).where(eq(orders.status, "pending"));
    const [{ count: pendingFreights }] = await db.select({ count: count() }).from(freights).where(eq(freights.status, "pending"));
    const pending = pendingOrders + pendingFreights;
    const [{ sum: orderRevenue }] = await db.select({ sum: sql`COALESCE(SUM(${orders.value}), 0)` }).from(orders).where(
      and(
        eq(orders.status, "delivered"),
        sql`${orders.actualDelivery} >= ${startOfMonth}`
      )
    );
    const [{ sum: freightRevenue }] = await db.select({ sum: sql`COALESCE(SUM(CAST(${freights.totalValue} AS DECIMAL)), 0)` }).from(freights).where(
      and(
        eq(freights.status, "approved"),
        sql`${freights.approvedAt} >= ${startOfMonth}`
      )
    );
    const monthlyRevenue = (Number(orderRevenue) || 0) + (Number(freightRevenue) || 0);
    console.log(`[DASHBOARD KPIs] Results: deliveries=${deliveriesToday}, inTransit=${inTransit}, pending=${pending}, revenue=${monthlyRevenue}`);
    return {
      deliveriesToday,
      inTransit,
      pending,
      monthlyRevenue
    };
  }
  // Bulk import operations
  async createCustomersBulk(customersData) {
    return await db.insert(customers).values(customersData).returning();
  }
  async createDriversBulk(driversData) {
    return await db.insert(drivers).values(driversData).returning();
  }
  async createVehiclesBulk(vehiclesData) {
    const processedVehicles = vehiclesData.map((vehicle) => ({
      licensePlate: vehicle.licensePlate,
      brand: vehicle.brand || null,
      model: vehicle.model || null,
      year: vehicle.year || null,
      capacity: vehicle.capacity ? vehicle.capacity.toString() : null,
      fuelType: vehicle.fuelType || null,
      active: vehicle.active !== void 0 ? vehicle.active : true
    }));
    return await db.insert(vehicles).values(processedVehicles).returning();
  }
  async createOrdersBulk(ordersData) {
    const ordersWithNumbers = ordersData.map((order, index2) => ({
      ...order,
      orderNumber: `LAD-${(/* @__PURE__ */ new Date()).getFullYear()}-${String(Date.now() + index2).slice(-6)}`
    }));
    return await db.insert(orders).values(ordersWithNumbers).returning();
  }
  // Freight Price Table operations
  async getFreightPriceTables() {
    return await db.select().from(freightPriceTables).orderBy(desc(freightPriceTables.createdAt));
  }
  async getActiveFreightPriceTable() {
    const [activeTable] = await db.select().from(freightPriceTables).where(eq(freightPriceTables.isActive, true));
    if (!activeTable) return null;
    const prices = await db.select().from(freightPrices).where(eq(freightPrices.tableId, activeTable.id)).orderBy(freightPrices.kilometers);
    return { ...activeTable, prices };
  }
  async createFreightPriceTable(tableData) {
    const [table] = await db.insert(freightPriceTables).values(tableData).returning();
    return table;
  }
  async activateFreightPriceTable(id) {
    await db.update(freightPriceTables).set({ isActive: false });
    await db.update(freightPriceTables).set({ isActive: true }).where(eq(freightPriceTables.id, id));
  }
  async deleteFreightPriceTable(id) {
    await db.delete(freightPrices).where(eq(freightPrices.tableId, id));
    await db.delete(freightPriceTables).where(eq(freightPriceTables.id, id));
  }
  async importFreightPrices(tableId, pricesData) {
    await db.delete(freightPrices).where(eq(freightPrices.tableId, tableId));
    const processedPrices = pricesData.map((price) => ({
      tableId,
      kilometers: price.kilometers,
      truckPrice: price.truckPrice ? price.truckPrice.toString() : null,
      carreta22Price: price.carreta22Price ? price.carreta22Price.toString() : null,
      carreta27Price: price.carreta27Price ? price.carreta27Price.toString() : null
    }));
    return await db.insert(freightPrices).values(processedPrices).returning();
  }
  // Freight operations
  async getFreights(limit = 50, offset = 0) {
    const freightsQuery = db.select({
      freight: freights,
      driver: drivers,
      vehicle: vehicles
    }).from(freights).leftJoin(drivers, eq(freights.driverId, drivers.id)).leftJoin(vehicles, eq(freights.vehicleId, vehicles.id)).orderBy(desc(freights.createdAt)).limit(limit).offset(offset);
    const countQuery = db.select({ count: count() }).from(freights);
    const [freightsResult, countResult] = await Promise.all([freightsQuery, countQuery]);
    const formattedFreights = freightsResult.map((row) => ({
      ...row.freight,
      driver: row.driver || void 0,
      vehicle: row.vehicle || void 0
    }));
    return {
      freights: formattedFreights,
      total: countResult[0].count
    };
  }
  async getFreight(id) {
    const [result] = await db.select({
      freight: freights,
      driver: drivers,
      vehicle: vehicles
    }).from(freights).leftJoin(drivers, eq(freights.driverId, drivers.id)).leftJoin(vehicles, eq(freights.vehicleId, vehicles.id)).where(eq(freights.id, id));
    if (!result) return void 0;
    return {
      ...result.freight,
      driver: result.driver || void 0,
      vehicle: result.vehicle || void 0
    };
  }
  async createFreight(freightData) {
    const freightNumber = `FRT-${(/* @__PURE__ */ new Date()).getFullYear()}-${String(Date.now()).slice(-6)}`;
    const processedFreight = {
      ...freightData,
      freightNumber,
      pricePerKm: freightData.pricePerKm ? freightData.pricePerKm.toString() : null,
      totalValue: freightData.totalValue ? freightData.totalValue.toString() : null
    };
    const [freight] = await db.insert(freights).values(processedFreight).returning();
    return freight;
  }
  async updateFreight(id, freightData) {
    const processedFreight = {
      ...freightData,
      updatedAt: /* @__PURE__ */ new Date()
    };
    if (freightData.pricePerKm !== void 0) {
      processedFreight.pricePerKm = freightData.pricePerKm ? freightData.pricePerKm.toString() : null;
    }
    if (freightData.totalValue !== void 0) {
      processedFreight.totalValue = freightData.totalValue ? freightData.totalValue.toString() : null;
    }
    const [freight] = await db.update(freights).set(processedFreight).where(eq(freights.id, id)).returning();
    return freight;
  }
  async deleteFreight(id) {
    await db.delete(freights).where(eq(freights.id, id));
  }
  async approveFreight(id, approvedBy) {
    const [freight] = await db.update(freights).set({
      status: "approved",
      approvedAt: /* @__PURE__ */ new Date(),
      approvedBy,
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq(freights.id, id)).returning();
    return freight;
  }
  async rejectFreight(id, rejectedBy) {
    const [freight] = await db.update(freights).set({
      status: "rejected",
      rejectedAt: /* @__PURE__ */ new Date(),
      rejectedBy,
      updatedAt: /* @__PURE__ */ new Date()
    }).where(eq(freights.id, id)).returning();
    return freight;
  }
  async getFreightsByStatus(status) {
    const freightsQuery = await db.select({
      freight: freights,
      driver: drivers,
      vehicle: vehicles
    }).from(freights).leftJoin(drivers, eq(freights.driverId, drivers.id)).leftJoin(vehicles, eq(freights.vehicleId, vehicles.id)).where(eq(freights.status, status)).orderBy(desc(freights.createdAt));
    return freightsQuery.map((row) => ({
      ...row.freight,
      driver: row.driver,
      vehicle: row.vehicle
    }));
  }
  async getFreightsByDateRange(startDate, endDate, status) {
    console.log(`[FREIGHT REPORTS] Searching freights from ${startDate} to ${endDate}${status ? ` with status ${status}` : ""}`);
    let whereConditions = and(
      gte(freights.freightDate, startDate),
      lte(freights.freightDate, endDate)
    );
    if (status && status !== "") {
      whereConditions = and(
        gte(freights.freightDate, startDate),
        lte(freights.freightDate, endDate),
        eq(freights.status, status)
      );
    }
    const freightsQuery = await db.select({
      freight: freights,
      driver: drivers,
      vehicle: vehicles
    }).from(freights).leftJoin(drivers, eq(freights.driverId, drivers.id)).leftJoin(vehicles, eq(freights.vehicleId, vehicles.id)).where(whereConditions).orderBy(desc(freights.freightDate));
    console.log(`[FREIGHT REPORTS] Found ${freightsQuery.length} freights`);
    return freightsQuery.map((row) => ({
      ...row.freight,
      driver: row.driver || void 0,
      vehicle: row.vehicle || void 0
    }));
  }
  // Freight calculation with specific business logic
  async calculateFreightPrice(kilometers, vehicleType) {
    console.log(`[CALCULATE] Calculando frete: ${kilometers}km, tipo: ${vehicleType}`);
    const activeTable = await this.getActiveFreightPriceTable();
    if (!activeTable || !activeTable.prices || activeTable.prices.length === 0) {
      throw new Error("Nenhuma tabela de pre\xE7os ativa encontrada");
    }
    console.log(`[CALCULATE] Tabela ativa: ${activeTable.name}, ${activeTable.prices.length} pre\xE7os`);
    let targetPrice = activeTable.prices.find((price) => price.kilometers === kilometers);
    let additionalKm = 0;
    let baseKm = kilometers;
    if (!targetPrice && kilometers > 50) {
      baseKm = Math.floor(kilometers / 10) * 10;
      additionalKm = kilometers - baseKm;
      console.log(`[CALCULATE] Dist\xE2ncia ${kilometers}km > 50km. Usando base ${baseKm}km + ${additionalKm}km adicional`);
      targetPrice = activeTable.prices.find((price) => price.kilometers === baseKm);
      if (!targetPrice && baseKm > 50) {
        baseKm = baseKm - 10;
        additionalKm = kilometers - baseKm;
        targetPrice = activeTable.prices.find((price) => price.kilometers === baseKm);
        console.log(`[CALCULATE] Base ${baseKm + 10}km n\xE3o encontrada. Tentando ${baseKm}km + ${additionalKm}km adicional`);
      }
    }
    if (!targetPrice) {
      const availableKm = activeTable.prices.map((p) => p.kilometers).sort((a, b) => a - b);
      console.log(`[CALCULATE] Pre\xE7o n\xE3o encontrado para ${kilometers}km. Dispon\xEDveis: ${availableKm.slice(0, 20).join(", ")}`);
      throw new Error(`Pre\xE7o n\xE3o encontrado para ${kilometers} km. Faixas dispon\xEDveis: ${availableKm.slice(0, 10).join(", ")}${availableKm.length > 10 ? "..." : ""}`);
    }
    console.log(`[CALCULATE] Pre\xE7o encontrado para ${baseKm}km:`, {
      kilometers: targetPrice.kilometers,
      truck: targetPrice.truckPrice,
      carreta22: targetPrice.carreta22Price,
      carreta27: targetPrice.carreta27Price,
      additionalKm
    });
    let pricePerKm;
    switch (vehicleType) {
      case "truck":
        pricePerKm = parseFloat(targetPrice.truckPrice || "0");
        break;
      case "carreta_22":
        pricePerKm = parseFloat(targetPrice.carreta22Price || "0");
        break;
      case "carreta_27":
        pricePerKm = parseFloat(targetPrice.carreta27Price || "0");
        break;
      default:
        throw new Error("Tipo de ve\xEDculo inv\xE1lido");
    }
    let totalValue;
    if (additionalKm > 0) {
      const additionalPrice = activeTable.prices.find((price) => price.kilometers === additionalKm);
      if (!additionalPrice) {
        throw new Error(`Pre\xE7o n\xE3o encontrado para ${additionalKm}km adicional na tabela`);
      }
      let additionalPricePerKm;
      switch (vehicleType) {
        case "truck":
          additionalPricePerKm = parseFloat(additionalPrice.truckPrice || "0");
          break;
        case "carreta_22":
          additionalPricePerKm = parseFloat(additionalPrice.carreta22Price || "0");
          break;
        case "carreta_27":
          additionalPricePerKm = parseFloat(additionalPrice.carreta27Price || "0");
          break;
        default:
          throw new Error("Tipo de ve\xEDculo inv\xE1lido");
      }
      const baseValue = baseKm * pricePerKm;
      const additionalValue = additionalKm * additionalPricePerKm;
      totalValue = baseValue + additionalValue;
      console.log(`[CALCULATE] Resultado: ${baseKm}km \xD7 R$${pricePerKm} + ${additionalKm}km \xD7 R$${additionalPricePerKm} = R$${baseValue} + R$${additionalValue} = R$${totalValue}`);
      return {
        pricePerKm: totalValue / kilometers,
        totalValue
      };
    } else {
      totalValue = kilometers * pricePerKm;
      console.log(`[CALCULATE] Resultado: ${kilometers}km \xD7 R$${pricePerKm} = R$${totalValue}`);
      return {
        pricePerKm,
        totalValue
      };
    }
  }
  // Supplier operations
  async getSuppliers() {
    return await db.select().from(suppliers).orderBy(suppliers.name);
  }
  async getSupplier(id) {
    const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, id));
    return supplier;
  }
  async createSupplier(data) {
    const [supplier] = await db.insert(suppliers).values(data).returning();
    return supplier;
  }
  async updateSupplier(id, data) {
    const [supplier] = await db.update(suppliers).set({ ...data, updatedAt: /* @__PURE__ */ new Date() }).where(eq(suppliers.id, id)).returning();
    return supplier;
  }
  async deleteSupplier(id) {
    await db.delete(suppliers).where(eq(suppliers.id, id));
  }
  // Expense operations
  async getExpenses(limit = 50, offset = 0, filters) {
    let query = db.select({
      id: expenses.id,
      supplierId: expenses.supplierId,
      description: expenses.description,
      amount: expenses.amount,
      category: expenses.category,
      expenseDate: expenses.expenseDate,
      paymentDate: expenses.paymentDate,
      status: expenses.status,
      invoiceNumber: expenses.invoiceNumber,
      notes: expenses.notes,
      createdAt: expenses.createdAt,
      updatedAt: expenses.updatedAt,
      supplier: {
        id: suppliers.id,
        name: suppliers.name,
        type: suppliers.type
      }
    }).from(expenses).leftJoin(suppliers, eq(expenses.supplierId, suppliers.id));
    const conditions = [];
    if (filters?.search) {
      conditions.push(
        or(
          ilike(expenses.description, `%${filters.search}%`),
          ilike(suppliers.name, `%${filters.search}%`)
        )
      );
    }
    if (filters?.category && filters.category !== "all") {
      conditions.push(eq(expenses.category, filters.category));
    }
    if (filters?.status && filters.status !== "all") {
      conditions.push(eq(expenses.status, filters.status));
    }
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    const expensesResult = await query.orderBy(desc(expenses.createdAt)).limit(limit).offset(offset);
    const [{ count: count2 }] = await db.select({ count: sql`count(*)` }).from(expenses).leftJoin(suppliers, eq(expenses.supplierId, suppliers.id)).where(conditions.length > 0 ? and(...conditions) : void 0);
    return {
      expenses: expensesResult,
      total: count2
    };
  }
  async getExpense(id) {
    const [expense] = await db.select({
      id: expenses.id,
      supplierId: expenses.supplierId,
      description: expenses.description,
      amount: expenses.amount,
      category: expenses.category,
      expenseDate: expenses.expenseDate,
      paymentDate: expenses.paymentDate,
      status: expenses.status,
      invoiceNumber: expenses.invoiceNumber,
      notes: expenses.notes,
      createdAt: expenses.createdAt,
      updatedAt: expenses.updatedAt,
      supplier: {
        id: suppliers.id,
        name: suppliers.name,
        type: suppliers.type
      }
    }).from(expenses).leftJoin(suppliers, eq(expenses.supplierId, suppliers.id)).where(eq(expenses.id, id));
    return expense;
  }
  async createExpense(data) {
    const [expense] = await db.insert(expenses).values(data).returning();
    return expense;
  }
  async updateExpense(id, data) {
    const [expense] = await db.update(expenses).set({ ...data, updatedAt: /* @__PURE__ */ new Date() }).where(eq(expenses.id, id)).returning();
    return expense;
  }
  async deleteExpense(id) {
    await db.delete(expenses).where(eq(expenses.id, id));
  }
  async getExpensesByDateRange(startDate, endDate) {
    return await db.select({
      id: expenses.id,
      supplierId: expenses.supplierId,
      description: expenses.description,
      amount: expenses.amount,
      category: expenses.category,
      expenseDate: expenses.expenseDate,
      paymentDate: expenses.paymentDate,
      status: expenses.status,
      invoiceNumber: expenses.invoiceNumber,
      notes: expenses.notes,
      createdAt: expenses.createdAt,
      updatedAt: expenses.updatedAt,
      supplier: {
        id: suppliers.id,
        name: suppliers.name,
        type: suppliers.type
      }
    }).from(expenses).leftJoin(suppliers, eq(expenses.supplierId, suppliers.id)).where(
      and(
        gte(expenses.expenseDate, startDate),
        lte(expenses.expenseDate, endDate)
      )
    ).orderBy(desc(expenses.expenseDate));
  }
  async approveExpense(id) {
    const [expense] = await db.update(expenses).set({ status: "approved", updatedAt: /* @__PURE__ */ new Date() }).where(eq(expenses.id, id)).returning();
    return expense;
  }
  async rejectExpense(id) {
    const [expense] = await db.update(expenses).set({ status: "rejected", updatedAt: /* @__PURE__ */ new Date() }).where(eq(expenses.id, id)).returning();
    return expense;
  }
  async getFinancialDataByDateRange(startDateStr, endDateStr) {
    console.log(`[FINANCIAL DATA] Querying from ${startDateStr} to ${endDateStr}`);
    const freightCheck = await db.execute(sql`
      SELECT COUNT(*) as count, status, approved_at 
      FROM freights 
      GROUP BY status, approved_at 
      ORDER BY approved_at DESC LIMIT 5
    `);
    const expenseCheck = await db.execute(sql`
      SELECT COUNT(*) as count, status, expense_date 
      FROM expenses 
      GROUP BY status, expense_date 
      ORDER BY expense_date DESC LIMIT 5
    `);
    console.log(`[FINANCIAL DATA] Freight check:`, freightCheck.rows);
    console.log(`[FINANCIAL DATA] Expense check:`, expenseCheck.rows);
    const [revenueResults, expenseResults] = await Promise.all([
      // Check revenue from orders and freights separately
      db.execute(sql`
        SELECT 
          TO_CHAR(approved_at, 'YYYY-MM') as month,
          SUM(COALESCE(total_value::numeric, 0)) as total_revenue
        FROM freights 
        WHERE status = 'approved' 
          AND approved_at IS NOT NULL
          AND DATE(approved_at) >= ${startDateStr}::date
          AND DATE(approved_at) <= ${endDateStr}::date
        GROUP BY TO_CHAR(approved_at, 'YYYY-MM')
        ORDER BY month
      `),
      db.execute(sql`
        SELECT 
          TO_CHAR(expense_date, 'YYYY-MM') as month,
          SUM(COALESCE(amount::numeric, 0)) as total_expenses
        FROM expenses 
        WHERE status = 'approved' 
          AND expense_date IS NOT NULL
          AND DATE(expense_date) >= ${startDateStr}::date
          AND DATE(expense_date) <= ${endDateStr}::date
        GROUP BY TO_CHAR(expense_date, 'YYYY-MM')
        ORDER BY month
      `)
    ]);
    console.log(`[FINANCIAL DATA] Revenue results:`, revenueResults.rows);
    console.log(`[FINANCIAL DATA] Expense results:`, expenseResults.rows);
    const revenueMap = /* @__PURE__ */ new Map();
    const expenseMap = /* @__PURE__ */ new Map();
    revenueResults.rows.forEach((row) => {
      const month = this.formatMonthName(row.month);
      revenueMap.set(month, parseFloat(row.total_revenue) || 0);
    });
    expenseResults.rows.forEach((row) => {
      const month = this.formatMonthName(row.month);
      expenseMap.set(month, parseFloat(row.total_expenses) || 0);
    });
    const months = this.generateMonthsBetweenDates(startDateStr, endDateStr);
    return months.map((month) => {
      const revenue = revenueMap.get(month) || 0;
      const expenses2 = expenseMap.get(month) || 0;
      const profit = revenue - expenses2;
      return {
        month,
        revenue,
        expenses: expenses2,
        profit
      };
    });
  }
  generateMonthsBetweenDates(startDateStr, endDateStr) {
    const months = [];
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    const current = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    const end = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
    while (current <= end) {
      const monthStr = current.toISOString().substring(0, 7);
      months.push(this.formatMonthName(monthStr));
      current.setMonth(current.getMonth() + 1);
    }
    return months;
  }
  async getFinancialDataByMonths(months) {
    const endDate = /* @__PURE__ */ new Date();
    const startDate = /* @__PURE__ */ new Date();
    startDate.setMonth(startDate.getMonth() - months);
    const startDateStr = startDate.toISOString().split("T")[0];
    const endDateStr = endDate.toISOString().split("T")[0];
    return this.getFinancialDataByDateRange(startDateStr, endDateStr);
  }
  formatMonthName(monthStr) {
    const [year, month] = monthStr.split("-");
    const date2 = new Date(parseInt(year), parseInt(month) - 1);
    return date2.toLocaleDateString("pt-BR", {
      month: "short",
      year: "numeric"
    });
  }
  // Keep the old implementation for backward compatibility
  async getFinancialDataByMonthsOld(months) {
    const endDate = /* @__PURE__ */ new Date();
    const startDate = /* @__PURE__ */ new Date();
    startDate.setMonth(startDate.getMonth() - months);
    const startDateStr = startDate.toISOString().split("T")[0];
    const endDateStr = endDate.toISOString().split("T")[0];
    const [revenueResults, expenseResults] = await Promise.all([
      db.execute(sql`
        WITH monthly_data AS (
          SELECT 
            TO_CHAR(delivery_date, 'YYYY-MM') as month,
            SUM(COALESCE(value::numeric, 0)) as revenue
          FROM orders 
          WHERE status = 'delivered' 
            AND delivery_date >= ${startDateStr}
            AND delivery_date <= ${endDateStr}
          GROUP BY TO_CHAR(delivery_date, 'YYYY-MM')
          
          UNION ALL
          
          SELECT 
            TO_CHAR(approved_at, 'YYYY-MM') as month,
            SUM(COALESCE(total_value::numeric, 0)) as revenue
          FROM freights 
          WHERE status = 'approved' 
            AND approved_at >= ${startDateStr}
            AND approved_at <= ${endDateStr}
          GROUP BY TO_CHAR(approved_at, 'YYYY-MM')
        )
        SELECT 
          month,
          SUM(revenue) as total_revenue
        FROM monthly_data
        GROUP BY month
        ORDER BY month
      `),
      db.execute(sql`
        SELECT 
          TO_CHAR(expense_date, 'YYYY-MM') as month,
          SUM(COALESCE(amount::numeric, 0)) as total_expenses
        FROM expenses 
        WHERE status = 'approved' 
          AND expense_date >= ${startDateStr}
          AND expense_date <= ${endDateStr}
        GROUP BY TO_CHAR(expense_date, 'YYYY-MM')
        ORDER BY month
      `)
    ]);
    const monthlyData = {};
    for (let i = 0; i < months; i++) {
      const date2 = /* @__PURE__ */ new Date();
      date2.setMonth(date2.getMonth() - i);
      const monthKey = date2.toISOString().substring(0, 7);
      monthlyData[monthKey] = {
        month: monthKey,
        revenue: 0,
        expenses: 0
      };
    }
    revenueResults.rows.forEach((row) => {
      if (monthlyData[row.month]) {
        monthlyData[row.month].revenue = parseFloat(row.total_revenue) || 0;
      }
    });
    expenseResults.rows.forEach((row) => {
      if (monthlyData[row.month]) {
        monthlyData[row.month].expenses = parseFloat(row.total_expenses) || 0;
      }
    });
    return Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month)).map((item) => ({
      month: (/* @__PURE__ */ new Date(item.month + "-01")).toLocaleDateString("pt-BR", { month: "short", year: "numeric" }),
      revenue: item.revenue,
      expenses: item.expenses,
      profit: item.revenue - item.expenses
    }));
  }
  // Admin user operations (in-memory storage)
  async getAllAdminUsers() {
    return adminUsers;
  }
  async getAdminUserByUsername(username) {
    return adminUsers.find((user) => user.username === username);
  }
  async createAdminUser(userData) {
    const newUser = {
      id: Date.now().toString(),
      username: userData.username,
      password: userData.password,
      // In production, hash this
      role: userData.role,
      isActive: userData.isActive || "true",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    adminUsers.push(newUser);
    return newUser;
  }
  async updateAdminUserStatus(id, isActive) {
    const userIndex = adminUsers.findIndex((user) => user.id === id);
    if (userIndex === -1) {
      throw new Error("User not found");
    }
    adminUsers[userIndex].isActive = isActive;
    return adminUsers[userIndex];
  }
  async deleteAdminUser(id) {
    const userIndex = adminUsers.findIndex((user) => user.id === id);
    if (userIndex === -1) {
      throw new Error("User not found");
    }
    adminUsers.splice(userIndex, 1);
  }
};
var storage = new DatabaseStorage();

// server/replitAuth.ts
import * as client from "openid-client";
import { Strategy } from "openid-client/passport";
import passport from "passport";
import session from "express-session";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
if (!process.env.REPLIT_DOMAINS) {
  throw new Error("Environment variable REPLIT_DOMAINS not provided");
}
var getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID
    );
  },
  { maxAge: 3600 * 1e3 }
);
function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1e3;
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions"
  });
  return session({
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      maxAge: sessionTtl
    }
  });
}
function updateUserSession(user, tokens) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}
async function upsertUser(claims) {
  await storage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"]
  });
}
async function setupAuth(app2) {
  app2.set("trust proxy", 1);
  app2.use(getSession());
  app2.use(passport.initialize());
  app2.use(passport.session());
  const config = await getOidcConfig();
  const verify = async (tokens, verified) => {
    const user = {};
    updateUserSession(user, tokens);
    await upsertUser(tokens.claims());
    verified(null, user);
  };
  for (const domain of process.env.REPLIT_DOMAINS.split(",")) {
    const strategy = new Strategy(
      {
        name: `replitauth:${domain}`,
        config,
        scope: "openid email profile offline_access",
        callbackURL: `https://${domain}/api/callback`
      },
      verify
    );
    passport.use(strategy);
  }
  passport.serializeUser((user, cb) => cb(null, user));
  passport.deserializeUser((user, cb) => cb(null, user));
  app2.get("/api/login", (req, res, next) => {
    passport.authenticate(`replitauth:${req.hostname}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"]
    })(req, res, next);
  });
  app2.get("/api/callback", (req, res, next) => {
    passport.authenticate(`replitauth:${req.hostname}`, {
      successReturnToOrRedirect: "/",
      failureRedirect: "/api/login"
    })(req, res, next);
  });
  app2.get("/api/logout", (req, res) => {
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID,
          post_logout_redirect_uri: `${req.protocol}://${req.hostname}`
        }).href
      );
    });
  });
}
var isAuthenticated = async (req, res, next) => {
  const user = req.user;
  if (!req.isAuthenticated() || !user.expires_at) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const now = Math.floor(Date.now() / 1e3);
  if (now <= user.expires_at) {
    return next();
  }
  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
  try {
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    return next();
  } catch (error) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
};

// server/services/excelService.ts
import ExcelJS from "exceljs";
var ExcelService = class {
  async parseExcelFile(buffer, type) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      throw new Error("No worksheet found in Excel file");
    }
    const results = [];
    const headers = [];
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
      headers[colNumber] = String(cell.value).toLowerCase().trim();
    });
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const rowData = {};
      row.eachCell((cell, colNumber) => {
        const header = headers[colNumber];
        if (header) {
          rowData[header] = cell.value;
        }
      });
      if (Object.keys(rowData).length > 0) {
        const normalizedData = this.normalizeDataByType(rowData, type);
        results.push(normalizedData);
      }
    }
    return results;
  }
  async generateTemplate(type) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Template");
    let headers = [];
    let sampleData = {};
    switch (type) {
      case "customers":
        headers = ["nome", "documento", "email", "telefone", "endereco", "cidade", "estado", "cep"];
        sampleData = {
          nome: "Empresa ABC Ltda",
          documento: "12.345.678/0001-90",
          email: "contato@empresaabc.com",
          telefone: "(11) 9999-9999",
          endereco: "Rua das Flores, 123",
          cidade: "S\xE3o Paulo",
          estado: "SP",
          cep: "01234-567"
        };
        break;
      case "drivers":
        headers = ["nome", "documento", "cnh", "categoria_cnh", "telefone", "email", "endereco", "cidade", "estado"];
        sampleData = {
          nome: "Jo\xE3o Silva",
          documento: "123.456.789-00",
          cnh: "12345678901",
          categoria_cnh: "D",
          telefone: "(11) 9999-9999",
          email: "joao@email.com",
          endereco: "Rua dos Motoristas, 456",
          cidade: "S\xE3o Paulo",
          estado: "SP"
        };
        break;
      case "vehicles":
        headers = ["placa", "modelo", "marca", "ano", "capacidade", "combustivel"];
        sampleData = {
          placa: "ABC-1234",
          modelo: "Cargo",
          marca: "Ford",
          ano: 2020,
          capacidade: 5e3,
          combustivel: "Diesel"
        };
        break;
      case "orders":
        headers = [
          "cliente_id",
          "motorista_id",
          "veiculo_id",
          "origem",
          "cidade_origem",
          "estado_origem",
          "destino",
          "cidade_destino",
          "estado_destino",
          "distancia",
          "valor",
          "situacao",
          "data_coleta",
          "data_entrega",
          "observacoes"
        ];
        sampleData = {
          cliente_id: 1,
          motorista_id: 1,
          veiculo_id: 1,
          origem: "Rua A, 123",
          cidade_origem: "S\xE3o Paulo",
          estado_origem: "SP",
          destino: "Rua B, 456",
          cidade_destino: "Rio de Janeiro",
          estado_destino: "RJ",
          distancia: 450.5,
          valor: 2500,
          situacao: "pending",
          data_coleta: "2024-12-01",
          data_entrega: "2024-12-02",
          observacoes: "Entrega urgente"
        };
        break;
      case "expenses":
        headers = ["fornecedor_id", "descricao", "valor", "categoria", "data_despesa", "data_pagamento", "numero_nf", "observacoes"];
        sampleData = {
          fornecedor_id: 1,
          descricao: "Abastecimento caminh\xE3o",
          valor: 500,
          categoria: "combustivel",
          data_despesa: "2024-12-01",
          data_pagamento: "2024-12-05",
          numero_nf: "000123",
          observacoes: "Posto Shell"
        };
        break;
    }
    worksheet.addRow(headers);
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "1976D2" }
    };
    headerRow.font = { color: { argb: "FFFFFF" }, bold: true };
    const sampleRow = headers.map((header) => sampleData[header] || "");
    worksheet.addRow(sampleRow);
    worksheet.columns.forEach((column) => {
      column.width = 15;
    });
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
  async exportData(type, data) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Dados");
    if (data.length === 0) {
      worksheet.addRow(["Nenhum dado encontrado"]);
      const buffer2 = await workbook.xlsx.writeBuffer();
      return Buffer.from(buffer2);
    }
    let headers = [];
    switch (type) {
      case "customers":
        headers = ["ID", "Nome", "Documento", "Email", "Telefone", "Cidade", "Estado", "Criado em"];
        data.forEach((item) => {
          worksheet.addRow([
            item.id,
            item.name,
            item.document,
            item.email,
            item.phone,
            item.city,
            item.state,
            item.createdAt
          ]);
        });
        break;
      case "drivers":
        headers = ["ID", "Nome", "Documento", "CNH", "Categoria", "Telefone", "Email", "Cidade", "Estado", "Criado em"];
        data.forEach((item) => {
          worksheet.addRow([
            item.id,
            item.name,
            item.document,
            item.licenseNumber,
            item.licenseCategory,
            item.phone,
            item.email,
            item.city,
            item.state,
            item.createdAt
          ]);
        });
        break;
      case "vehicles":
        headers = ["ID", "Placa", "Modelo", "Marca", "Ano", "Capacidade", "Combust\xEDvel", "Criado em"];
        data.forEach((item) => {
          worksheet.addRow([
            item.id,
            item.licensePlate,
            item.model,
            item.brand,
            item.year,
            item.capacity,
            item.fuelType,
            item.createdAt
          ]);
        });
        break;
      case "orders":
        headers = ["ID", "N\xFAmero", "Cliente", "Motorista", "Ve\xEDculo", "Origem", "Destino", "Status", "Valor", "Criado em"];
        data.forEach((item) => {
          worksheet.addRow([
            item.id,
            item.orderNumber,
            item.customer?.name || "",
            item.driver?.name || "",
            item.vehicle?.licensePlate || "",
            `${item.originCity}, ${item.originState}`,
            `${item.destinationCity}, ${item.destinationState}`,
            item.status,
            item.value,
            item.createdAt
          ]);
        });
        break;
      case "freights":
        headers = ["ID", "N\xFAmero", "Motorista", "Ve\xEDculo", "Tipo", "Origem", "Destino", "Km", "Pre\xE7o/Km", "Valor Total", "Status", "Data", "Aprovado em"];
        data.forEach((item) => {
          worksheet.addRow([
            item.id,
            item.freightNumber,
            item.driver?.name || "",
            item.vehicle?.licensePlate || "",
            item.vehicleType,
            item.origin,
            item.destination,
            item.kilometers,
            `R$ ${item.pricePerKm}`,
            `R$ ${item.totalValue}`,
            item.status === "pending" ? "Pendente" : item.status === "approved" ? "Aprovado" : "Rejeitado",
            item.freightDate,
            item.approvedAt || ""
          ]);
        });
        break;
      case "deliveries":
        headers = ["Tipo", "N\xFAmero", "Origem", "Destino", "Motorista", "Ve\xEDculo", "Valor", "Data", "Status"];
        data.forEach((item) => {
          worksheet.addRow([
            item.tipo,
            item.numero,
            item.origem,
            item.destino,
            item.motorista,
            item.veiculo,
            item.valor,
            item.data,
            item.status
          ]);
        });
        break;
      case "expenses":
        headers = ["ID", "Fornecedor", "Descri\xE7\xE3o", "Valor", "Categoria", "Data da Despesa", "Data de Pagamento", "Status", "N\xFAmero NF", "Observa\xE7\xF5es", "Criado em"];
        data.forEach((item) => {
          worksheet.addRow([
            item.id,
            item.supplier?.name || "N/A",
            item.description,
            `R$ ${item.amount}`,
            item.category,
            item.expenseDate ? new Date(item.expenseDate).toLocaleDateString("pt-BR") : "",
            item.paymentDate ? new Date(item.paymentDate).toLocaleDateString("pt-BR") : "",
            item.status === "pending" ? "Pendente" : item.status === "approved" ? "Aprovada" : item.status === "rejected" ? "Rejeitada" : item.status === "paid" ? "Pago" : "Atrasado",
            item.invoiceNumber || "",
            item.notes || "",
            new Date(item.createdAt).toLocaleDateString("pt-BR")
          ]);
        });
        break;
    }
    worksheet.insertRow(1, headers);
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "1976D2" }
    };
    headerRow.font = { color: { argb: "FFFFFF" }, bold: true };
    worksheet.columns.forEach((column) => {
      column.width = 15;
    });
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
  normalizeDataByType(data, type) {
    switch (type) {
      case "customers":
        return {
          name: data.nome || data.name || data.cliente,
          document: data.documento || data.document || data.cpf_cnpj,
          email: data.email || data.e_mail,
          phone: data.telefone || data.phone || data.fone,
          address: data.endereco || data.address,
          city: data.cidade || data.city,
          state: data.estado || data.state || data.uf,
          zipCode: data.cep || data.zipcode || data.zip_code
        };
      case "drivers":
        return {
          name: data.nome || data.name || data.motorista,
          document: data.documento || data.document || data.cpf,
          licenseNumber: data.cnh || data.licensenumber || data.license_number,
          licenseCategory: data.categoria_cnh || data.licensecategory || data.license_category,
          phone: data.telefone || data.phone || data.fone,
          email: data.email || data.e_mail,
          address: data.endereco || data.address,
          city: data.cidade || data.city,
          state: data.estado || data.state || data.uf
        };
      case "vehicles":
        return {
          licensePlate: data.placa || data.licenseplate || data.license_plate,
          model: data.modelo || data.model,
          brand: data.marca || data.brand,
          year: data.ano ? parseInt(data.ano) : data.year ? parseInt(data.year) : void 0,
          capacity: data.capacidade ? parseFloat(data.capacidade) : data.capacity ? parseFloat(data.capacity) : void 0,
          fuelType: data.combustivel || data.fueltype || data.fuel_type
        };
      case "orders":
        return {
          customerId: data.cliente_id ? parseInt(data.cliente_id) : data.customerid ? parseInt(data.customerid) : void 0,
          driverId: data.motorista_id ? parseInt(data.motorista_id) : data.driverid ? parseInt(data.driverid) : void 0,
          vehicleId: data.veiculo_id ? parseInt(data.veiculo_id) : data.vehicleid ? parseInt(data.vehicleid) : void 0,
          originAddress: data.origem || data.originaddress || data.origin_address,
          originCity: data.cidade_origem || data.origincity || data.origin_city,
          originState: data.estado_origem || data.originstate || data.origin_state,
          destinationAddress: data.destino || data.destinationaddress || data.destination_address,
          destinationCity: data.cidade_destino || data.destinationcity || data.destination_city,
          destinationState: data.estado_destino || data.destinationstate || data.destination_state,
          distance: data.distancia ? parseFloat(data.distancia) : data.distance ? parseFloat(data.distance) : void 0,
          value: data.valor ? parseFloat(data.valor) : data.value ? parseFloat(data.value) : void 0,
          status: data.situacao || data.status || "pending",
          pickupDate: data.data_coleta || data.pickupdate || data.pickup_date,
          deliveryDate: data.data_entrega || data.deliverydate || data.delivery_date,
          notes: data.observacoes || data.notes || data.obs
        };
      case "expenses":
        return {
          supplierId: data.fornecedor_id ? parseInt(data.fornecedor_id) : data.supplierid ? parseInt(data.supplierid) : void 0,
          description: data.descricao || data.description,
          amount: data.valor ? parseFloat(data.valor) : data.amount ? parseFloat(data.amount) : void 0,
          category: data.categoria || data.category || "outros",
          expenseDate: data.data_despesa || data.expensedate || data.expense_date,
          paymentDate: data.data_pagamento || data.paymentdate || data.payment_date,
          invoiceNumber: data.numero_nf || data.invoicenumber || data.invoice_number,
          notes: data.observacoes || data.notes || data.obs
        };
      default:
        return data;
    }
  }
  async parseFreightPricesFile(buffer) {
    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);
      const worksheet = workbook.getWorksheet(1);
      if (!worksheet) {
        throw new Error("Nenhuma planilha encontrada no arquivo Excel");
      }
      const results = [];
      let headerRowNumber = 1;
      let headerRow = worksheet.getRow(headerRowNumber);
      for (let i = 1; i <= 5; i++) {
        const testRow = worksheet.getRow(i);
        const firstCell = testRow.getCell(1).value;
        if (firstCell && (String(firstCell).toLowerCase().includes("faixa") || String(firstCell).toLowerCase().includes("km") || String(firstCell).toLowerCase().includes("distancia"))) {
          headerRowNumber = i;
          headerRow = testRow;
          break;
        }
      }
      const startRow = headerRowNumber + 1;
      const maxRows = worksheet.rowCount || 1e3;
      for (let rowNumber = startRow; rowNumber <= maxRows; rowNumber++) {
        const row = worksheet.getRow(rowNumber);
        const firstCellValue = row.getCell(1).value;
        if (!firstCellValue) continue;
        const kilometers = this.parseNumericValue(firstCellValue);
        if (!kilometers || kilometers <= 0) continue;
        const col2 = this.parseNumericValue(row.getCell(2).value);
        const col3 = this.parseNumericValue(row.getCell(3).value);
        const col4 = this.parseNumericValue(row.getCell(4).value);
        if (col2 || col3 || col4) {
          results.push({
            kilometers,
            truckPrice: col2 || null,
            carreta22Price: col3 || null,
            carreta27Price: col4 || null
          });
        }
      }
      if (results.length === 0) {
        throw new Error("Nenhum dado v\xE1lido encontrado no arquivo. Verifique se as colunas est\xE3o no formato: Faixa(km), Truck, Carreta22, Carreta27");
      }
      return results;
    } catch (error) {
      console.error("Error parsing Excel file:", error);
      const errorMessage = error instanceof Error ? error.message : "Erro desconhecido";
      throw new Error(`Erro ao processar arquivo Excel: ${errorMessage}`);
    }
  }
  parseNumericValue(value) {
    if (value === null || value === void 0 || value === "") return null;
    if (typeof value === "number") {
      return isNaN(value) ? null : value;
    }
    let stringValue = String(value).trim();
    if (stringValue === "") return null;
    stringValue = stringValue.replace(/R\$\s*/gi, "").replace(/USD\s*/gi, "").replace(/\s+/g, "").replace(/[^\d,.-]/g, "");
    if (stringValue.includes(",") && stringValue.includes(".")) {
      const lastCommaIndex = stringValue.lastIndexOf(",");
      const lastDotIndex = stringValue.lastIndexOf(".");
      if (lastCommaIndex > lastDotIndex) {
        stringValue = stringValue.replace(/\./g, "").replace(",", ".");
      } else {
        stringValue = stringValue.replace(/,/g, "");
      }
    } else if (stringValue.includes(",")) {
      const commaIndex = stringValue.lastIndexOf(",");
      const afterComma = stringValue.substring(commaIndex + 1);
      if (afterComma.length === 2) {
        stringValue = stringValue.replace(",", ".");
      } else {
        stringValue = stringValue.replace(/,/g, "");
      }
    }
    const numericValue = parseFloat(stringValue);
    return isNaN(numericValue) ? null : numericValue;
  }
};

// server/services/fileService.ts
import * as csv from "csv-parse";
var FileService = class {
  isValidFile(file) {
    const allowedMimeTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "text/csv",
      "application/csv"
    ];
    const allowedExtensions = [".xlsx", ".xls", ".csv"];
    const extension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf("."));
    return allowedMimeTypes.includes(file.mimetype) || allowedExtensions.includes(extension);
  }
  async parseCSVFile(buffer, type) {
    return new Promise((resolve, reject) => {
      const results = [];
      const parser = csv.parse({
        columns: true,
        skip_empty_lines: true,
        trim: true
      });
      parser.on("data", (data) => {
        const normalizedData = this.normalizeDataByType(data, type);
        results.push(normalizedData);
      });
      parser.on("error", (error) => {
        reject(error);
      });
      parser.on("end", () => {
        resolve(results);
      });
      parser.write(buffer);
      parser.end();
    });
  }
  normalizeDataByType(data, type) {
    switch (type) {
      case "customers":
        return {
          name: data.name || data.nome || data.cliente,
          document: data.document || data.documento || data.cpf_cnpj,
          email: data.email || data.e_mail,
          phone: data.phone || data.telefone || data.fone,
          address: data.address || data.endereco,
          city: data.city || data.cidade,
          state: data.state || data.estado || data.uf,
          zipCode: data.zipCode || data.cep || data.zip_code
        };
      case "drivers":
        return {
          name: data.name || data.nome || data.motorista,
          document: data.document || data.documento || data.cpf,
          licenseNumber: data.licenseNumber || data.cnh || data.license_number,
          licenseCategory: data.licenseCategory || data.categoria_cnh || data.license_category,
          phone: data.phone || data.telefone || data.fone,
          email: data.email || data.e_mail,
          address: data.address || data.endereco,
          city: data.city || data.cidade,
          state: data.state || data.estado || data.uf
        };
      case "vehicles":
        return {
          licensePlate: data.licensePlate || data.placa || data.license_plate,
          model: data.model || data.modelo,
          brand: data.brand || data.marca,
          year: data.year ? parseInt(data.year) : data.ano ? parseInt(data.ano) : void 0,
          capacity: data.capacity ? parseFloat(data.capacity) : data.capacidade ? parseFloat(data.capacidade) : void 0,
          fuelType: data.fuelType || data.combustivel || data.fuel_type
        };
      case "orders":
        return {
          customerId: data.customerId ? parseInt(data.customerId) : data.cliente_id ? parseInt(data.cliente_id) : void 0,
          driverId: data.driverId ? parseInt(data.driverId) : data.motorista_id ? parseInt(data.motorista_id) : void 0,
          vehicleId: data.vehicleId ? parseInt(data.vehicleId) : data.veiculo_id ? parseInt(data.veiculo_id) : void 0,
          originAddress: data.originAddress || data.origem || data.origin_address,
          originCity: data.originCity || data.cidade_origem || data.origin_city,
          originState: data.originState || data.estado_origem || data.origin_state,
          destinationAddress: data.destinationAddress || data.destino || data.destination_address,
          destinationCity: data.destinationCity || data.cidade_destino || data.destination_city,
          destinationState: data.destinationState || data.estado_destino || data.destination_state,
          distance: data.distance ? parseFloat(data.distance) : data.distancia ? parseFloat(data.distancia) : void 0,
          value: data.value ? parseFloat(data.value) : data.valor ? parseFloat(data.valor) : void 0,
          status: data.status || data.situacao || "pending",
          pickupDate: data.pickupDate || data.data_coleta || data.pickup_date,
          deliveryDate: data.deliveryDate || data.data_entrega || data.delivery_date,
          notes: data.notes || data.observacoes || data.obs
        };
      default:
        return data;
    }
  }
};

// server/routes.ts
var upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
  // 10MB limit
});
async function registerRoutes(app2) {
  await setupAuth(app2);
  app2.get("/api/auth/user", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
  app2.get("/api/dashboard/kpis", isAuthenticated, async (req, res) => {
    try {
      const kpis = await storage.getDashboardKPIs();
      res.json(kpis);
    } catch (error) {
      console.error("Error fetching KPIs:", error);
      res.status(500).json({ message: "Failed to fetch dashboard KPIs" });
    }
  });
  app2.get("/api/customers", isAuthenticated, async (req, res) => {
    try {
      const { search } = req.query;
      let customers2;
      if (search) {
        customers2 = await storage.searchCustomers(search);
      } else {
        customers2 = await storage.getCustomers();
      }
      res.json(customers2);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });
  app2.get("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const customer = await storage.getCustomer(id);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      res.json(customer);
    } catch (error) {
      console.error("Error fetching customer:", error);
      res.status(500).json({ message: "Failed to fetch customer" });
    }
  });
  app2.post("/api/customers", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(validatedData);
      res.status(201).json(customer);
    } catch (error) {
      console.error("Error creating customer:", error);
      res.status(400).json({ message: "Invalid customer data" });
    }
  });
  app2.put("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertCustomerSchema.partial().parse(req.body);
      const customer = await storage.updateCustomer(id, validatedData);
      res.json(customer);
    } catch (error) {
      console.error("Error updating customer:", error);
      res.status(400).json({ message: "Invalid customer data" });
    }
  });
  app2.delete("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCustomer(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting customer:", error);
      res.status(500).json({ message: "Failed to delete customer" });
    }
  });
  app2.get("/api/drivers", isAuthenticated, async (req, res) => {
    try {
      const { search } = req.query;
      let drivers2;
      if (search) {
        drivers2 = await storage.searchDrivers(search);
      } else {
        drivers2 = await storage.getDrivers();
      }
      res.json(drivers2);
    } catch (error) {
      console.error("Error fetching drivers:", error);
      res.status(500).json({ message: "Failed to fetch drivers" });
    }
  });
  app2.post("/api/drivers", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertDriverSchema.parse(req.body);
      const driver = await storage.createDriver(validatedData);
      res.status(201).json(driver);
    } catch (error) {
      console.error("Error creating driver:", error);
      res.status(400).json({ message: "Invalid driver data" });
    }
  });
  app2.put("/api/drivers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertDriverSchema.partial().parse(req.body);
      const driver = await storage.updateDriver(id, validatedData);
      res.json(driver);
    } catch (error) {
      console.error("Error updating driver:", error);
      res.status(400).json({ message: "Invalid driver data" });
    }
  });
  app2.get("/api/vehicles", isAuthenticated, async (req, res) => {
    try {
      const { search } = req.query;
      let vehicles2;
      if (search) {
        vehicles2 = await storage.searchVehicles(search);
      } else {
        vehicles2 = await storage.getVehicles();
      }
      res.json(vehicles2);
    } catch (error) {
      console.error("Error fetching vehicles:", error);
      res.status(500).json({ message: "Failed to fetch vehicles" });
    }
  });
  app2.post("/api/vehicles", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertVehicleSchema.parse(req.body);
      const vehicle = await storage.createVehicle(validatedData);
      res.status(201).json(vehicle);
    } catch (error) {
      console.error("Error creating vehicle:", error);
      res.status(400).json({ message: "Invalid vehicle data" });
    }
  });
  app2.get("/api/orders", isAuthenticated, async (req, res) => {
    try {
      const { page = "1", limit = "50", search, status } = req.query;
      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const offset = (pageNum - 1) * limitNum;
      let result;
      if (search) {
        const orders2 = await storage.searchOrders(search);
        result = { orders: orders2, total: orders2.length };
      } else if (status) {
        const orders2 = await storage.getOrdersByStatus(status);
        result = { orders: orders2, total: orders2.length };
      } else {
        result = await storage.getOrders(limitNum, offset);
      }
      res.json(result);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });
  app2.get("/api/orders/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const order = await storage.getOrder(id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Error fetching order:", error);
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });
  app2.post("/api/orders", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(validatedData);
      res.status(201).json(order);
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(400).json({ message: "Invalid order data" });
    }
  });
  app2.put("/api/orders/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertOrderSchema.partial().parse(req.body);
      const order = await storage.updateOrder(id, validatedData);
      res.json(order);
    } catch (error) {
      console.error("Error updating order:", error);
      res.status(400).json({ message: "Invalid order data" });
    }
  });
  app2.get("/api/routes", isAuthenticated, async (req, res) => {
    try {
      const routes2 = await storage.getRoutes();
      res.json(routes2);
    } catch (error) {
      console.error("Error fetching routes:", error);
      res.status(500).json({ message: "Failed to fetch routes" });
    }
  });
  app2.post("/api/routes", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertRouteSchema.parse(req.body);
      const route = await storage.createRoute(validatedData);
      res.status(201).json(route);
    } catch (error) {
      console.error("Error creating route:", error);
      res.status(400).json({ message: "Invalid route data" });
    }
  });
  app2.get("/api/tracking/:orderId", isAuthenticated, async (req, res) => {
    try {
      const orderId = parseInt(req.params.orderId);
      const events = await storage.getTrackingEvents(orderId);
      res.json(events);
    } catch (error) {
      console.error("Error fetching tracking events:", error);
      res.status(500).json({ message: "Failed to fetch tracking events" });
    }
  });
  app2.post("/api/tracking", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertTrackingEventSchema.parse(req.body);
      const event = await storage.createTrackingEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating tracking event:", error);
      res.status(400).json({ message: "Invalid tracking event data" });
    }
  });
  app2.post("/api/import/:type", isAuthenticated, upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      const { type } = req.params;
      const fileService = new FileService();
      const excelService = new ExcelService();
      if (!fileService.isValidFile(req.file)) {
        return res.status(400).json({ message: "Invalid file type. Only .xlsx and .csv files are allowed." });
      }
      let data;
      let result;
      if (req.file.mimetype.includes("excel") || req.file.mimetype.includes("spreadsheet")) {
        data = await excelService.parseExcelFile(req.file.buffer, type);
      } else {
        data = await fileService.parseCSVFile(req.file.buffer, type);
      }
      switch (type) {
        case "customers":
          const validatedCustomers = data.map((item) => insertCustomerSchema.parse(item));
          result = await storage.createCustomersBulk(validatedCustomers);
          break;
        case "drivers":
          const validatedDrivers = data.map((item) => insertDriverSchema.parse(item));
          result = await storage.createDriversBulk(validatedDrivers);
          break;
        case "vehicles":
          const validatedVehicles = data.map((item) => insertVehicleSchema.parse(item));
          result = await storage.createVehiclesBulk(validatedVehicles);
          break;
        case "orders":
          const validatedOrders = data.map((item) => insertOrderSchema.parse(item));
          result = await storage.createOrdersBulk(validatedOrders);
          break;
        default:
          return res.status(400).json({ message: "Invalid import type" });
      }
      res.json({
        message: `Successfully imported ${result.length} ${type}`,
        imported: result.length,
        data: result
      });
    } catch (error) {
      console.error("Error importing data:", error);
      res.status(400).json({ message: "Failed to import data. Please check your file format." });
    }
  });
  app2.get("/api/templates/:type", isAuthenticated, async (req, res) => {
    try {
      const { type } = req.params;
      const excelService = new ExcelService();
      const buffer = await excelService.generateTemplate(type);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="${type}_template.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Error generating template:", error);
      res.status(500).json({ message: "Failed to generate template" });
    }
  });
  app2.get("/api/export/freight-reports", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, status } = req.query;
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }
      const freights2 = await storage.getFreightsByDateRange(
        startDate,
        endDate,
        status || void 0
      );
      const excelService = new ExcelService();
      const buffer = await excelService.exportData("freights", freights2);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="relatorio_fretes_${startDate}_${endDate}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting freight reports:", error);
      res.status(500).json({ message: "Failed to export freight reports" });
    }
  });
  app2.get("/api/export/delivery-reports", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }
      const approvedFreights = await storage.getFreightsByDateRange(
        startDate,
        endDate,
        "approved"
      );
      const { orders: orders2 } = await storage.getOrders(1e3, 0);
      const deliveredOrders = orders2.filter(
        (order) => order.status === "delivered" && order.updatedAt && order.updatedAt >= new Date(startDate) && order.updatedAt <= new Date(endDate)
      );
      const deliveryData = [
        ...approvedFreights.map((freight) => ({
          tipo: "Frete",
          numero: freight.freightNumber,
          origem: freight.origin,
          destino: freight.destination,
          motorista: freight.driver?.name || "N/A",
          veiculo: freight.vehicle?.licensePlate || "N/A",
          valor: `R$ ${freight.totalValue}`,
          data: freight.approvedAt || freight.freightDate,
          status: "Aprovado/Entregue"
        })),
        ...deliveredOrders.map((order) => ({
          tipo: "Pedido",
          numero: order.orderNumber,
          origem: order.pickupAddress || "N/A",
          destino: order.deliveryAddress || "N/A",
          motorista: order.driver?.name || "N/A",
          veiculo: order.vehicle?.licensePlate || "N/A",
          valor: order.totalAmount ? `R$ ${order.totalAmount}` : "N/A",
          data: order.updatedAt,
          status: "Entregue"
        }))
      ];
      const excelService = new ExcelService();
      const buffer = await excelService.exportData("deliveries", deliveryData);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="relatorio_entregas_${startDate}_${endDate}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting delivery reports:", error);
      res.status(500).json({ message: "Failed to export delivery reports" });
    }
  });
  app2.get("/api/export/:type", isAuthenticated, async (req, res) => {
    try {
      const { type } = req.params;
      const excelService = new ExcelService();
      let data;
      switch (type) {
        case "customers":
          data = await storage.getCustomers();
          break;
        case "drivers":
          data = await storage.getDrivers();
          break;
        case "vehicles":
          data = await storage.getVehicles();
          break;
        case "orders":
          const { orders: orders2 } = await storage.getOrders(1e3, 0);
          data = orders2;
          break;
        case "freights":
          const { freights: freights2 } = await storage.getFreights(1e3, 0);
          data = freights2;
          break;
        case "expenses":
          const { expenses: expenses2 } = await storage.getExpenses(1e3, 0);
          data = expenses2;
          break;
        default:
          return res.status(400).json({ message: "Invalid export type" });
      }
      const buffer = await excelService.exportData(type, data);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="${type}_export.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting data:", error);
      res.status(500).json({ message: "Failed to export data" });
    }
  });
  app2.get("/api/freight-price-tables", isAuthenticated, async (req, res) => {
    try {
      const tables = await storage.getFreightPriceTables();
      res.json(tables);
    } catch (error) {
      console.error("Error fetching freight price tables:", error);
      res.status(500).json({ message: "Failed to fetch freight price tables" });
    }
  });
  app2.get("/api/freight-price-tables/active", isAuthenticated, async (req, res) => {
    try {
      const activeTable = await storage.getActiveFreightPriceTable();
      res.json(activeTable);
    } catch (error) {
      console.error("Error fetching active freight price table:", error);
      res.status(500).json({ message: "Failed to fetch active freight price table" });
    }
  });
  app2.post("/api/freight-price-tables", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertFreightPriceTableSchema.parse(req.body);
      const table = await storage.createFreightPriceTable(validatedData);
      res.status(201).json(table);
    } catch (error) {
      console.error("Error creating freight price table:", error);
      res.status(500).json({ message: "Failed to create freight price table" });
    }
  });
  app2.post("/api/freight-price-tables/:id/activate", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.activateFreightPriceTable(id);
      res.json({ message: "Freight price table activated successfully" });
    } catch (error) {
      console.error("Error activating freight price table:", error);
      res.status(500).json({ message: "Failed to activate freight price table" });
    }
  });
  app2.post("/api/freight-price-tables/:id/import", isAuthenticated, upload.single("file"), async (req, res) => {
    try {
      const tableId = parseInt(req.params.id);
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      const excelService = new ExcelService();
      const fileService = new FileService();
      let pricesData = [];
      if (req.file.mimetype.includes("excel") || req.file.mimetype.includes("spreadsheet") || req.file.originalname.endsWith(".xlsx") || req.file.originalname.endsWith(".xls")) {
        pricesData = await excelService.parseFreightPricesFile(req.file.buffer);
      } else {
        return res.status(400).json({ message: "Unsupported file format. Please upload Excel files (.xlsx or .xls)" });
      }
      const prices = await storage.importFreightPrices(tableId, pricesData);
      res.json({
        message: `${prices.length} pre\xE7os importados com sucesso`,
        imported: prices.length
      });
    } catch (error) {
      console.error("Error importing freight prices:", error);
      res.status(500).json({ message: "Failed to import freight prices: " + error });
    }
  });
  app2.delete("/api/freight-price-tables/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { adminPassword } = req.body;
      const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      await storage.deleteFreightPriceTable(id);
      res.json({ message: "Tabela de pre\xE7os exclu\xEDda com sucesso" });
    } catch (error) {
      console.error("Error deleting freight price table:", error);
      res.status(500).json({ message: "Failed to delete freight price table" });
    }
  });
  app2.post("/api/freight/calculate", isAuthenticated, async (req, res) => {
    try {
      const { kilometers, vehicleType } = req.body;
      if (!kilometers || !vehicleType) {
        return res.status(400).json({ message: "Kilometers and vehicle type are required" });
      }
      const calculation = await storage.calculateFreightPrice(kilometers, vehicleType);
      res.json(calculation);
    } catch (error) {
      console.error("Error calculating freight price:", error);
      res.status(500).json({ message: "Failed to calculate freight price: " + error });
    }
  });
  app2.get("/api/freights", isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 50;
      const offset = parseInt(req.query.offset) || 0;
      const result = await storage.getFreights(limit, offset);
      res.json(result);
    } catch (error) {
      console.error("Error fetching freights:", error);
      res.status(500).json({ message: "Failed to fetch freights" });
    }
  });
  app2.get("/api/freights/reports", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, status } = req.query;
      console.log(`[FREIGHT REPORTS API] Received request: startDate=${startDate}, endDate=${endDate}, status=${status}`);
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }
      const freights2 = await storage.getFreightsByDateRange(
        startDate,
        endDate,
        status || void 0
      );
      console.log(`[FREIGHT REPORTS API] Returning ${freights2.length} freights`);
      res.json(freights2);
    } catch (error) {
      console.error("Error fetching freight reports:", error);
      res.status(500).json({ message: "Failed to fetch freight reports" });
    }
  });
  app2.get("/api/freights/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid freight ID" });
      }
      const freight = await storage.getFreight(id);
      if (!freight) {
        return res.status(404).json({ message: "Freight not found" });
      }
      res.json(freight);
    } catch (error) {
      console.error("Error fetching freight:", error);
      res.status(500).json({ message: "Failed to fetch freight" });
    }
  });
  app2.post("/api/freights", isAuthenticated, async (req, res) => {
    try {
      console.log("[BACKEND] Recebendo dados para criar frete:", req.body);
      const validatedData = insertFreightSchema.parse(req.body);
      console.log("[BACKEND] Dados validados:", validatedData);
      const freight = await storage.createFreight(validatedData);
      console.log("[BACKEND] Frete criado:", freight);
      res.status(201).json(freight);
    } catch (error) {
      console.error("[BACKEND] Error creating freight:", error);
      if (error instanceof Error) {
        console.error("[BACKEND] Error message:", error.message);
        console.error("[BACKEND] Error stack:", error.stack);
      }
      res.status(500).json({ message: "Failed to create freight", error: error.message });
    }
  });
  app2.patch("/api/freights/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertFreightSchema.partial().parse(req.body);
      const freight = await storage.updateFreight(id, validatedData);
      res.json(freight);
    } catch (error) {
      console.error("Error updating freight:", error);
      res.status(500).json({ message: "Failed to update freight" });
    }
  });
  app2.delete("/api/freights/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { adminPassword } = req.body;
      const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      await storage.deleteFreight(id);
      res.json({ message: "Freight deleted successfully" });
    } catch (error) {
      console.error("Error deleting freight:", error);
      res.status(500).json({ message: "Failed to delete freight" });
    }
  });
  app2.patch("/api/freights/:id/approve", isAuthenticated, async (req, res) => {
    try {
      const { adminPassword } = req.body;
      const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      const id = parseInt(req.params.id);
      const userId = req.user?.claims?.sub;
      const freight = await storage.approveFreight(id, userId);
      res.json(freight);
    } catch (error) {
      console.error("Error approving freight:", error);
      res.status(500).json({ message: "Failed to approve freight" });
    }
  });
  app2.patch("/api/freights/:id/reject", isAuthenticated, async (req, res) => {
    try {
      const { adminPassword } = req.body;
      const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      const id = parseInt(req.params.id);
      const userId = req.user?.claims?.sub;
      const freight = await storage.rejectFreight(id, userId);
      res.json(freight);
    } catch (error) {
      console.error("Error rejecting freight:", error);
      res.status(500).json({ message: "Failed to reject freight" });
    }
  });
  app2.get("/api/freights/status/:status", isAuthenticated, async (req, res) => {
    try {
      const status = req.params.status;
      const freights2 = await storage.getFreightsByStatus(status);
      res.json(freights2);
    } catch (error) {
      console.error("Error fetching freights by status:", error);
      res.status(500).json({ message: "Failed to fetch freights by status" });
    }
  });
  app2.get("/api/suppliers", isAuthenticated, async (req, res) => {
    try {
      const suppliers2 = await storage.getSuppliers();
      res.json(suppliers2);
    } catch (error) {
      console.error("Error fetching suppliers:", error);
      res.status(500).json({ message: "Failed to fetch suppliers" });
    }
  });
  app2.post("/api/suppliers", isAuthenticated, async (req, res) => {
    try {
      const supplier = await storage.createSupplier(req.body);
      res.json(supplier);
    } catch (error) {
      console.error("Error creating supplier:", error);
      res.status(500).json({ message: "Failed to create supplier" });
    }
  });
  app2.get("/api/expenses", isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit) || 50;
      const offset = parseInt(req.query.offset) || 0;
      const search = req.query.search;
      const category = req.query.category;
      const status = req.query.status;
      const expenses2 = await storage.getExpenses(limit, offset, {
        search,
        category,
        status
      });
      res.json(expenses2);
    } catch (error) {
      console.error("Error fetching expenses:", error);
      res.status(500).json({ message: "Failed to fetch expenses" });
    }
  });
  app2.post("/api/expenses", isAuthenticated, async (req, res) => {
    try {
      const expenseData = {
        ...req.body,
        paymentDate: req.body.paymentDate && req.body.paymentDate.trim() !== "" ? req.body.paymentDate : null
      };
      const expense = await storage.createExpense(expenseData);
      res.json(expense);
    } catch (error) {
      console.error("Error creating expense:", error);
      res.status(500).json({ message: "Failed to create expense" });
    }
  });
  app2.patch("/api/expenses/:id/approve", isAuthenticated, async (req, res) => {
    try {
      const expenseId = parseInt(req.params.id);
      const { adminPassword } = req.body;
      const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      const expense = await storage.approveExpense(expenseId);
      res.json(expense);
    } catch (error) {
      console.error("Error approving expense:", error);
      res.status(500).json({ message: "Failed to approve expense" });
    }
  });
  app2.patch("/api/expenses/:id/reject", isAuthenticated, async (req, res) => {
    try {
      const expenseId = parseInt(req.params.id);
      const { adminPassword } = req.body;
      const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      const expense = await storage.rejectExpense(expenseId);
      res.json(expense);
    } catch (error) {
      console.error("Error rejecting expense:", error);
      res.status(500).json({ message: "Failed to reject expense" });
    }
  });
  app2.delete("/api/expenses/:id", isAuthenticated, async (req, res) => {
    try {
      const expenseId = parseInt(req.params.id);
      const { adminPassword } = req.body;
      const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      await storage.deleteExpense(expenseId);
      res.json({ message: "Expense deleted successfully" });
    } catch (error) {
      console.error("Error deleting expense:", error);
      res.status(500).json({ message: "Failed to delete expense" });
    }
  });
  app2.get("/api/dashboard/financial-data", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, isCustomRange, period = "6" } = req.query;
      console.log("[FINANCIAL API] Request params:", { startDate, endDate, isCustomRange, period });
      let financialData;
      if (startDate && endDate && isCustomRange === "true") {
        console.log("[FINANCIAL API] Using custom date range:", startDate, "to", endDate);
        financialData = await storage.getFinancialDataByDateRange(
          startDate,
          endDate
        );
      } else {
        console.log("[FINANCIAL API] Using default period:", period, "months");
        const months = parseInt(period);
        financialData = await storage.getFinancialDataByMonths(months);
      }
      console.log("[FINANCIAL API] Returning data:", financialData?.length, "items");
      res.json(financialData);
    } catch (error) {
      console.error("Error fetching financial data:", error);
      res.status(500).json({ message: "Failed to fetch financial data" });
    }
  });
  const adminAuth = (req, res, next) => {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (token === "admin-token-123") {
      next();
    } else {
      res.status(401).json({ message: "Acesso negado" });
    }
  };
  app2.post("/api/admin/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      if (username === "admin" && password === "admin123") {
        res.json({
          token: "admin-token-123",
          user: { username: "admin", role: "super_admin" }
        });
        return;
      }
      const user = await storage.getAdminUserByUsername(username);
      if (user && user.password === password && user.isActive === "true") {
        res.json({
          token: "admin-token-123",
          user: { username: user.username, role: user.role }
        });
      } else {
        res.status(401).json({ message: "Credenciais inv\xE1lidas" });
      }
    } catch (error) {
      console.error("Error in admin login:", error);
      res.status(500).json({ message: "Erro interno do servidor" });
    }
  });
  app2.get("/api/admin/users", adminAuth, async (req, res) => {
    try {
      const users2 = await storage.getAllAdminUsers();
      res.json(users2);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Erro ao buscar usu\xE1rios" });
    }
  });
  app2.post("/api/admin/users", adminAuth, async (req, res) => {
    try {
      const { username, password, role, isActive } = req.body;
      const existingUser = await storage.getAdminUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: "Username j\xE1 existe" });
      }
      const newUser = await storage.createAdminUser({
        username,
        password,
        role,
        isActive: isActive || "true"
      });
      res.status(201).json(newUser);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Erro ao criar usu\xE1rio" });
    }
  });
  app2.patch("/api/admin/users/:id/toggle-status", adminAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { isActive } = req.body;
      const updatedUser = await storage.updateAdminUserStatus(id, isActive);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error toggling user status:", error);
      res.status(500).json({ message: "Erro ao atualizar status" });
    }
  });
  app2.delete("/api/admin/users/:id", adminAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteAdminUser(id);
      res.json({ message: "Usu\xE1rio removido com sucesso" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Erro ao remover usu\xE1rio" });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var isDesktop = process.env.ELECTRON || process.versions?.electron;
if (isDesktop) {
  console.log("\u{1F5A5}\uFE0F  LAD TRANSPORTE Desktop Mode - Using SQLite database");
} else {
  console.log("\u{1F310} LAD TRANSPORTE Web Mode - Using PostgreSQL database");
}
var app = express2();
app.use(express2.json());
app.use(express2.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = 5e3;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
