import express from 'express';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import os from 'os';
import cors from 'cors';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Create database directory
const userDataPath = path.join(os.homedir(), 'LAD-TRANSPORTE');
const dbPath = path.join(userDataPath, 'database.db');

if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true });
}

// Initialize SQLite
const db = new Database(dbPath);

// Enable foreign keys
db.exec('PRAGMA foreign_keys = ON');
db.exec('PRAGMA journal_mode = WAL');

// Initialize basic tables
db.exec(`
  -- Admin users
  CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'operator',
    is_active TEXT DEFAULT 'true',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Insert default admin
  INSERT OR IGNORE INTO admin_users (id, username, password, role) 
  VALUES ('admin', 'admin', 'admin123', 'admin');

  -- Customers
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    document TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Drivers
  CREATE TABLE IF NOT EXISTS drivers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    document TEXT,
    license_number TEXT,
    license_category TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Vehicles
  CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    license_plate TEXT NOT NULL UNIQUE,
    model TEXT,
    brand TEXT,
    year INTEGER,
    capacity REAL,
    fuel_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Orders
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE,
    customer_id INTEGER REFERENCES customers(id),
    driver_id INTEGER REFERENCES drivers(id),
    vehicle_id INTEGER REFERENCES vehicles(id),
    origin_address TEXT,
    destination_address TEXT,
    distance REAL,
    total_amount TEXT,
    status TEXT DEFAULT 'pending',
    pickup_date DATETIME,
    delivery_date DATETIME,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Suppliers
  CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    document TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Expenses
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id INTEGER REFERENCES suppliers(id),
    description TEXT NOT NULL,
    amount TEXT NOT NULL,
    category TEXT NOT NULL,
    expense_date DATE,
    payment_date DATE,
    invoice_number TEXT,
    notes TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- Freights
  CREATE TABLE IF NOT EXISTS freights (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    freight_number TEXT UNIQUE,
    driver_id INTEGER REFERENCES drivers(id),
    vehicle_id INTEGER REFERENCES vehicles(id),
    origin TEXT,
    destination TEXT,
    kilometers REAL,
    price_per_km TEXT,
    total_value TEXT,
    freight_date DATE,
    status TEXT DEFAULT 'pending',
    approved_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log('🖥️  LAD TRANSPORTE Desktop Mode');
console.log('💾 Database:', dbPath);

// Simple auth middleware
function isAuthenticated(req, res, next) {
  // For desktop version, simplified auth
  const authHeader = req.headers.authorization;
  if (authHeader === 'Bearer admin123' || req.query.token === 'admin123') {
    return next();
  }
  
  // For desktop, allow without strict auth
  next();
}

// Routes
app.get('/api/auth/user', (req, res) => {
  res.json({ 
    id: 'desktop-user', 
    email: 'admin@ladtransporte.local',
    firstName: 'Admin',
    lastName: 'Desktop'
  });
});

app.get('/api/dashboard/kpis', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  
  const deliveries = db.prepare(`
    SELECT COUNT(*) as count FROM orders 
    WHERE status = 'delivered' AND DATE(delivery_date) = ?
  `).get(today);
  
  const inTransit = db.prepare(`
    SELECT COUNT(*) as count FROM orders WHERE status = 'in_transit'
  `).get();
  
  const pending = db.prepare(`
    SELECT COUNT(*) as count FROM orders WHERE status = 'pending'
  `).get();
  
  res.json({
    deliveriesToday: deliveries.count || 0,
    inTransit: inTransit.count || 0,
    pending: pending.count || 0,
    revenue: 0
  });
});

app.get('/api/customers', (req, res) => {
  const customers = db.prepare('SELECT * FROM customers ORDER BY name').all();
  res.json(customers);
});

app.get('/api/drivers', (req, res) => {
  const drivers = db.prepare('SELECT * FROM drivers ORDER BY name').all();
  res.json(drivers);
});

app.get('/api/vehicles', (req, res) => {
  const vehicles = db.prepare('SELECT * FROM vehicles ORDER BY license_plate').all();
  res.json(vehicles);
});

app.get('/api/orders', (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, c.name as customer_name, d.name as driver_name, v.license_plate as vehicle_plate
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN drivers d ON o.driver_id = d.id
    LEFT JOIN vehicles v ON o.vehicle_id = v.id
    ORDER BY o.created_at DESC
  `).all();
  
  res.json({
    orders: orders.map(order => ({
      ...order,
      customer: order.customer_name ? { name: order.customer_name } : null,
      driver: order.driver_name ? { name: order.driver_name } : null,
      vehicle: order.vehicle_plate ? { licensePlate: order.vehicle_plate } : null
    })),
    total: orders.length
  });
});

app.get('/api/expenses', (req, res) => {
  const expenses = db.prepare(`
    SELECT e.*, s.name as supplier_name
    FROM expenses e
    LEFT JOIN suppliers s ON e.supplier_id = s.id
    ORDER BY e.created_at DESC
  `).all();
  
  res.json({
    expenses: expenses.map(expense => ({
      ...expense,
      supplier: expense.supplier_name ? { name: expense.supplier_name } : null
    })),
    total: expenses.length
  });
});

// Catch all - serve React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, '127.0.0.1', () => {
  console.log(`🚀 Servidor desktop rodando na porta ${PORT}`);
  console.log(`🌐 Acesse: http://127.0.0.1:${PORT}`);
});

export default server;