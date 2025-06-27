import {
  users,
  customers,
  drivers,
  vehicles,
  orders,
  routes,
  trackingEvents,
  type User,
  type UpsertUser,
  type Customer,
  type InsertCustomer,
  type Driver,
  type InsertDriver,
  type Vehicle,
  type InsertVehicle,
  type Order,
  type InsertOrder,
  type OrderWithRelations,
  type Route,
  type InsertRoute,
  type TrackingEvent,
  type InsertTrackingEvent,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, like, and, count, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Customer operations
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: number, customer: Partial<InsertCustomer>): Promise<Customer>;
  deleteCustomer(id: number): Promise<void>;
  searchCustomers(query: string): Promise<Customer[]>;

  // Driver operations
  getDrivers(): Promise<Driver[]>;
  getDriver(id: number): Promise<Driver | undefined>;
  createDriver(driver: InsertDriver): Promise<Driver>;
  updateDriver(id: number, driver: Partial<InsertDriver>): Promise<Driver>;
  deleteDriver(id: number): Promise<void>;
  searchDrivers(query: string): Promise<Driver[]>;

  // Vehicle operations
  getVehicles(): Promise<Vehicle[]>;
  getVehicle(id: number): Promise<Vehicle | undefined>;
  createVehicle(vehicle: InsertVehicle): Promise<Vehicle>;
  updateVehicle(id: number, vehicle: Partial<InsertVehicle>): Promise<Vehicle>;
  deleteVehicle(id: number): Promise<void>;
  searchVehicles(query: string): Promise<Vehicle[]>;

  // Order operations
  getOrders(limit?: number, offset?: number): Promise<{
    orders: OrderWithRelations[];
    total: number;
  }>;
  getOrder(id: number): Promise<OrderWithRelations | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, order: Partial<InsertOrder>): Promise<Order>;
  deleteOrder(id: number): Promise<void>;
  searchOrders(query: string): Promise<OrderWithRelations[]>;
  getOrdersByStatus(status: string): Promise<OrderWithRelations[]>;

  // Route operations
  getRoutes(): Promise<Route[]>;
  getRoute(id: number): Promise<Route | undefined>;
  createRoute(route: InsertRoute): Promise<Route>;
  updateRoute(id: number, route: Partial<InsertRoute>): Promise<Route>;
  deleteRoute(id: number): Promise<void>;

  // Tracking operations
  getTrackingEvents(orderId: number): Promise<TrackingEvent[]>;
  createTrackingEvent(event: InsertTrackingEvent): Promise<TrackingEvent>;

  // Dashboard KPIs
  getDashboardKPIs(): Promise<{
    deliveriesToday: number;
    inTransit: number;
    pending: number;
    monthlyRevenue: number;
  }>;

  // Bulk import operations
  createCustomersBulk(customers: InsertCustomer[]): Promise<Customer[]>;
  createDriversBulk(drivers: InsertDriver[]): Promise<Driver[]>;
  createVehiclesBulk(vehicles: InsertVehicle[]): Promise<Vehicle[]>;
  createOrdersBulk(orders: InsertOrder[]): Promise<Order[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Customer operations
  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).where(eq(customers.active, true)).orderBy(desc(customers.createdAt));
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  async updateCustomer(id: number, customer: Partial<InsertCustomer>): Promise<Customer> {
    const [updatedCustomer] = await db
      .update(customers)
      .set({ ...customer, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();
    return updatedCustomer;
  }

  async deleteCustomer(id: number): Promise<void> {
    await db.update(customers).set({ active: false }).where(eq(customers.id, id));
  }

  async searchCustomers(query: string): Promise<Customer[]> {
    return await db
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.active, true),
          like(customers.name, `%${query}%`)
        )
      );
  }

  // Driver operations
  async getDrivers(): Promise<Driver[]> {
    return await db.select().from(drivers).where(eq(drivers.active, true)).orderBy(desc(drivers.createdAt));
  }

  async getDriver(id: number): Promise<Driver | undefined> {
    const [driver] = await db.select().from(drivers).where(eq(drivers.id, id));
    return driver;
  }

  async createDriver(driver: InsertDriver): Promise<Driver> {
    const [newDriver] = await db.insert(drivers).values(driver).returning();
    return newDriver;
  }

  async updateDriver(id: number, driver: Partial<InsertDriver>): Promise<Driver> {
    const [updatedDriver] = await db
      .update(drivers)
      .set({ ...driver, updatedAt: new Date() })
      .where(eq(drivers.id, id))
      .returning();
    return updatedDriver;
  }

  async deleteDriver(id: number): Promise<void> {
    await db.update(drivers).set({ active: false }).where(eq(drivers.id, id));
  }

  async searchDrivers(query: string): Promise<Driver[]> {
    return await db
      .select()
      .from(drivers)
      .where(
        and(
          eq(drivers.active, true),
          like(drivers.name, `%${query}%`)
        )
      );
  }

  // Vehicle operations
  async getVehicles(): Promise<Vehicle[]> {
    return await db.select().from(vehicles).where(eq(vehicles.active, true)).orderBy(desc(vehicles.createdAt));
  }

  async getVehicle(id: number): Promise<Vehicle | undefined> {
    const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, id));
    return vehicle;
  }

  async createVehicle(vehicle: InsertVehicle): Promise<Vehicle> {
    const vehicleData: any = {
      licensePlate: vehicle.licensePlate,
      brand: vehicle.brand || null,
      model: vehicle.model || null,
      year: vehicle.year || null,
      capacity: vehicle.capacity ? vehicle.capacity.toString() : null,
      fuelType: vehicle.fuelType || null,
      active: vehicle.active !== undefined ? vehicle.active : true,
    };
    const [newVehicle] = await db.insert(vehicles).values(vehicleData).returning();
    return newVehicle;
  }

  async updateVehicle(id: number, vehicle: Partial<InsertVehicle>): Promise<Vehicle> {
    const vehicleData: any = {
      updatedAt: new Date(),
    };
    
    if (vehicle.licensePlate !== undefined) vehicleData.licensePlate = vehicle.licensePlate;
    if (vehicle.brand !== undefined) vehicleData.brand = vehicle.brand;
    if (vehicle.model !== undefined) vehicleData.model = vehicle.model;
    if (vehicle.year !== undefined) vehicleData.year = vehicle.year;
    if (vehicle.capacity !== undefined) vehicleData.capacity = vehicle.capacity ? vehicle.capacity.toString() : null;
    if (vehicle.fuelType !== undefined) vehicleData.fuelType = vehicle.fuelType;
    if (vehicle.active !== undefined) vehicleData.active = vehicle.active;

    const [updatedVehicle] = await db
      .update(vehicles)
      .set(vehicleData)
      .where(eq(vehicles.id, id))
      .returning();
    return updatedVehicle;
  }

  async deleteVehicle(id: number): Promise<void> {
    await db.update(vehicles).set({ active: false }).where(eq(vehicles.id, id));
  }

  async searchVehicles(query: string): Promise<Vehicle[]> {
    return await db
      .select()
      .from(vehicles)
      .where(
        and(
          eq(vehicles.active, true),
          like(vehicles.licensePlate, `%${query}%`)
        )
      );
  }

  // Order operations
  async getOrders(limit = 50, offset = 0): Promise<{
    orders: OrderWithRelations[];
    total: number;
  }> {
    const ordersData = await db
      .select()
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(drivers, eq(orders.driverId, drivers.id))
      .leftJoin(vehicles, eq(orders.vehicleId, vehicles.id))
      .orderBy(desc(orders.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ count: totalCount }] = await db.select({ count: count() }).from(orders);

    const ordersWithRelations: OrderWithRelations[] = ordersData.map(row => ({
      ...row.orders,
      customer: row.customers || undefined,
      driver: row.drivers || undefined,
      vehicle: row.vehicles || undefined,
    }));

    return {
      orders: ordersWithRelations,
      total: totalCount,
    };
  }

  async getOrder(id: number): Promise<OrderWithRelations | undefined> {
    const [orderData] = await db
      .select()
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(drivers, eq(orders.driverId, drivers.id))
      .leftJoin(vehicles, eq(orders.vehicleId, vehicles.id))
      .where(eq(orders.id, id));

    if (!orderData) return undefined;

    const trackingEventsData = await this.getTrackingEvents(id);

    return {
      ...orderData.orders,
      customer: orderData.customers || undefined,
      driver: orderData.drivers || undefined,
      vehicle: orderData.vehicles || undefined,
      trackingEvents: trackingEventsData,
    };
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    // Generate order number
    const orderNumber = `LAD-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    
    const [newOrder] = await db
      .insert(orders)
      .values({ ...order, orderNumber })
      .returning();
    return newOrder;
  }

  async updateOrder(id: number, order: Partial<InsertOrder>): Promise<Order> {
    const [updatedOrder] = await db
      .update(orders)
      .set({ ...order, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return updatedOrder;
  }

  async deleteOrder(id: number): Promise<void> {
    await db.delete(orders).where(eq(orders.id, id));
  }

  async searchOrders(query: string): Promise<OrderWithRelations[]> {
    const ordersData = await db
      .select()
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(drivers, eq(orders.driverId, drivers.id))
      .leftJoin(vehicles, eq(orders.vehicleId, vehicles.id))
      .where(like(orders.orderNumber, `%${query}%`));

    return ordersData.map(row => ({
      ...row.orders,
      customer: row.customers || undefined,
      driver: row.drivers || undefined,
      vehicle: row.vehicles || undefined,
    }));
  }

  async getOrdersByStatus(status: string): Promise<OrderWithRelations[]> {
    const ordersData = await db
      .select()
      .from(orders)
      .leftJoin(customers, eq(orders.customerId, customers.id))
      .leftJoin(drivers, eq(orders.driverId, drivers.id))
      .leftJoin(vehicles, eq(orders.vehicleId, vehicles.id))
      .where(eq(orders.status, status));

    return ordersData.map(row => ({
      ...row.orders,
      customer: row.customers || undefined,
      driver: row.drivers || undefined,
      vehicle: row.vehicles || undefined,
    }));
  }

  // Route operations
  async getRoutes(): Promise<Route[]> {
    return await db.select().from(routes).where(eq(routes.active, true)).orderBy(desc(routes.createdAt));
  }

  async getRoute(id: number): Promise<Route | undefined> {
    const [route] = await db.select().from(routes).where(eq(routes.id, id));
    return route;
  }

  async createRoute(route: InsertRoute): Promise<Route> {
    const [newRoute] = await db.insert(routes).values(route).returning();
    return newRoute;
  }

  async updateRoute(id: number, route: Partial<InsertRoute>): Promise<Route> {
    const [updatedRoute] = await db
      .update(routes)
      .set({ ...route, updatedAt: new Date() })
      .where(eq(routes.id, id))
      .returning();
    return updatedRoute;
  }

  async deleteRoute(id: number): Promise<void> {
    await db.update(routes).set({ active: false }).where(eq(routes.id, id));
  }

  // Tracking operations
  async getTrackingEvents(orderId: number): Promise<TrackingEvent[]> {
    return await db
      .select()
      .from(trackingEvents)
      .where(eq(trackingEvents.orderId, orderId))
      .orderBy(desc(trackingEvents.timestamp));
  }

  async createTrackingEvent(event: InsertTrackingEvent): Promise<TrackingEvent> {
    const [newEvent] = await db.insert(trackingEvents).values(event).returning();
    return newEvent;
  }

  // Dashboard KPIs
  async getDashboardKPIs(): Promise<{
    deliveriesToday: number;
    inTransit: number;
    pending: number;
    monthlyRevenue: number;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Deliveries today
    const [{ count: deliveriesToday }] = await db
      .select({ count: count() })
      .from(orders)
      .where(
        and(
          eq(orders.status, "delivered"),
          sql`${orders.actualDelivery} >= ${startOfMonth}`,
          sql`${orders.actualDelivery} < ${tomorrow}`
        )
      );

    // In transit
    const [{ count: inTransit }] = await db
      .select({ count: count() })
      .from(orders)
      .where(eq(orders.status, "in_transit"));

    // Pending
    const [{ count: pending }] = await db
      .select({ count: count() })
      .from(orders)
      .where(eq(orders.status, "pending"));

    // Monthly revenue
    const [{ sum: monthlyRevenue }] = await db
      .select({ sum: sql<number>`COALESCE(SUM(${orders.value}), 0)` })
      .from(orders)
      .where(
        and(
          eq(orders.status, "delivered"),
          sql`${orders.actualDelivery} >= ${startOfMonth}`
        )
      );

    return {
      deliveriesToday,
      inTransit,
      pending,
      monthlyRevenue: Number(monthlyRevenue) || 0,
    };
  }

  // Bulk import operations
  async createCustomersBulk(customersData: InsertCustomer[]): Promise<Customer[]> {
    return await db.insert(customers).values(customersData).returning();
  }

  async createDriversBulk(driversData: InsertDriver[]): Promise<Driver[]> {
    return await db.insert(drivers).values(driversData).returning();
  }

  async createVehiclesBulk(vehiclesData: InsertVehicle[]): Promise<Vehicle[]> {
    const processedVehicles: any[] = vehiclesData.map(vehicle => ({
      licensePlate: vehicle.licensePlate,
      brand: vehicle.brand || null,
      model: vehicle.model || null,
      year: vehicle.year || null,
      capacity: vehicle.capacity ? vehicle.capacity.toString() : null,
      fuelType: vehicle.fuelType || null,
      active: vehicle.active !== undefined ? vehicle.active : true,
    }));
    return await db.insert(vehicles).values(processedVehicles).returning();
  }

  async createOrdersBulk(ordersData: InsertOrder[]): Promise<Order[]> {
    // Generate order numbers for bulk orders
    const ordersWithNumbers = ordersData.map((order, index) => ({
      ...order,
      orderNumber: `LAD-${new Date().getFullYear()}-${String(Date.now() + index).slice(-6)}`,
    }));

    return await db.insert(orders).values(ordersWithNumbers).returning();
  }
}

export const storage = new DatabaseStorage();
