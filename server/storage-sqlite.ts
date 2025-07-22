import { IStorage } from './storage';
import { db, sqlite } from './db-sqlite.js';
import * as schema from '@shared/schema';
import { eq, desc, and, gte, lte, sql, like } from 'drizzle-orm';

export class SQLiteStorage implements IStorage {
  // Admin Users
  async createAdminUser(userData: any): Promise<any> {
    const id = Math.random().toString(36).substr(2, 9);
    const user = { id, ...userData };
    
    const stmt = sqlite.prepare(`
      INSERT INTO admin_users (id, username, password, role, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `);
    
    stmt.run(user.id, user.username, user.password, user.role, user.isActive);
    return user;
  }

  async getAdminUserByUsername(username: string): Promise<any> {
    const stmt = sqlite.prepare('SELECT * FROM admin_users WHERE username = ?');
    return stmt.get(username);
  }

  async getAllAdminUsers(): Promise<any[]> {
    const stmt = sqlite.prepare('SELECT * FROM admin_users ORDER BY created_at DESC');
    return stmt.all();
  }

  async updateAdminUserStatus(id: string, isActive: string): Promise<any> {
    const stmt = sqlite.prepare('UPDATE admin_users SET is_active = ? WHERE id = ?');
    stmt.run(isActive, id);
    return this.getAdminUserById(id);
  }

  async getAdminUserById(id: string): Promise<any> {
    const stmt = sqlite.prepare('SELECT * FROM admin_users WHERE id = ?');
    return stmt.get(id);
  }

