import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from '@shared/schema.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import os from 'os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Create data directory in user's app data folder
const userDataPath = path.join(os.homedir(), 'AppData', 'Local', 'LAD-TRANSPORTE');
const dbPath = path.join(userDataPath, 'database.db');

// Ensure directory exists
if (!fs.existsSync(userDataPath)) {
  fs.mkdirSync(userDataPath, { recursive: true });
}

console.log(`Database path: ${dbPath}`);

// Initialize SQLite database
const sqlite = new Database(dbPath);

// Enable foreign keys and WAL mode for better performance
sqlite.exec('PRAGMA foreign_keys = ON');
sqlite.exec('PRAGMA journal_mode = WAL');

// Create drizzle instance
export const db = drizzle(sqlite, { schema });

// Auto-run migrations on startup
try {
  migrate(db, { migrationsFolder: path.join(__dirname, '../migrations') });
  console.log('Database migrations completed successfully');
} catch (error) {
  console.log('No migrations to run or migration error:', error.message);
  
  // Initialize basic tables if no migrations exist
  initializeTables();
}

function initializeTables() {
  try {
    // Create tables manually if migrations don't exist
    sqlite.exec(`
      -- Users table for authentication
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE,
        first_name TEXT,
        last_name TEXT,
        profile_image_url TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Sessions table for authentication
      CREATE TABLE IF NOT EXISTS sessions (
        sid TEXT PRIMARY KEY,
        sess TEXT NOT NULL,
        expire DATETIME NOT NULL
      );

      -- Admin users table
      CREATE TABLE IF NOT EXISTS admin_users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'operator',
        is_active TEXT DEFAULT 'true',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Suppliers table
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

      -- Customers table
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

      -- Drivers table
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

      -- Vehicles table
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

      -- Orders table
      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT UNIQUE,
        customer_id INTEGER REFERENCES customers(id),
        driver_id INTEGER REFERENCES drivers(id),
        vehicle_id INTEGER REFERENCES vehicles(id),
        origin_address TEXT,
        origin_city TEXT,
        origin_state TEXT,
        destination_address TEXT,
        destination_city TEXT,
        destination_state TEXT,
        pickup_address TEXT,
        delivery_address TEXT,
        distance REAL,
        value TEXT,
        total_amount TEXT,
        status TEXT DEFAULT 'pending',
        pickup_date DATETIME,
        delivery_date DATETIME,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Expenses table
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

      -- Freights table
      CREATE TABLE IF NOT EXISTS freights (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        freight_number TEXT UNIQUE,
        driver_id INTEGER REFERENCES drivers(id),
        vehicle_id INTEGER REFERENCES vehicles(id),
        vehicle_type TEXT,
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

      -- Freight price tables
      CREATE TABLE IF NOT EXISTS freight_price_tables (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        vehicle_type TEXT NOT NULL,
        is_active INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Freight price ranges
      CREATE TABLE IF NOT EXISTS freight_price_ranges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        table_id INTEGER REFERENCES freight_price_tables(id) ON DELETE CASCADE,
        min_km REAL NOT NULL,
        max_km REAL,
        price_per_km TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better performance
      CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
      CREATE INDEX IF NOT EXISTS idx_expenses_supplier_id ON expenses(supplier_id);
      CREATE INDEX IF NOT EXISTS idx_expenses_status ON expenses(status);
      CREATE INDEX IF NOT EXISTS idx_freights_status ON freights(status);
    `);

    console.log('Tables initialized successfully');
  } catch (error) {
    console.error('Error initializing tables:', error);
  }
}

// Export the sqlite instance for direct queries if needed
export { sqlite };