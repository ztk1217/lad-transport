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
  date,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table (mandatory for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (mandatory for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default("operator"), // admin, operator, viewer
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Customers table
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  document: varchar("document", { length: 18 }), // CPF/CNPJ
  email: varchar("email"),
  phone: varchar("phone"),
  address: text("address"),
  city: varchar("city"),
  state: varchar("state", { length: 2 }),
  zipCode: varchar("zip_code", { length: 9 }),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Drivers table
export const drivers = pgTable("drivers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  document: varchar("document", { length: 14 }).notNull(), // CPF
  licenseNumber: varchar("license_number").notNull(),
  licenseCategory: varchar("license_category"),
  phone: varchar("phone"),
  email: varchar("email"),
  address: text("address"),
  city: varchar("city"),
  state: varchar("state", { length: 2 }),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Vehicles table
export const vehicles = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  licensePlate: varchar("license_plate", { length: 8 }).notNull().unique(),
  model: varchar("model"),
  brand: varchar("brand"),
  year: integer("year"),
  capacity: decimal("capacity", { precision: 10, scale: 2 }),
  fuelType: varchar("fuel_type"),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Orders table
export const orders = pgTable("orders", {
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
  status: varchar("status").default("pending"), // pending, in_transit, delivered, cancelled
  pickupDate: date("pickup_date"),
  deliveryDate: date("delivery_date"),
  estimatedDelivery: timestamp("estimated_delivery"),
  actualDelivery: timestamp("actual_delivery"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Routes table
export const routes = pgTable("routes", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull(),
  origin: varchar("origin").notNull(),
  destination: varchar("destination").notNull(),
  distance: decimal("distance", { precision: 10, scale: 2 }),
  estimatedTime: integer("estimated_time"), // in minutes
  tollCost: decimal("toll_cost", { precision: 10, scale: 2 }),
  fuelCost: decimal("fuel_cost", { precision: 10, scale: 2 }),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tracking events table
export const trackingEvents = pgTable("tracking_events", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id),
  eventType: varchar("event_type").notNull(), // pickup, transit, delivery, delay
  description: text("description"),
  location: varchar("location"),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  timestamp: timestamp("timestamp").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Freight price tables
export const freightPriceTables = pgTable("freight_price_tables", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const freightPrices = pgTable("freight_prices", {
  id: serial("id").primaryKey(),
  tableId: integer("table_id").references(() => freightPriceTables.id),
  kilometers: integer("kilometers").notNull(),
  truckPrice: decimal("truck_price", { precision: 10, scale: 2 }),
  carreta22Price: decimal("carreta_22_price", { precision: 10, scale: 2 }),
  carreta27Price: decimal("carreta_27_price", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Custom Routes schema (for farmer/farm routes)
export const customRoutes = pgTable("custom_routes", {
  id: serial("id").primaryKey(),
  farmerName: varchar("farmer_name").notNull(),
  farmName: varchar("farm_name").notNull(),
  origin: varchar("origin").notNull(),
  destination: varchar("destination").notNull(),
  kilometers: integer("kilometers").notNull(),
  estimatedDuration: varchar("estimated_duration"), // Ex: "2h 30min"
  notes: text("notes"),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Freight orders - separate from regular orders
export const freights = pgTable("freights", {
  id: serial("id").primaryKey(),
  freightNumber: varchar("freight_number").unique().notNull(),
  freightType: varchar("freight_type").notNull().default("jbs"), // jbs, gado_magro
  driverId: integer("driver_id").references(() => drivers.id),
  vehicleId: integer("vehicle_id").references(() => vehicles.id),
  vehicleType: varchar("vehicle_type").notNull(), // truck, carreta_22, carreta_27
  kilometers: integer("kilometers").notNull(),
  pricePerKm: decimal("price_per_km", { precision: 10, scale: 2 }),
  totalValue: decimal("total_value", { precision: 10, scale: 2 }),
  origin: varchar("origin"),
  destination: varchar("destination"),
  routeId: integer("route_id").references(() => customRoutes.id),
  freightDate: date("freight_date"),
  status: varchar("status").default("pending"), // pending, approved, in_progress, completed, cancelled, rejected
  hasInvoice: boolean("has_invoice").default(true), // false para fretes sem nota
  notes: text("notes"),
  approvedAt: timestamp("approved_at"),
  approvedBy: varchar("approved_by"),
  rejectedAt: timestamp("rejected_at"),
  rejectedBy: varchar("rejected_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Freight Expenses schema
export const freightExpenses = pgTable("freight_expenses", {
  id: serial("id").primaryKey(),
  freightId: integer("freight_id").references(() => freights.id).notNull(),
  expenseType: varchar("expense_type").notNull(), // combustivel, mecanico, pedagio, transportadora, borracharia, lavajato, outros
  description: text("description"),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  receiptNumber: varchar("receipt_number"),
  expenseDate: date("expense_date").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
}));

export const driversRelations = relations(drivers, ({ many }) => ({
  orders: many(orders),
  freights: many(freights),
}));

export const vehiclesRelations = relations(vehicles, ({ many }) => ({
  orders: many(orders),
  freights: many(freights),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  driver: one(drivers, {
    fields: [orders.driverId],
    references: [drivers.id],
  }),
  vehicle: one(vehicles, {
    fields: [orders.vehicleId],
    references: [vehicles.id],
  }),
  trackingEvents: many(trackingEvents),
}));

export const trackingEventsRelations = relations(trackingEvents, ({ one }) => ({
  order: one(orders, {
    fields: [trackingEvents.orderId],
    references: [orders.id],
  }),
}));

export const freightPriceTablesRelations = relations(freightPriceTables, ({ many }) => ({
  prices: many(freightPrices),
}));

export const freightPricesRelations = relations(freightPrices, ({ one }) => ({
  table: one(freightPriceTables, {
    fields: [freightPrices.tableId],
    references: [freightPriceTables.id],
  }),
}));

export const freightsRelations = relations(freights, ({ one, many }) => ({
  driver: one(drivers, {
    fields: [freights.driverId],
    references: [drivers.id],
  }),
  vehicle: one(vehicles, {
    fields: [freights.vehicleId],
    references: [vehicles.id],
  }),
  route: one(customRoutes, {
    fields: [freights.routeId],
    references: [customRoutes.id],
  }),
  expenses: many(freightExpenses),
}));

export const customRoutesRelations = relations(customRoutes, ({ many }) => ({
  freights: many(freights),
}));

export const freightExpensesRelations = relations(freightExpenses, ({ one }) => ({
  freight: one(freights, {
    fields: [freightExpenses.freightId],
    references: [freights.id],
  }),
}));

// Insert schemas
export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDriverSchema = createInsertSchema(drivers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVehicleSchema = createInsertSchema(vehicles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  capacity: z.coerce.number().optional(),
  year: z.coerce.number().optional(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  orderNumber: true,
  createdAt: true,
  updatedAt: true,
});

export const insertRouteSchema = createInsertSchema(routes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTrackingEventSchema = createInsertSchema(trackingEvents).omit({
  id: true,
  createdAt: true,
});

export const insertFreightPriceTableSchema = createInsertSchema(freightPriceTables).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFreightPriceSchema = createInsertSchema(freightPrices).omit({
  id: true,
  createdAt: true,
});

export const insertFreightSchema = createInsertSchema(freights).omit({
  id: true,
  freightNumber: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCustomRouteSchema = createInsertSchema(customRoutes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFreightExpenseSchema = createInsertSchema(freightExpenses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = typeof customers.$inferInsert;
export type Driver = typeof drivers.$inferSelect;
export type InsertDriver = typeof drivers.$inferInsert;
export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = typeof vehicles.$inferInsert;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;
export type Route = typeof routes.$inferSelect;
export type InsertRoute = typeof routes.$inferInsert;
export type TrackingEvent = typeof trackingEvents.$inferSelect;
export type InsertTrackingEvent = typeof trackingEvents.$inferInsert;
export type FreightPriceTable = typeof freightPriceTables.$inferSelect;
export type InsertFreightPriceTable = typeof freightPriceTables.$inferInsert;
export type FreightPrice = typeof freightPrices.$inferSelect;
export type InsertFreightPrice = typeof freightPrices.$inferInsert;
export type Freight = typeof freights.$inferSelect;
export type InsertFreight = typeof freights.$inferInsert;
export type CustomRoute = typeof customRoutes.$inferSelect;
export type InsertCustomRoute = typeof customRoutes.$inferInsert;
export type FreightExpense = typeof freightExpenses.$inferSelect;
export type InsertFreightExpense = typeof freightExpenses.$inferInsert;

// Enhanced types with relations
export type FreightWithRelations = Freight & {
  driver?: Driver;
  vehicle?: Vehicle;
  route?: CustomRoute;
  expenses?: FreightExpense[];
};

export type OrderWithRelations = Order & {
  customer?: Customer;
  driver?: Driver;
  vehicle?: Vehicle;
  trackingEvents?: TrackingEvent[];
};

// Suppliers table for expense management
export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  document: varchar("document", { length: 20 }).unique(),
  type: varchar("type", { length: 50 }).notNull(), // posto, oficina, pedágio, etc.
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 20 }),
  address: varchar("address", { length: 500 }),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 2 }),
  zipCode: varchar("zip_code", { length: 10 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Expenses table
export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  supplierId: integer("supplier_id").references(() => suppliers.id),
  description: varchar("description", { length: 500 }).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(), // combustível, manutenção, pedágio, etc.
  expenseDate: date("expense_date").notNull(),
  paymentDate: date("payment_date"),
  status: varchar("status", { length: 20 }).notNull().default("pending"), // pending, approved, rejected, paid, overdue
  invoiceNumber: varchar("invoice_number", { length: 100 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const suppliersRelations = relations(suppliers, ({ many }) => ({
  expenses: many(expenses),
}));

export const expensesRelations = relations(expenses, ({ one }) => ({
  supplier: one(suppliers, {
    fields: [expenses.supplierId],
    references: [suppliers.id],
  }),
}));

export type Supplier = typeof suppliers.$inferSelect;
export type InsertSupplier = typeof suppliers.$inferInsert;
export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = typeof expenses.$inferInsert;

export type ExpenseWithSupplier = Expense & {
  supplier?: Supplier;
};
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Driver = typeof drivers.$inferSelect;
export type InsertDriver = z.infer<typeof insertDriverSchema>;
export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Route = typeof routes.$inferSelect;
export type InsertRoute = z.infer<typeof insertRouteSchema>;
export type TrackingEvent = typeof trackingEvents.$inferSelect;
export type InsertTrackingEvent = z.infer<typeof insertTrackingEventSchema>;
export type FreightPriceTable = typeof freightPriceTables.$inferSelect;
export type InsertFreightPriceTable = z.infer<typeof insertFreightPriceTableSchema>;
export type FreightPrice = typeof freightPrices.$inferSelect;
export type InsertFreightPrice = z.infer<typeof insertFreightPriceSchema>;
export type Freight = typeof freights.$inferSelect;
export type InsertFreight = z.infer<typeof insertFreightSchema>;

// Order with relations type
export type OrderWithRelations = Order & {
  customer?: Customer;
  driver?: Driver;
  vehicle?: Vehicle;
  trackingEvents?: TrackingEvent[];
};

// Freight with relations type
export type FreightWithRelations = Freight & {
  driver?: Driver;
  vehicle?: Vehicle;
};

// Freight price table with prices
export type FreightPriceTableWithPrices = FreightPriceTable & {
  prices?: FreightPrice[];
};
