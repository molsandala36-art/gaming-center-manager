import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import path from 'path';

console.log('Server script loaded');

async function startServer() {
  console.log('Starting server function...');
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server });
  const PORT = 3000;

  app.use(express.json());

  // Lazy load DB to prevent crash on startup
  let db: any;
  try {
    console.log('Loading database...');
    const dbModule = await import('./src/db.ts');
    db = dbModule.default;
    console.log('Database loaded successfully');
  } catch (err) {
    console.error('Failed to load database:', err);
  }

  // Health check
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  // WebSocket broadcast helper
  const broadcast = (data: any) => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  };

  // --- API Routes ---

  // Settings
  app.get('/api/settings', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const settings = db.prepare('SELECT * FROM settings').all();
    const settingsObj = settings.reduce((acc: any, s: any) => {
      acc[s.key] = s.value;
      return acc;
    }, {});
    res.json(settingsObj);
  });

  app.post('/api/settings', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { key, value } = req.body;
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
    broadcast({ type: 'UPDATE_SETTINGS' });
    res.json({ success: true });
  });

  // Auth
  app.post('/api/login', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { username, password } = req.body;
    // Case-insensitive username check
    const user = db.prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?) AND password = ?').get(username, password) as any;
    if (user) {
      res.json({ id: user.id, username: user.username, role: user.role });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  });

  // Customers
  app.get('/api/customers', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const customers = db.prepare('SELECT * FROM customers ORDER BY points DESC').all();
    res.json(customers);
  });

  app.post('/api/customers', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { name, phone } = req.body;
    try {
      const result = db.prepare('INSERT INTO customers (name, phone) VALUES (?, ?)').run(name, phone);
      res.json({ id: result.lastInsertRowid });
    } catch (e) {
      res.status(400).json({ error: 'Phone number already exists' });
    }
  });

  app.get('/api/customers/:id', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
    res.json(customer);
  });

  // Devices
  app.get('/api/devices', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const devices = db.prepare(`
      SELECT d.*, s.start_time, s.id as session_id, c.name as customer_name 
      FROM devices d 
      LEFT JOIN sessions s ON d.current_session_id = s.id AND s.status = 'active'
      LEFT JOIN customers c ON s.customer_id = c.id
    `).all();
    res.json(devices);
  });

  app.post('/api/devices', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { name, type } = req.body;
    try {
      db.prepare('INSERT INTO devices (name, type) VALUES (?, ?)').run(name, type);
      broadcast({ type: 'UPDATE_DEVICES' });
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: 'Device name already exists' });
    }
  });

  app.put('/api/devices/:id', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { name, type } = req.body;
    try {
      db.prepare('UPDATE devices SET name = ?, type = ? WHERE id = ?').run(name, type, req.params.id);
      broadcast({ type: 'UPDATE_DEVICES' });
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: 'Device name already exists' });
    }
  });

  app.delete('/api/devices/:id', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    db.prepare('DELETE FROM devices WHERE id = ?').run(req.params.id);
    broadcast({ type: 'UPDATE_DEVICES' });
    res.json({ success: true });
  });

  app.post('/api/sessions/start', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { deviceId, customerId } = req.body;
    const result = db.transaction(() => {
      const session = db.prepare('INSERT INTO sessions (device_id, customer_id) VALUES (?, ?)').run(deviceId, customerId || null);
      db.prepare('UPDATE devices SET status = \'occupied\', current_session_id = ? WHERE id = ?').run(session.lastInsertRowid, deviceId);
      return session.lastInsertRowid;
    })();
    broadcast({ type: 'UPDATE_DEVICES' });
    res.json({ sessionId: result });
  });

  app.post('/api/sessions/stop', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { sessionId, deviceId, totalPrice } = req.body;
    db.transaction(() => {
      const session = db.prepare('SELECT customer_id FROM sessions WHERE id = ?').get(sessionId) as any;
      db.prepare('UPDATE sessions SET end_time = CURRENT_TIMESTAMP, total_price = ?, status = \'completed\' WHERE id = ?').run(totalPrice, sessionId);
      db.prepare('UPDATE devices SET status = \'available\', current_session_id = NULL WHERE id = ?').run(deviceId);
      db.prepare('INSERT INTO sales (total_amount, type, customer_id) VALUES (?, \'session\', ?)').run(totalPrice, session?.customer_id || null);
      
      if (session?.customer_id) {
        const pointsEarned = Math.floor(totalPrice / 10);
        db.prepare('UPDATE customers SET points = points + ?, total_spent = total_spent + ? WHERE id = ?')
          .run(pointsEarned, totalPrice, session.customer_id);
        
        // Update tier
        const customer = db.prepare('SELECT points FROM customers WHERE id = ?').get(session.customer_id) as any;
        let tier = 'Bronze';
        if (customer.points > 500) tier = 'Gold';
        else if (customer.points > 100) tier = 'Silver';
        db.prepare('UPDATE customers SET tier = ? WHERE id = ?').run(tier, session.customer_id);
      }
    })();
    broadcast({ type: 'UPDATE_DEVICES' });
    broadcast({ type: 'UPDATE_DASHBOARD' });
    broadcast({ type: 'UPDATE_CUSTOMERS' });
    res.json({ success: true });
  });

  // Inventory & Buffet
  app.get('/api/inventory', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const items = db.prepare('SELECT * FROM inventory').all();
    res.json(items);
  });

  app.post('/api/inventory', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { name, price, stock, category } = req.body;
    try {
      db.prepare('INSERT INTO inventory (name, price, stock, category) VALUES (?, ?, ?, ?)').run(name, price, stock, category);
      broadcast({ type: 'UPDATE_INVENTORY' });
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: 'Item name already exists' });
    }
  });

  app.delete('/api/inventory/:id', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    db.prepare('DELETE FROM inventory WHERE id = ?').run(req.params.id);
    broadcast({ type: 'UPDATE_INVENTORY' });
    res.json({ success: true });
  });

  app.post('/api/inventory/update', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { id, stock, price } = req.body;
    db.prepare('UPDATE inventory SET stock = ?, price = ? WHERE id = ?').run(stock, price, id);
    broadcast({ type: 'UPDATE_INVENTORY' });
    res.json({ success: true });
  });

  app.post('/api/buffet/order', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { sessionId, customerId, items } = req.body; // items: [{id, quantity, price}]
    db.transaction(() => {
      let total = 0;
      for (const item of items) {
        db.prepare('INSERT INTO session_items (session_id, item_id, quantity, price_at_time) VALUES (?, ?, ?, ?)')
          .run(sessionId, item.id, item.quantity, item.price);
        db.prepare('UPDATE inventory SET stock = stock - ? WHERE id = ?').run(item.quantity, item.id);
        total += item.price * item.quantity;
      }
      
      const targetCustomerId = customerId || (sessionId ? (db.prepare('SELECT customer_id FROM sessions WHERE id = ?').get(sessionId) as any)?.customer_id : null);

      if (!sessionId) {
        db.prepare('INSERT INTO sales (total_amount, type, customer_id) VALUES (?, \'buffet_direct\', ?)').run(total, targetCustomerId);
      }

      if (targetCustomerId) {
        const pointsEarned = Math.floor(total / 10);
        db.prepare('UPDATE customers SET points = points + ?, total_spent = total_spent + ? WHERE id = ?')
          .run(pointsEarned, total, targetCustomerId);
        
        // Update tier
        const customer = db.prepare('SELECT points FROM customers WHERE id = ?').get(targetCustomerId) as any;
        let tier = 'Bronze';
        if (customer.points > 500) tier = 'Gold';
        else if (customer.points > 100) tier = 'Silver';
        db.prepare('UPDATE customers SET tier = ? WHERE id = ?').run(tier, targetCustomerId);
      }
    })();
    broadcast({ type: 'UPDATE_INVENTORY' });
    broadcast({ type: 'UPDATE_DASHBOARD' });
    broadcast({ type: 'UPDATE_CUSTOMERS' });
    res.json({ success: true });
  });

  app.get('/api/sessions/:id/items', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const items = db.prepare(`
      SELECT si.*, i.name 
      FROM session_items si 
      JOIN inventory i ON si.item_id = i.id 
      WHERE si.session_id = ?
    `).all(req.params.id);
    res.json(items);
  });

  // Dashboard Analytics
  app.get('/api/analytics', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const dailySales = db.prepare(`
      SELECT date(timestamp) as date, SUM(total_amount) as total 
      FROM sales 
      GROUP BY date(timestamp) 
      ORDER BY date DESC LIMIT 7
    `).all();
    
    const stats = db.prepare(`
      SELECT 
        (SELECT SUM(total_amount) FROM sales WHERE date(timestamp) = date('now')) as today_revenue,
        (SELECT COUNT(*) FROM sessions WHERE status = 'active') as active_sessions,
        (SELECT COUNT(*) FROM devices WHERE status = 'available') as available_devices
    `).get();

    res.json({ dailyLabels: dailySales || [], stats: stats || {} });
  });

  // User Management
  app.get('/api/users', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const users = db.prepare('SELECT id, username, role FROM users').all();
    res.json(users);
  });

  app.post('/api/users', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { username, password, role } = req.body;
    try {
      db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(username, password, role);
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: 'Username already exists' });
    }
  });

  app.put('/api/users/:id', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    const { username, password, role } = req.body;
    if (password) {
      db.prepare('UPDATE users SET username = ?, password = ?, role = ? WHERE id = ?').run(username, password, role, req.params.id);
    } else {
      db.prepare('UPDATE users SET username = ?, role = ? WHERE id = ?').run(username, role, req.params.id);
    }
    res.json({ success: true });
  });

  app.delete('/api/users/:id', (req, res) => {
    if (!db) return res.status(500).json({ error: 'Database not available' });
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Vite middleware for development
  console.log('Setting up middleware...');
  if (process.env.NODE_ENV !== 'production') {
    console.log('Using Vite middleware (Development)');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log('Serving static files (Production)');
    app.use(express.static('dist'));
    app.get('*', (req, res) => res.sendFile(path.resolve('dist/index.html')));
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