  async deleteAdminUser(id: string): Promise<boolean> {
    const stmt = sqlite.prepare('DELETE FROM admin_users WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // Suppliers
  async createSupplier(supplierData: any): Promise<any> {
    const stmt = sqlite.prepare(`
      INSERT INTO suppliers (name, document, email, phone, address, city, state, zip_code)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      supplierData.name,
      supplierData.document,
      supplierData.email,
      supplierData.phone,
      supplierData.address,
      supplierData.city,
      supplierData.state,
      supplierData.zipCode
    );
    
    return { id: result.lastInsertRowid, ...supplierData };
  }

  async getSuppliers(): Promise<any[]> {
    const stmt = sqlite.prepare('SELECT * FROM suppliers ORDER BY name');
    return stmt.all();
  }

  // Customers
  async createCustomer(customerData: any): Promise<any> {
    const stmt = sqlite.prepare(`
      INSERT INTO customers (name, document, email, phone, address, city, state, zip_code)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      customerData.name,
      customerData.document,
      customerData.email,
      customerData.phone,
      customerData.address,
      customerData.city,
      customerData.state,
      customerData.zipCode
    );
    
    return { id: result.lastInsertRowid, ...customerData };
  }

  async getCustomers(): Promise<any[]> {
    const stmt = sqlite.prepare('SELECT * FROM customers ORDER BY name');
    return stmt.all();
  }

  async updateCustomer(id: number, customerData: any): Promise<any> {
    const stmt = sqlite.prepare(`
      UPDATE customers 
      SET name = ?, document = ?, email = ?, phone = ?, address = ?, city = ?, state = ?, zip_code = ?
      WHERE id = ?
    `);
    
    stmt.run(
      customerData.name,
      customerData.document,
      customerData.email,
      customerData.phone,
      customerData.address,
      customerData.city,
      customerData.state,
      customerData.zipCode,
      id
    );
    
    return { id, ...customerData };
  }

  async deleteCustomer(id: number): Promise<boolean> {
    const stmt = sqlite.prepare('DELETE FROM customers WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // Drivers
  async createDriver(driverData: any): Promise<any> {
    const stmt = sqlite.prepare(`
      INSERT INTO drivers (name, document, license_number, license_category, phone, email, address, city, state)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      driverData.name,
      driverData.document,
      driverData.licenseNumber,
      driverData.licenseCategory,
      driverData.phone,
      driverData.email,
      driverData.address,
      driverData.city,
      driverData.state
    );
    
    return { id: result.lastInsertRowid, ...driverData };
  }

  async getDrivers(): Promise<any[]> {
    const stmt = sqlite.prepare('SELECT * FROM drivers ORDER BY name');
    return stmt.all();
  }

  async updateDriver(id: number, driverData: any): Promise<any> {
    const stmt = sqlite.prepare(`
      UPDATE drivers 
      SET name = ?, document = ?, license_number = ?, license_category = ?, phone = ?, email = ?, address = ?, city = ?, state = ?
      WHERE id = ?
    `);
    
    stmt.run(
      driverData.name,
      driverData.document,
      driverData.licenseNumber,
      driverData.licenseCategory,
      driverData.phone,
      driverData.email,
      driverData.address,
      driverData.city,
      driverData.state,
      id
    );
    
    return { id, ...driverData };
  }

  async deleteDriver(id: number): Promise<boolean> {
    const stmt = sqlite.prepare('DELETE FROM drivers WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // Vehicles
  async createVehicle(vehicleData: any): Promise<any> {
    const stmt = sqlite.prepare(`
      INSERT INTO vehicles (license_plate, model, brand, year, capacity, fuel_type)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      vehicleData.licensePlate,
      vehicleData.model,
      vehicleData.brand,
      vehicleData.year,
      vehicleData.capacity,
      vehicleData.fuelType
    );
    
    return { id: result.lastInsertRowid, ...vehicleData };
  }

  async getVehicles(): Promise<any[]> {
    const stmt = sqlite.prepare('SELECT * FROM vehicles ORDER BY license_plate');
    return stmt.all();
  }

  async updateVehicle(id: number, vehicleData: any): Promise<any> {
    const stmt = sqlite.prepare(`
      UPDATE vehicles 
      SET license_plate = ?, model = ?, brand = ?, year = ?, capacity = ?, fuel_type = ?
      WHERE id = ?
    `);
    
    stmt.run(
      vehicleData.licensePlate,
      vehicleData.model,
      vehicleData.brand,
      vehicleData.year,
      vehicleData.capacity,
      vehicleData.fuelType,
      id
    );
    
    return { id, ...vehicleData };
  }

  async deleteVehicle(id: number): Promise<boolean> {
    const stmt = sqlite.prepare('DELETE FROM vehicles WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // Expenses
  async createExpense(expenseData: any): Promise<any> {
    const stmt = sqlite.prepare(`
      INSERT INTO expenses (supplier_id, description, amount, category, expense_date, payment_date, invoice_number, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      expenseData.supplierId,
      expenseData.description,
      expenseData.amount,
      expenseData.category,
      expenseData.expenseDate,
      expenseData.paymentDate,
      expenseData.invoiceNumber,
      expenseData.notes,
      expenseData.status || 'pending'
    );
    
    return { id: result.lastInsertRowid, ...expenseData };
  }

  async getExpenses(limit = 50, offset = 0, category?: string): Promise<any> {
    let query = `
      SELECT e.*, s.name as supplier_name
      FROM expenses e
      LEFT JOIN suppliers s ON e.supplier_id = s.id
    `;
    
    const params: any[] = [];
    
    if (category && category !== 'all') {
      query += ` WHERE e.category = ?`;
      params.push(category);
    }
    
    query += ` ORDER BY e.created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);
    
    const stmt = sqlite.prepare(query);
    const expenses = stmt.all(...params);
    
    // Get total count
    let countQuery = `SELECT COUNT(*) as count FROM expenses`;
    const countParams: any[] = [];
    
    if (category && category !== 'all') {
      countQuery += ` WHERE category = ?`;
      countParams.push(category);
    }
    
    const countStmt = sqlite.prepare(countQuery);
    const totalResult = countStmt.get(...countParams) as any;
    
    return {
      expenses: expenses.map(expense => ({
        ...expense,
        supplier: expense.supplier_name ? { name: expense.supplier_name } : null
      })),
      total: totalResult.count
    };
  }

  async approveExpense(id: number): Promise<boolean> {
    const stmt = sqlite.prepare('UPDATE expenses SET status = ? WHERE id = ?');
    const result = stmt.run('approved', id);
    return result.changes > 0;
  }

  async rejectExpense(id: number): Promise<boolean> {
    const stmt = sqlite.prepare('UPDATE expenses SET status = ? WHERE id = ?');
    const result = stmt.run('rejected', id);
    return result.changes > 0;
  }

  async deleteExpense(id: number): Promise<boolean> {
    const stmt = sqlite.prepare('DELETE FROM expenses WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // Dashboard KPIs
  async getDashboardKPIs(): Promise<any> {
    const today = new Date().toISOString().split('T')[0];
    const monthStart = new Date().toISOString().slice(0, 7) + '-01';
    
    // Get deliveries today (delivered orders + approved freights today)
    const ordersToday = sqlite.prepare(`
      SELECT COUNT(*) as count FROM orders 
      WHERE status = 'delivered' AND DATE(delivery_date) = ?
    `).get(today) as any;
    
    const freightsToday = sqlite.prepare(`
      SELECT COUNT(*) as count FROM freights 
      WHERE status = 'approved' AND DATE(approved_at) = ?
    `).get(today) as any;
    
    // Get in transit count
    const inTransit = sqlite.prepare(`
      SELECT COUNT(*) as count FROM orders 
      WHERE status = 'in_transit'
    `).get() as any;
    
    // Get pending count
    const pending = sqlite.prepare(`
      SELECT COUNT(*) as count FROM orders 
      WHERE status = 'pending'
    `).get() as any;
    
    // Get monthly revenue
    const monthlyRevenue = sqlite.prepare(`
      SELECT 
        COALESCE(SUM(CAST(total_amount AS REAL)), 0) as revenue
      FROM orders 
      WHERE status = 'delivered' 
        AND delivery_date >= ? 
        AND delivery_date < date(?, '+1 month')
    `).get(monthStart, monthStart) as any;
    
    const monthlyFreightRevenue = sqlite.prepare(`
      SELECT 
        COALESCE(SUM(CAST(total_value AS REAL)), 0) as revenue
      FROM freights 
      WHERE status = 'approved' 
        AND approved_at >= ? 
        AND approved_at < date(?, '+1 month')
    `).get(monthStart, monthStart) as any;
    
    return {
      deliveriesToday: (ordersToday.count || 0) + (freightsToday.count || 0),
      inTransit: inTransit.count || 0,
      pending: pending.count || 0,
      revenue: (monthlyRevenue.revenue || 0) + (monthlyFreightRevenue.revenue || 0)
    };
  }

  // Financial Data
  async getFinancialDataByMonths(months: number): Promise<any[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(endDate.getMonth() - months + 1);
    startDate.setDate(1);
    
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];
    
    // Generate month array
    const monthsArray = [];
    const current = new Date(startDate);
    
    while (current <= endDate) {
      monthsArray.push({
        key: current.toISOString().slice(0, 7),
        label: current.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })
      });
      current.setMonth(current.getMonth() + 1);
    }
    
    // Get revenue by month
    const revenueStmt = sqlite.prepare(`
      SELECT 
        strftime('%Y-%m', delivery_date) as month,
        COALESCE(SUM(CAST(total_amount AS REAL)), 0) as revenue
      FROM orders 
      WHERE status = 'delivered' 
        AND delivery_date >= ? 
        AND delivery_date <= ?
      GROUP BY strftime('%Y-%m', delivery_date)
      
      UNION ALL
      
      SELECT 
        strftime('%Y-%m', approved_at) as month,
        COALESCE(SUM(CAST(total_value AS REAL)), 0) as revenue
      FROM freights 
      WHERE status = 'approved' 
        AND approved_at >= ? 
        AND approved_at <= ?
      GROUP BY strftime('%Y-%m', approved_at)
    `);
    
    const revenueResults = revenueStmt.all(startDateStr, endDateStr, startDateStr, endDateStr);
    
    // Get expenses by month
    const expenseStmt = sqlite.prepare(`
      SELECT 
        strftime('%Y-%m', expense_date) as month,
        COALESCE(SUM(CAST(amount AS REAL)), 0) as expenses
      FROM expenses 
      WHERE status = 'approved' 
        AND expense_date >= ? 
        AND expense_date <= ?
      GROUP BY strftime('%Y-%m', expense_date)
    `);
    
    const expenseResults = expenseStmt.all(startDateStr, endDateStr);
    
    // Combine data
    const revenueMap = new Map();
    const expenseMap = new Map();
    
    revenueResults.forEach((row: any) => {
      if (row.month) {
        revenueMap.set(row.month, (revenueMap.get(row.month) || 0) + row.revenue);
      }
    });
    
    expenseResults.forEach((row: any) => {
      if (row.month) {
        expenseMap.set(row.month, row.expenses);
      }
    });
    
    return monthsArray.map(month => {
      const revenue = revenueMap.get(month.key) || 0;
      const expenses = expenseMap.get(month.key) || 0;
      return {
        month: month.label,
        revenue,
        expenses,
        profit: revenue - expenses
      };
    });
  }

  // Placeholder methods for compatibility
  async getOrders(limit?: number, offset?: number): Promise<any> {
    const stmt = sqlite.prepare(`
      SELECT o.*, c.name as customer_name, d.name as driver_name, v.license_plate as vehicle_plate
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN drivers d ON o.driver_id = d.id
      LEFT JOIN vehicles v ON o.vehicle_id = v.id
      ORDER BY o.created_at DESC
      LIMIT ? OFFSET ?
    `);
    
    const orders = stmt.all(limit || 50, offset || 0);
    
    const countStmt = sqlite.prepare('SELECT COUNT(*) as count FROM orders');
    const total = (countStmt.get() as any).count;
    
    return {
      orders: orders.map(order => ({
        ...order,
        customer: order.customer_name ? { name: order.customer_name } : null,
        driver: order.driver_name ? { name: order.driver_name } : null,
        vehicle: order.vehicle_plate ? { licensePlate: order.vehicle_plate } : null
      })),
      total
    };
  }

  async getFreights(limit?: number, offset?: number): Promise<any> {
    const stmt = sqlite.prepare(`
      SELECT f.*, d.name as driver_name, v.license_plate as vehicle_plate
      FROM freights f
      LEFT JOIN drivers d ON f.driver_id = d.id
      LEFT JOIN vehicles v ON f.vehicle_id = v.id
      ORDER BY f.created_at DESC
      LIMIT ? OFFSET ?
    `);
    
    const freights = stmt.all(limit || 50, offset || 0);
    
    const countStmt = sqlite.prepare('SELECT COUNT(*) as count FROM freights');
    const total = (countStmt.get() as any).count;
    
    return {
      freights: freights.map(freight => ({
        ...freight,
        driver: freight.driver_name ? { name: freight.driver_name } : null,
        vehicle: freight.vehicle_plate ? { licensePlate: freight.vehicle_plate } : null
      })),
      total
    };
  }

  // Add other required methods as stubs
  async createOrder(orderData: any): Promise<any> { return {}; }
  async updateOrder(id: number, orderData: any): Promise<any> { return {}; }
  async deleteOrder(id: number): Promise<boolean> { return false; }
  async createFreight(freightData: any): Promise<any> { return {}; }
  async updateFreight(id: number, freightData: any): Promise<any> { return {}; }
  async deleteFreight(id: number): Promise<boolean> { return false; }
  async getFreightPriceTables(): Promise<any[]> { return []; }
  async createFreightPriceTable(tableData: any): Promise<any> { return {}; }
  async deleteFreightPriceTable(id: number): Promise<boolean> { return false; }
  async getActiveFreightPriceTable(): Promise<any> { return null; }
  async setActiveFreightPriceTable(id: number): Promise<boolean> { return false; }
  async getFreightsByDateRange(startDate: string, endDate: string, status?: string): Promise<any[]> { return []; }
  async approveFreight(id: number): Promise<boolean> { return false; }
  async rejectFreight(id: number): Promise<boolean> { return false; }
}