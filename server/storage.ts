import {
  users,
  customers,
  drivers,
  vehicles,
  orders,
  routes,
  trackingEvents,
  freightPriceTables,
  freightPrices,
  freights,
  suppliers,
  expenses,
  customRoutes,
  freightExpenses,
  systemSettings,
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
  type FreightPriceTable,
  type InsertFreightPriceTable,
  type FreightPrice,
  type InsertFreightPrice,
  type Freight,
  type InsertFreight,
  type FreightWithRelations,
  type FreightPriceTableWithPrices,
  type Supplier,
  type InsertSupplier,
  type Expense,
  type InsertExpense,
  type ExpenseWithSupplier,
  type CustomRoute,
  type InsertCustomRoute,
  type FreightExpense,
  type InsertFreightExpense,
  type SystemSetting,
  type InsertSystemSetting,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, like, and, count, sql, or, sum, gte, lte, ilike } from "drizzle-orm";

// In-memory storage for admin users (temporary solution)
let adminUsers: any[] = [
  {
    id: '1',
    username: 'operator1',
    password: 'op123',
    role: 'operator',
    isActive: 'true',
    createdAt: new Date().toISOString()
  },
  {
    id: '2',
    username: 'viewer1',
    password: 'view123',
    role: 'viewer',
    isActive: 'true',
    createdAt: new Date().toISOString()
  }
];

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  updateUserRole(userId: string, role: string): Promise<User | null>;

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

  // Freight Price Table operations
  getFreightPriceTables(): Promise<FreightPriceTable[]>;
  getActiveFreightPriceTable(): Promise<FreightPriceTableWithPrices | null>;
  createFreightPriceTable(table: InsertFreightPriceTable): Promise<FreightPriceTable>;
  activateFreightPriceTable(id: number): Promise<void>;
  deleteFreightPriceTable(id: number): Promise<void>;
  importFreightPrices(tableId: number, prices: InsertFreightPrice[]): Promise<FreightPrice[]>;

  // Freight operations  
  getFreights(limit?: number, offset?: number): Promise<{
    freights: FreightWithRelations[];
    total: number;
  }>;
  getFreight(id: number): Promise<FreightWithRelations | undefined>;
  createFreight(freight: InsertFreight): Promise<Freight>;
  updateFreight(id: number, freight: Partial<InsertFreight>): Promise<Freight>;
  deleteFreight(id: number): Promise<void>;

  // Freight calculation
  calculateFreightPrice(kilometers: number, vehicleType: string): Promise<{
    pricePerKm: number;
    totalValue: number;
  }>;

  // Freight approval/rejection
  approveFreight(id: number, userId: string): Promise<Freight>;
  rejectFreight(id: number, userId: string): Promise<Freight>;

  // Freight reports
  getFreightsByStatus(status: string): Promise<FreightWithRelations[]>;
  getFreightsByDateRange(startDate: string, endDate: string, status?: string): Promise<FreightWithRelations[]>;

  // Supplier operations
  getSuppliers(): Promise<Supplier[]>;
  getSupplier(id: number): Promise<Supplier | undefined>;
  createSupplier(supplier: InsertSupplier): Promise<Supplier>;
  updateSupplier(id: number, supplier: Partial<InsertSupplier>): Promise<Supplier>;
  deleteSupplier(id: number): Promise<void>;

  // Expense operations
  getExpenses(limit?: number, offset?: number, filters?: {
    search?: string;
    category?: string;
    status?: string;
  }): Promise<{ expenses: ExpenseWithSupplier[]; total: number }>;
  getExpense(id: number): Promise<ExpenseWithSupplier | undefined>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  updateExpense(id: number, expense: Partial<InsertExpense>): Promise<Expense>;
  deleteExpense(id: number): Promise<void>;
  getExpensesByDateRange(startDate: string, endDate: string): Promise<ExpenseWithSupplier[]>;

  // Custom Routes operations
  getCustomRoutes(): Promise<CustomRoute[]>;
  getCustomRoute(id: number): Promise<CustomRoute | undefined>;
  createCustomRoute(route: InsertCustomRoute): Promise<CustomRoute>;
  updateCustomRoute(id: number, route: Partial<InsertCustomRoute>): Promise<CustomRoute>;
  deleteCustomRoute(id: number): Promise<void>;

  // Freight Expenses operations
  getFreightExpenses(freightId: number): Promise<FreightExpense[]>;
  
  // Delete customer
  deleteCustomer(id: number): Promise<void>;
  createFreightExpense(expense: InsertFreightExpense): Promise<FreightExpense>;
  updateFreightExpense(id: number, expense: Partial<InsertFreightExpense>): Promise<FreightExpense>;
  deleteFreightExpense(id: number): Promise<void>;

  // Additional freight operations for reports
  getFreightsByDriver(driverId: number, startDate?: string, endDate?: string): Promise<Freight[]>;

  // Admin user operations (in-memory)
  getAllAdminUsers(): Promise<any[]>;
  getAdminUser(username: string): Promise<any | undefined>;
  createAdminUser(userData: any): Promise<any>;
  updateAdminUserStatus(id: string, isActive: string): Promise<any>;
  deleteAdminUser(id: string): Promise<void>;

  // System settings operations
  getSystemSettings(): Promise<SystemSetting[]>;
  getSystemSetting(key: string): Promise<SystemSetting | undefined>;
  updateSystemSetting(key: string, value: string, updatedBy: string): Promise<SystemSetting>;
  createSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting>;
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

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUserRole(userId: string, role: string): Promise<User | null> {
    try {
      const [updatedUser] = await db
        .update(users)
        .set({ 
          role,
          updatedAt: new Date()
        })
        .where(eq(users.id, userId))
        .returning();
      return updatedUser || null;
    } catch (error) {
      console.error('Error updating user role:', error);
      return null;
    }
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
    const todayStr = today.toISOString().split('T')[0];
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfMonthStr = startOfMonth.toISOString().split('T')[0];

    console.log(`[DASHBOARD KPIs] Calculating for today: ${todayStr}, month start: ${startOfMonthStr}`);

    // Entregas hoje (pedidos + fretes aprovados entregues hoje)
    const [{ count: deliveredOrdersToday }] = await db
      .select({ count: count() })
      .from(orders)
      .where(
        and(
          eq(orders.status, "delivered"),
          sql`DATE(${orders.actualDelivery}) = ${todayStr}`
        )
      );

    // Fretes aprovados hoje que são considerados "entregas"
    const [{ count: deliveredFreightsToday }] = await db
      .select({ count: count() })
      .from(freights)
      .where(
        and(
          eq(freights.status, "approved"),
          sql`DATE(${freights.approvedAt}) = ${todayStr}`
        )
      );

    const deliveriesToday = deliveredOrdersToday + deliveredFreightsToday;

    // Em trânsito (pedidos em trânsito + fretes aprovados)
    const [{ count: inTransitOrders }] = await db
      .select({ count: count() })
      .from(orders)
      .where(eq(orders.status, "in_transit"));

    const [{ count: approvedFreights }] = await db
      .select({ count: count() })
      .from(freights)
      .where(eq(freights.status, "approved"));

    const inTransit = inTransitOrders + approvedFreights;

    // Pendentes (pedidos pendentes + fretes pendentes)
    const [{ count: pendingOrders }] = await db
      .select({ count: count() })
      .from(orders)
      .where(eq(orders.status, "pending"));

    const [{ count: pendingFreights }] = await db
      .select({ count: count() })
      .from(freights)
      .where(eq(freights.status, "pending"));

    const pending = pendingOrders + pendingFreights;

    // Receita mensal (pedidos entregues + fretes aprovados)
    const [{ sum: orderRevenue }] = await db
      .select({ sum: sql<number>`COALESCE(SUM(${orders.value}), 0)` })
      .from(orders)
      .where(
        and(
          eq(orders.status, "delivered"),
          sql`${orders.actualDelivery} >= ${startOfMonth}`
        )
      );

    // Use only transportadora fee as company revenue (profit)
    const [{ sum: transportadoraRevenue }] = await db
      .select({ sum: sql<number>`COALESCE(SUM(CAST(${freights.transporterFee} AS DECIMAL)), 0)` })
      .from(freights)
      .where(
        and(
          eq(freights.status, "approved"),
          sql`${freights.approvedAt} >= ${startOfMonth}`
        )
      );

    const monthlyRevenue = (Number(orderRevenue) || 0) + (Number(transportadoraRevenue) || 0);

    console.log(`[DASHBOARD KPIs] Results: deliveries=${deliveriesToday}, inTransit=${inTransit}, pending=${pending}, revenue=${monthlyRevenue}`);

    return {
      deliveriesToday,
      inTransit,
      pending,
      monthlyRevenue,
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

  // Freight Price Table operations
  async getFreightPriceTables(): Promise<FreightPriceTable[]> {
    return await db.select().from(freightPriceTables).orderBy(desc(freightPriceTables.createdAt));
  }

  async getActiveFreightPriceTable(): Promise<FreightPriceTableWithPrices | null> {
    const [activeTable] = await db
      .select()
      .from(freightPriceTables)
      .where(eq(freightPriceTables.isActive, true));

    if (!activeTable) return null;

    const prices = await db
      .select()
      .from(freightPrices)
      .where(eq(freightPrices.tableId, activeTable.id))
      .orderBy(freightPrices.kilometers);

    return { ...activeTable, prices };
  }

  async createFreightPriceTable(tableData: InsertFreightPriceTable): Promise<FreightPriceTable> {
    const [table] = await db.insert(freightPriceTables).values(tableData).returning();
    return table;
  }

  async activateFreightPriceTable(id: number): Promise<void> {
    // First deactivate all tables
    await db.update(freightPriceTables).set({ isActive: false });
    // Then activate the selected one
    await db.update(freightPriceTables).set({ isActive: true }).where(eq(freightPriceTables.id, id));
  }

  async deleteFreightPriceTable(id: number): Promise<void> {
    // First delete all associated prices
    await db.delete(freightPrices).where(eq(freightPrices.tableId, id));
    // Then delete the table itself
    await db.delete(freightPriceTables).where(eq(freightPriceTables.id, id));
  }

  async importFreightPrices(tableId: number, pricesData: any[]): Promise<FreightPrice[]> {
    // Clear existing prices for this table
    await db.delete(freightPrices).where(eq(freightPrices.tableId, tableId));
    
    // Insert new prices with correct column names
    const processedPrices = pricesData.map(price => ({
      tableId,
      kilometers: price.kilometers,
      truckPrice: price.truckPrice ? price.truckPrice.toString() : null,
      carreta22Price: price.carreta22Price ? price.carreta22Price.toString() : null,
      carreta27Price: price.carreta27Price ? price.carreta27Price.toString() : null,
    }));

    return await db.insert(freightPrices).values(processedPrices).returning();
  }

  // Freight operations
  async getFreights(limit = 50, offset = 0): Promise<{
    freights: FreightWithRelations[];
    total: number;
  }> {
    const freightsQuery = db
      .select({
        freight: freights,
        driver: drivers,
        vehicle: vehicles,
        customer: customers,
      })
      .from(freights)
      .leftJoin(drivers, eq(freights.driverId, drivers.id))
      .leftJoin(vehicles, eq(freights.vehicleId, vehicles.id))
      .leftJoin(customers, eq(freights.customerId, customers.id))
      .orderBy(desc(freights.createdAt))
      .limit(limit)
      .offset(offset);

    const countQuery = db.select({ count: count() }).from(freights);

    const [freightsResult, countResult] = await Promise.all([freightsQuery, countQuery]);

    const formattedFreights: FreightWithRelations[] = freightsResult.map(row => ({
      ...row.freight,
      driver: row.driver || undefined,
      vehicle: row.vehicle || undefined,
      customer: row.customer || undefined,
    }));

    return {
      freights: formattedFreights,
      total: countResult[0].count,
    };
  }

  async getFreight(id: number): Promise<FreightWithRelations | undefined> {
    const [result] = await db
      .select({
        freight: freights,
        driver: drivers,
        vehicle: vehicles,
      })
      .from(freights)
      .leftJoin(drivers, eq(freights.driverId, drivers.id))
      .leftJoin(vehicles, eq(freights.vehicleId, vehicles.id))
      .where(eq(freights.id, id));

    if (!result) return undefined;

    return {
      ...result.freight,
      driver: result.driver || undefined,
      vehicle: result.vehicle || undefined,
    };
  }

  async createFreight(freightData: InsertFreight): Promise<Freight> {
    const freightNumber = `FRT-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    
    const processedFreight: any = {
      ...freightData,
      freightNumber,
      pricePerKm: freightData.pricePerKm ? freightData.pricePerKm.toString() : null,
      totalValue: freightData.totalValue ? freightData.totalValue.toString() : null,
      transporterFee: freightData.transporterFee ? freightData.transporterFee.toString() : null,
    };

    const [freight] = await db.insert(freights).values(processedFreight).returning();
    return freight;
  }

  async updateFreight(id: number, freightData: Partial<InsertFreight>): Promise<Freight> {
    const processedFreight: any = {
      ...freightData,
      updatedAt: new Date(),
    };

    if (freightData.pricePerKm !== undefined) {
      processedFreight.pricePerKm = freightData.pricePerKm ? freightData.pricePerKm.toString() : null;
    }
    if (freightData.totalValue !== undefined) {
      processedFreight.totalValue = freightData.totalValue ? freightData.totalValue.toString() : null;
    }

    const [freight] = await db
      .update(freights)
      .set(processedFreight)
      .where(eq(freights.id, id))
      .returning();

    return freight;
  }

  async deleteFreight(id: number): Promise<void> {
    // First delete related expenses
    await db.delete(freightExpenses).where(eq(freightExpenses.freightId, id));
    // Then delete the freight
    await db.delete(freights).where(eq(freights.id, id));
  }

  async approveFreight(id: number, approvedBy: string): Promise<Freight> {
    // Find the next available LAD number
    const ladNumber = await this.getNextLadNumber();
    
    const [freight] = await db
      .update(freights)
      .set({
        status: "approved",
        ladNumber,
        approvedAt: new Date(),
        approvedBy,
        updatedAt: new Date(),
      })
      .where(eq(freights.id, id))
      .returning();
    return freight;
  }

  async getNextLadNumber(): Promise<string> {
    // Get all existing LAD numbers to find gaps and next number
    const existingLadNumbers = await db
      .select({ ladNumber: freights.ladNumber })
      .from(freights)
      .where(and(
        eq(freights.status, "approved"),
        sql`${freights.ladNumber} IS NOT NULL`
      ))
      .orderBy(freights.ladNumber);

    const usedNumbers = existingLadNumbers
      .map(row => row.ladNumber)
      .filter(Boolean)
      .map(ladNumber => parseInt(ladNumber!.replace('LAD-', '')))
      .sort((a, b) => a - b);

    // Find the first gap or next number
    let nextNumber = 1;
    for (const num of usedNumbers) {
      if (num === nextNumber) {
        nextNumber++;
      } else {
        break;
      }
    }

    return `LAD-${String(nextNumber).padStart(2, '0')}`;
  }

  async rejectFreight(id: number, rejectedBy: string): Promise<Freight> {
    const [freight] = await db
      .update(freights)
      .set({
        status: "rejected",
        rejectedAt: new Date(),
        rejectedBy,
        updatedAt: new Date(),
      })
      .where(eq(freights.id, id))
      .returning();
    return freight;
  }

  async getFreightsByStatus(status: string): Promise<FreightWithRelations[]> {
    const freightsQuery = await db
      .select({
        freight: freights,
        driver: drivers,
        vehicle: vehicles,
      })
      .from(freights)
      .leftJoin(drivers, eq(freights.driverId, drivers.id))
      .leftJoin(vehicles, eq(freights.vehicleId, vehicles.id))
      .where(eq(freights.status, status))
      .orderBy(desc(freights.createdAt));

    return freightsQuery.map(row => ({
      ...row.freight,
      driver: row.driver,
      vehicle: row.vehicle,
    }));
  }

  async getFreightsByDateRange(startDate: string, endDate: string, status?: string): Promise<FreightWithRelations[]> {
    console.log(`[FREIGHT REPORTS] Searching freights from ${startDate} to ${endDate}${status ? ` with status ${status}` : ''}`);
    
    let whereConditions = and(
      gte(freights.freightDate, startDate),
      lte(freights.freightDate, endDate)
    );

    if (status && status !== '') {
      whereConditions = and(
        gte(freights.freightDate, startDate),
        lte(freights.freightDate, endDate),
        eq(freights.status, status)
      );
    }

    const freightsQuery = await db
      .select({
        freight: freights,
        driver: drivers,
        vehicle: vehicles,
      })
      .from(freights)
      .leftJoin(drivers, eq(freights.driverId, drivers.id))
      .leftJoin(vehicles, eq(freights.vehicleId, vehicles.id))
      .where(whereConditions)
      .orderBy(desc(freights.freightDate));

    console.log(`[FREIGHT REPORTS] Found ${freightsQuery.length} freights`);

    return freightsQuery.map(row => ({
      ...row.freight,
      driver: row.driver || undefined,
      vehicle: row.vehicle || undefined,
    }));
  }

  // Freight calculation with specific business logic
  async calculateFreightPrice(kilometers: number, vehicleType: string): Promise<{
    pricePerKm: number;
    totalValue: number;
  }> {
    console.log(`[CALCULATE] Calculando frete: ${kilometers}km, tipo: ${vehicleType}`);
    
    const activeTable = await this.getActiveFreightPriceTable();
    
    if (!activeTable || !activeTable.prices || activeTable.prices.length === 0) {
      throw new Error("Nenhuma tabela de preços ativa encontrada");
    }

    console.log(`[CALCULATE] Tabela ativa: ${activeTable.name}, ${activeTable.prices.length} preços`);

    // Find the exact price for the kilometers requested
    let targetPrice = activeTable.prices.find(price => price.kilometers === kilometers);
    let additionalKm = 0;
    let baseKm = kilometers;

    // Special logic for distances above 50km using 10km increments
    if (!targetPrice && kilometers > 50) {
      // For distances above 50km, find the closest lower 10km increment
      baseKm = Math.floor(kilometers / 10) * 10;
      additionalKm = kilometers - baseKm;
      
      console.log(`[CALCULATE] Distância ${kilometers}km > 50km. Usando base ${baseKm}km + ${additionalKm}km adicional`);
      
      // Try to find the base distance in the table
      targetPrice = activeTable.prices.find(price => price.kilometers === baseKm);
      
      // If base distance not found, try the previous 10km increment
      if (!targetPrice && baseKm > 50) {
        baseKm = baseKm - 10;
        additionalKm = kilometers - baseKm;
        targetPrice = activeTable.prices.find(price => price.kilometers === baseKm);
        console.log(`[CALCULATE] Base ${baseKm + 10}km não encontrada. Tentando ${baseKm}km + ${additionalKm}km adicional`);
      }
    }

    if (!targetPrice) {
      // List available kilometers for debugging
      const availableKm = activeTable.prices.map(p => p.kilometers).sort((a, b) => a - b);
      console.log(`[CALCULATE] Preço não encontrado para ${kilometers}km. Disponíveis: ${availableKm.slice(0, 20).join(', ')}`);
      throw new Error(`Preço não encontrado para ${kilometers} km. Faixas disponíveis: ${availableKm.slice(0, 10).join(', ')}${availableKm.length > 10 ? '...' : ''}`);
    }

    console.log(`[CALCULATE] Preço encontrado para ${baseKm}km:`, {
      kilometers: targetPrice.kilometers,
      truck: targetPrice.truckPrice,
      carreta22: targetPrice.carreta22Price,
      carreta27: targetPrice.carreta27Price,
      additionalKm: additionalKm
    });

    // Get price per km based on vehicle type
    let pricePerKm: number;
    
    switch (vehicleType) {
      case 'truck':
        pricePerKm = parseFloat(targetPrice.truckPrice || '0');
        break;
      case 'carreta_22':
        pricePerKm = parseFloat(targetPrice.carreta22Price || '0');
        break;
      case 'carreta_27':
        pricePerKm = parseFloat(targetPrice.carreta27Price || '0');
        break;
      default:
        throw new Error("Tipo de veículo inválido");
    }

    // Calculate total value
    let totalValue: number;
    
    if (additionalKm > 0) {
      // For distances with additional kilometers, get the price from the table for the additional km
      const additionalPrice = activeTable.prices.find(price => price.kilometers === additionalKm);
      
      if (!additionalPrice) {
        throw new Error(`Preço não encontrado para ${additionalKm}km adicional na tabela`);
      }
      
      // Get additional price per km based on vehicle type
      let additionalPricePerKm: number;
      switch (vehicleType) {
        case 'truck':
          additionalPricePerKm = parseFloat(additionalPrice.truckPrice || '0');
          break;
        case 'carreta_22':
          additionalPricePerKm = parseFloat(additionalPrice.carreta22Price || '0');
          break;
        case 'carreta_27':
          additionalPricePerKm = parseFloat(additionalPrice.carreta27Price || '0');
          break;
        default:
          throw new Error("Tipo de veículo inválido");
      }
      
      // Calculate: baseKm × pricePerKm + additionalKm × additionalPricePerKm
      const baseValue = baseKm * pricePerKm;
      const additionalValue = additionalKm * additionalPricePerKm;
      totalValue = baseValue + additionalValue;
      
      console.log(`[CALCULATE] Resultado: ${baseKm}km × R$${pricePerKm} + ${additionalKm}km × R$${additionalPricePerKm} = R$${baseValue} + R$${additionalValue} = R$${totalValue}`);
      
      // Return average price per km for the total distance
      return {
        pricePerKm: totalValue / kilometers,
        totalValue,
      };
    } else {
      // Simple calculation: kilometers × price per km
      totalValue = kilometers * pricePerKm;
      
      console.log(`[CALCULATE] Resultado: ${kilometers}km × R$${pricePerKm} = R$${totalValue}`);
      
      return {
        pricePerKm,
        totalValue,
      };
    }
  }

  // Supplier operations
  async getSuppliers(): Promise<Supplier[]> {
    return await db.select().from(suppliers).orderBy(suppliers.name);
  }

  async getSupplier(id: number): Promise<Supplier | undefined> {
    const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, id));
    return supplier;
  }

  async createSupplier(data: InsertSupplier): Promise<Supplier> {
    const [supplier] = await db.insert(suppliers).values(data).returning();
    return supplier;
  }

  async updateSupplier(id: number, data: Partial<InsertSupplier>): Promise<Supplier> {
    const [supplier] = await db
      .update(suppliers)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(suppliers.id, id))
      .returning();
    return supplier;
  }

  async deleteSupplier(id: number): Promise<void> {
    await db.delete(suppliers).where(eq(suppliers.id, id));
  }

  // Expense operations
  async getExpenses(limit: number = 50, offset: number = 0, filters?: {
    search?: string;
    category?: string;
    status?: string;
  }): Promise<{ expenses: ExpenseWithSupplier[]; total: number }> {
    let query = db
      .select({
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
          type: suppliers.type,
        },
      })
      .from(expenses)
      .leftJoin(suppliers, eq(expenses.supplierId, suppliers.id));

    const conditions = [];

    if (filters?.search) {
      conditions.push(
        or(
          ilike(expenses.description, `%${filters.search}%`),
          ilike(suppliers.name, `%${filters.search}%`)
        )
      );
    }

    if (filters?.category && filters.category !== 'all') {
      conditions.push(eq(expenses.category, filters.category));
    }

    if (filters?.status && filters.status !== 'all') {
      conditions.push(eq(expenses.status, filters.status));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const expensesResult = await query
      .orderBy(desc(expenses.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(expenses)
      .leftJoin(suppliers, eq(expenses.supplierId, suppliers.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return {
      expenses: expensesResult,
      total: count,
    };
  }

  async getExpense(id: number): Promise<ExpenseWithSupplier | undefined> {
    const [expense] = await db
      .select({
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
          type: suppliers.type,
        },
      })
      .from(expenses)
      .leftJoin(suppliers, eq(expenses.supplierId, suppliers.id))
      .where(eq(expenses.id, id));
    return expense;
  }

  async createExpense(data: InsertExpense): Promise<Expense> {
    const [expense] = await db.insert(expenses).values(data).returning();
    return expense;
  }

  async updateExpense(id: number, data: Partial<InsertExpense>): Promise<Expense> {
    const [expense] = await db
      .update(expenses)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(expenses.id, id))
      .returning();
    return expense;
  }

  async deleteExpense(id: number): Promise<void> {
    await db.delete(expenses).where(eq(expenses.id, id));
  }


  async getExpensesByDateRange(startDate: string, endDate: string): Promise<ExpenseWithSupplier[]> {
    return await db
      .select({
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
          type: suppliers.type,
        },
      })
      .from(expenses)
      .leftJoin(suppliers, eq(expenses.supplierId, suppliers.id))
      .where(
        and(
          gte(expenses.expenseDate, startDate),
          lte(expenses.expenseDate, endDate)
        )
      )
      .orderBy(desc(expenses.expenseDate));
  }

  async approveExpense(id: number): Promise<Expense> {
    const [expense] = await db
      .update(expenses)
      .set({ status: 'approved', updatedAt: new Date() })
      .where(eq(expenses.id, id))
      .returning();
    return expense;
  }

  async rejectExpense(id: number): Promise<Expense> {
    const [expense] = await db
      .update(expenses)
      .set({ status: 'rejected', updatedAt: new Date() })
      .where(eq(expenses.id, id))
      .returning();
    return expense;
  }

  async getFinancialDataByDateRange(startDateStr: string, endDateStr: string): Promise<any[]> {
    console.log(`[FINANCIAL DATA] Querying from ${startDateStr} to ${endDateStr}`);
    
    // First check what data we have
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
          SUM(COALESCE(transporter_fee::numeric, 0)) as total_revenue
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

    // Process results same as existing function
    const revenueMap = new Map();
    const expenseMap = new Map();

    revenueResults.rows.forEach((row: any) => {
      const month = this.formatMonthName(row.month);
      revenueMap.set(month, parseFloat(row.total_revenue) || 0);
    });

    expenseResults.rows.forEach((row: any) => {
      const month = this.formatMonthName(row.month);
      expenseMap.set(month, parseFloat(row.total_expenses) || 0);
    });

    // Generate all months between start and end dates
    const months = this.generateMonthsBetweenDates(startDateStr, endDateStr);
    
    return months.map(month => {
      const revenue = revenueMap.get(month) || 0;
      const expenses = expenseMap.get(month) || 0;
      const profit = revenue - expenses;
      
      return {
        month,
        revenue,
        expenses,
        profit
      };
    });
  }

  private generateMonthsBetweenDates(startDateStr: string, endDateStr: string): string[] {
    const months = [];
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    
    const current = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    const end = new Date(endDate.getFullYear(), endDate.getMonth(), 1);
    
    while (current <= end) {
      const monthStr = current.toISOString().substring(0, 7); // YYYY-MM format
      months.push(this.formatMonthName(monthStr));
      current.setMonth(current.getMonth() + 1);
    }
    
    return months;
  }

  async getFinancialDataByMonths(months: number): Promise<any[]> {
    // Get current date and calculate start date
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    
    // Format dates for SQL
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];
    
    return this.getFinancialDataByDateRange(startDateStr, endDateStr);
  }

  private formatMonthName(monthStr: string): string {
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('pt-BR', { 
      month: 'short', 
      year: 'numeric' 
    });
  }

  // Keep the old implementation for backward compatibility
  async getFinancialDataByMonthsOld(months: number): Promise<any[]> {
    // Get current date and calculate start date
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    
    // Format dates for SQL
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];
    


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

    // Combine data by month
    const monthlyData: { [key: string]: { month: string; revenue: number; expenses: number } } = {};
    
    // Initialize all months in range
    for (let i = 0; i < months; i++) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthKey = date.toISOString().substring(0, 7);
      monthlyData[monthKey] = {
        month: monthKey,
        revenue: 0,
        expenses: 0
      };
    }

    // Add revenue data
    revenueResults.rows.forEach((row: any) => {
      if (monthlyData[row.month]) {
        monthlyData[row.month].revenue = parseFloat(row.total_revenue) || 0;
      }
    });

    // Add expense data
    expenseResults.rows.forEach((row: any) => {
      if (monthlyData[row.month]) {
        monthlyData[row.month].expenses = parseFloat(row.total_expenses) || 0;
      }
    });

    // Convert to array and sort
    return Object.values(monthlyData)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map(item => ({
        month: new Date(item.month + '-01').toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
        revenue: item.revenue,
        expenses: item.expenses,
        profit: item.revenue - item.expenses
      }));
  }

  // Admin user operations (in-memory storage)
  async getAllAdminUsers(): Promise<any[]> {
    return adminUsers;
  }

  async getAdminUserByUsername(username: string): Promise<any | undefined> {
    return adminUsers.find(user => user.username === username);
  }

  async createAdminUser(userData: any): Promise<any> {
    const newUser = {
      id: Date.now().toString(),
      username: userData.username,
      password: userData.password, // In production, hash this
      role: userData.role,
      isActive: userData.isActive || 'true',
      createdAt: new Date().toISOString()
    };
    
    adminUsers.push(newUser);
    return newUser;
  }

  async updateAdminUserStatus(id: string, isActive: string): Promise<any> {
    const userIndex = adminUsers.findIndex(user => user.id === id);
    if (userIndex === -1) {
      throw new Error('User not found');
    }
    
    adminUsers[userIndex].isActive = isActive;
    return adminUsers[userIndex];
  }

  async deleteAdminUser(id: string): Promise<void> {
    const userIndex = adminUsers.findIndex(user => user.id === id);
    if (userIndex === -1) {
      throw new Error('User not found');
    }
    
    adminUsers.splice(userIndex, 1);
  }

  // Custom Routes operations
  async getCustomRoutes(): Promise<CustomRoute[]> {
    return await db.select().from(customRoutes).where(eq(customRoutes.active, true)).orderBy(desc(customRoutes.createdAt));
  }

  async getCustomRoute(id: number): Promise<CustomRoute | undefined> {
    const [route] = await db.select().from(customRoutes).where(eq(customRoutes.id, id));
    return route;
  }

  async createCustomRoute(route: InsertCustomRoute): Promise<CustomRoute> {
    const [newRoute] = await db.insert(customRoutes).values(route).returning();
    return newRoute;
  }

  async updateCustomRoute(id: number, route: Partial<InsertCustomRoute>): Promise<CustomRoute> {
    const [updatedRoute] = await db
      .update(customRoutes)
      .set({ ...route, updatedAt: new Date() })
      .where(eq(customRoutes.id, id))
      .returning();
    return updatedRoute;
  }

  async deleteCustomRoute(id: number): Promise<void> {
    await db.delete(customRoutes).where(eq(customRoutes.id, id));
  }

  // Freight Expenses operations
  async getFreightExpenses(freightId: number): Promise<FreightExpense[]> {
    return await db.select().from(freightExpenses).where(eq(freightExpenses.freightId, freightId)).orderBy(desc(freightExpenses.expenseDate));
  }

  async createFreightExpense(expense: InsertFreightExpense): Promise<FreightExpense> {
    const [newExpense] = await db.insert(freightExpenses).values(expense).returning();
    return newExpense;
  }

  async updateFreightExpense(id: number, expense: Partial<InsertFreightExpense>): Promise<FreightExpense> {
    const [updatedExpense] = await db
      .update(freightExpenses)
      .set({ ...expense, updatedAt: new Date() })
      .where(eq(freightExpenses.id, id))
      .returning();
    return updatedExpense;
  }

  async deleteFreightExpense(id: number): Promise<void> {
    await db.delete(freightExpenses).where(eq(freightExpenses.id, id));
  }

  // Additional freight operations for reports  
  async getFreightsByDriver(driverId: number, startDate?: string, endDate?: string): Promise<Freight[]> {
    const conditions = [eq(freights.driverId, driverId)];
    
    if (startDate) {
      conditions.push(gte(freights.freightDate, startDate));
    }
    
    if (endDate) {
      conditions.push(lte(freights.freightDate, endDate));
    }

    return await db
      .select()
      .from(freights)
      .where(and(...conditions))
      .orderBy(desc(freights.freightDate));
  }

  // System settings operations
  async getSystemSettings(): Promise<SystemSetting[]> {
    return await db.select().from(systemSettings).orderBy(desc(systemSettings.updatedAt));
  }

  async getSystemSetting(key: string): Promise<SystemSetting | undefined> {
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return setting;
  }

  async updateSystemSetting(key: string, value: string, updatedBy: string): Promise<SystemSetting> {
    // Try to update existing setting first
    const [updatedSetting] = await db
      .update(systemSettings)
      .set({ 
        value,
        updatedBy,
        updatedAt: new Date() 
      })
      .where(eq(systemSettings.key, key))
      .returning();

    // If no setting exists, create one
    if (!updatedSetting) {
      const [newSetting] = await db
        .insert(systemSettings)
        .values({
          key,
          value,
          updatedBy,
          description: key === 'master_password' ? 'Senha master para operações administrativas' : null,
        })
        .returning();
      return newSetting;
    }

    return updatedSetting;
  }

  async createSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting> {
    const [newSetting] = await db.insert(systemSettings).values(setting).returning();
    return newSetting;
  }
}

export const storage = new DatabaseStorage();
