import Database from 'better-sqlite3';
import { join } from 'path';

const db = new Database('gaming_center.db');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT DEFAULT 'staff'
  );

  CREATE TABLE IF NOT EXISTS devices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    type TEXT, -- 'PC', 'PS5', 'Xbox', etc.
    status TEXT DEFAULT 'available', -- 'available', 'occupied', 'maintenance'
    current_session_id INTEGER
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE,
    price REAL,
    stock INTEGER DEFAULT 0,
    category TEXT
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id INTEGER,
    customer_id INTEGER,
    start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    end_time DATETIME,
    total_price REAL DEFAULT 0,
    status TEXT DEFAULT 'active', -- 'active', 'completed'
    FOREIGN KEY (device_id) REFERENCES devices(id),
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS session_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER,
    item_id INTEGER,
    quantity INTEGER,
    price_at_time REAL,
    FOREIGN KEY (session_id) REFERENCES sessions(id),
    FOREIGN KEY (item_id) REFERENCES inventory(id)
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT UNIQUE,
    points INTEGER DEFAULT 0,
    total_spent REAL DEFAULT 0,
    tier TEXT DEFAULT 'Bronze', -- 'Bronze', 'Silver', 'Gold'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    total_amount REAL,
    type TEXT, -- 'session', 'buffet_direct'
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`);

// Helper to add columns if they don't exist
try { db.exec("ALTER TABLE sessions ADD COLUMN customer_id INTEGER REFERENCES customers(id)"); } catch (e) {}
try { db.exec("ALTER TABLE sales ADD COLUMN customer_id INTEGER REFERENCES customers(id)"); } catch (e) {}

// Seed initial data
try {
  console.log('Resetting admin user...');
  db.prepare("INSERT OR REPLACE INTO users (username, password, role) VALUES (?, ?, ?)").run('admin', 'admin123', 'admin');
  console.log('Admin user reset: admin / admin123');

  console.log('Seeding initial settings...');
  db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run('currency', 'EGP');
  console.log('Settings seeded');

  console.log('Seeding initial devices...');
  const devices = ['PC-01', 'PC-02', 'PC-03', 'PC-04', 'PS5-01', 'PS5-02'];
  const insertDevice = db.prepare('INSERT OR IGNORE INTO devices (name, type) VALUES (?, ?)');
  devices.forEach(name => {
    insertDevice.run(name, name.startsWith('PC') ? 'PC' : 'Console');
  });

  console.log('Seeding initial inventory...');
  const items = [
    { name: 'Pepsi', price: 15, stock: 50, category: 'Drinks' },
    { name: 'Water', price: 5, stock: 100, category: 'Drinks' },
    { name: 'Chips', price: 10, stock: 30, category: 'Snacks' },
    { name: 'Indomie', price: 25, stock: 20, category: 'Food' }
  ];
  const insertItem = db.prepare('INSERT OR IGNORE INTO inventory (name, price, stock, category) VALUES (?, ?, ?, ?)');
  items.forEach(item => {
    insertItem.run(item.name, item.price, item.stock, item.category);
  });
  console.log('Seeding completed successfully');
} catch (err) {
  console.error('Error during seeding:', err);
}

export default db;
