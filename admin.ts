import crypto from 'crypto';
import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { db, getWritableDir, hashSecret } from '../db.ts';
import { requireAdmin, sanitizeImageUrl } from '../middleware.ts';
import { normalizeIndianMobile } from '../smsOtp.ts';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

const UPLOADS_DIR = getWritableDir(
  path.resolve(process.cwd(), 'public', 'uploads'),
  '/tmp/edappadi-uploads'
);

// ================= SALES & DASHBOARD ANALYTICS =================
adminRouter.get('/stats', (_req, res) => {
  const totals = db
    .prepare(
      `SELECT
        COUNT(*) as totalOrders,
        SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END) as totalRevenue,
        SUM(CASE WHEN status = 'delivered' THEN total_amount ELSE 0 END) as collectedCodRevenue,
        SUM(CASE WHEN status IN ('placed', 'confirmed', 'packing', 'assigned', 'picked_up', 'out_for_delivery') THEN 1 ELSE 0 END) as activeOrders,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as deliveredOrders,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelledOrders,
        SUM(CASE WHEN date(created_at) = date('now') AND status != 'cancelled' THEN total_amount ELSE 0 END) as dailySales,
        SUM(CASE WHEN date(created_at) = date('now') AND status != 'cancelled' THEN 1 ELSE 0 END) as dailyOrders,
        SUM(CASE WHEN datetime(created_at) >= datetime('now', '-7 days') AND status != 'cancelled' THEN total_amount ELSE 0 END) as weeklySales,
        SUM(CASE WHEN datetime(created_at) >= datetime('now', '-30 days') AND status != 'cancelled' THEN total_amount ELSE 0 END) as monthlySales
       FROM orders`
    )
    .get();

  const counts = {
    products: (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c,
    lowStockProducts: (db.prepare('SELECT COUNT(*) as c FROM products WHERE stock <= 5').get() as { c: number }).c,
    categories: (db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number }).c,
    customers: (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'customer'").get() as { c: number }).c,
    deliveryPartners: (db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'delivery'").get() as { c: number }).c,
    pendingPartners: (
      db.prepare("SELECT COUNT(*) as c FROM delivery_partners WHERE approval_status = 'pending'").get() as {
        c: number;
      }
    ).c,
    activeLocations: (db.prepare('SELECT COUNT(*) as c FROM locations WHERE is_active = 1').get() as { c: number }).c,
  };

  const townBreakdown = db
    .prepare(
      `SELECT l.id, l.name_en, l.name_ta, l.is_active, l.delivery_charge,
              COUNT(o.id) as order_count,
              COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) as revenue
       FROM locations l
       LEFT JOIN orders o ON o.location_id = l.id
       GROUP BY l.id
       ORDER BY l.id ASC`
    )
    .all();

  const dailyTrend = db
    .prepare(
      `SELECT date(created_at) as day,
              COUNT(*) as orders,
              COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) as revenue
       FROM orders
       WHERE datetime(created_at) >= datetime('now', '-14 days')
       GROUP BY date(created_at)
       ORDER BY day ASC`
    )
    .all();

  res.json({ totals, counts, townBreakdown, dailyTrend });
});

// ================= PRODUCT IMAGE UPLOAD =================
adminRouter.post('/upload', (req, res) => {
  const dataUrl = String(req.body?.dataUrl || '');
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Invalid image format. Upload PNG, JPG, or WEBP only.' });
    return;
  }

  const mime = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 3 * 1024 * 1024) {
    res.status(400).json({ error: 'Image size must be under 3 MB.' });
    return;
  }

  const ext = mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg';
  const filename = `prod_${crypto.randomUUID()}${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload destination.' });
    return;
  }

  fs.writeFileSync(targetPath, buffer);
  res.json({ imageUrl: `/uploads/${filename}` });
});

// ================= PRODUCTS CRUD =================
adminRouter.get('/products', (req, res) => {
  const search = String(req.query.search || '').trim();
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
  const clauses: string[] = ['1=1'];
  const params: Array<string | number> = [];

  if (search) {
    clauses.push('(LOWER(p.name_en) LIKE LOWER(?) OR p.name_ta LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (categoryId) {
    clauses.push('p.category_id = ?');
    params.push(categoryId);
  }

  const products = db
    .prepare(
      `SELECT p.*, c.name_en as category_name_en, c.name_ta as category_name_ta
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE ${clauses.join(' AND ')}
       ORDER BY p.id DESC`
    )
    .all(...params);
  res.json({ products });
});

adminRouter.post('/products', (req, res) => {
  const b = req.body || {};
  const categoryId = Number(b.category_id);
  const nameEn = String(b.name_en || '').trim();
  const nameTa = String(b.name_ta || nameEn).trim();
  const unit = String(b.unit || '1 Pack').trim();
  const price = Number(b.price);
  const mrp = Number(b.mrp || price);
  const stock = Math.max(0, Number(b.stock ?? 20));

  if (!categoryId || !nameEn || Number.isNaN(price) || price <= 0) {
    res.status(400).json({ error: 'Category, product name, and valid price are required.' });
    return;
  }

  const cat = db.prepare('SELECT image_url FROM categories WHERE id = ?').get(categoryId) as
    | { image_url: string }
    | undefined;
  if (!cat) {
    res.status(400).json({ error: 'Selected category does not exist.' });
    return;
  }

  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const imageUrl = sanitizeImageUrl(b.image_url, cat.image_url);
  const availableLocations = Array.isArray(b.available_locations)
    ? JSON.stringify(b.available_locations.map(Number))
    : '[]';

  const info = db
    .prepare(
      `INSERT INTO products (
        category_id, name_en, name_ta, description_en, description_ta,
        unit, price, mrp, discount_percent, stock, is_available, is_featured,
        is_demo_price, image_url, available_locations_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      categoryId,
      nameEn,
      nameTa,
      String(b.description_en || '').trim(),
      String(b.description_ta || '').trim(),
      unit,
      price,
      Math.max(price, mrp),
      discount,
      stock,
      b.is_available === false ? 0 : 1,
      b.is_featured ? 1 : 0,
      b.is_demo_price ? 1 : 0,
      imageUrl,
      availableLocations
    );

  res.status(201).json({ id: Number(info.lastInsertRowid), ok: true });
});

adminRouter.put('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const price = b.price !== undefined ? Number(b.price) : Number(existing.price);
  const mrp = b.mrp !== undefined ? Number(b.mrp) : Number(existing.mrp);
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const imageUrl =
    b.image_url !== undefined
      ? sanitizeImageUrl(b.image_url, String(existing.image_url))
      : String(existing.image_url);
  const availableLocations = Array.isArray(b.available_locations)
    ? JSON.stringify(b.available_locations.map(Number))
    : String(existing.available_locations_json);

  db.prepare(
    `UPDATE products SET
      category_id = ?, name_en = ?, name_ta = ?, description_en = ?, description_ta = ?,
      unit = ?, price = ?, mrp = ?, discount_percent = ?, stock = ?,
      is_available = ?, is_featured = ?, is_demo_price = ?, image_url = ?,
      available_locations_json = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    b.category_id !== undefined ? Number(b.category_id) : Number(existing.category_id),
    b.name_en !== undefined ? String(b.name_en).trim() : String(existing.name_en),
    b.name_ta !== undefined ? String(b.name_ta).trim() : String(existing.name_ta),
    b.description_en !== undefined ? String(b.description_en).trim() : String(existing.description_en),
    b.description_ta !== undefined ? String(b.description_ta).trim() : String(existing.description_ta),
    b.unit !== undefined ? String(b.unit).trim() : String(existing.unit),
    price,
    Math.max(price, mrp),
    discount,
    b.stock !== undefined ? Math.max(0, Number(b.stock)) : Number(existing.stock),
    b.is_available !== undefined ? (b.is_available ? 1 : 0) : Number(existing.is_available),
    b.is_featured !== undefined ? (b.is_featured ? 1 : 0) : Number(existing.is_featured),
    b.is_demo_price !== undefined ? (b.is_demo_price ? 1 : 0) : Number(existing.is_demo_price),
    imageUrl,
    availableLocations,
    id
  );

  res.json({ ok: true });
});

adminRouter.delete('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ ok: true });
});

// ================= CATEGORIES MANAGEMENT =================
adminRouter.get('/categories', (_req, res) => {
  const categories = db
    .prepare(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all();
  res.json({ categories });
});

adminRouter.post('/categories', (req, res) => {
  const { name_en, name_ta, icon_key, image_url } = req.body || {};
  const cleanEn = String(name_en || '').trim();
  const cleanTa = String(name_ta || cleanEn).trim();
  if (!cleanEn) {
    res.status(400).json({ error: 'Category English name is required.' });
    return;
  }
  const slug = cleanEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const info = db
    .prepare(
      `INSERT INTO categories (slug, name_en, name_ta, icon_key, image_url, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM categories), 1)`
    )
    .run(
      slug,
      cleanEn,
      cleanTa,
      String(icon_key || 'shopping-bag'),
      sanitizeImageUrl(image_url, '/src/assets/images/cat_grocery_spices_1796351836465.jpg')
    );
  res.status(201).json({ id: Number(info.lastInsertRowid), ok: true });
});

adminRouter.put('/categories/:id', (req, res) => {
  const id = Number(req.params.id);
  const { name_en, name_ta, is_active } = req.body || {};
  db.prepare(
    `UPDATE categories SET name_en = COALESCE(?, name_en), name_ta = COALESCE(?, name_ta), is_active = COALESCE(?, is_active) WHERE id = ?`
  ).run(
    name_en !== undefined ? String(name_en).trim() : null,
    name_ta !== undefined ? String(name_ta).trim() : null,
    is_active !== undefined ? (is_active ? 1 : 0) : null,
    id
  );
  res.json({ ok: true });
});

// ================= LOCATIONS MANAGEMENT =================
adminRouter.get('/locations', (_req, res) => {
  const locations = db.prepare('SELECT * FROM locations ORDER BY id ASC').all();
  res.json({ locations });
});

adminRouter.put('/locations/:id', (req, res) => {
  const id = Number(req.params.id);
  const { delivery_charge, free_delivery_above, estimated_minutes, is_active } = req.body || {};
  db.prepare(
    `UPDATE locations SET
      delivery_charge = COALESCE(?, delivery_charge),
      free_delivery_above = COALESCE(?, free_delivery_above),
      estimated_minutes = COALESCE(?, estimated_minutes),
      is_active = COALESCE(?, is_active)
     WHERE id = ?`
  ).run(
    delivery_charge !== undefined ? Math.max(0, Number(delivery_charge)) : null,
    free_delivery_above !== undefined ? Math.max(0, Number(free_delivery_above)) : null,
    estimated_minutes !== undefined ? String(estimated_minutes).trim() : null,
    is_active !== undefined ? (is_active ? 1 : 0) : null,
    id
  );
  res.json({ ok: true });
});

// ================= CUSTOMERS & DELIVERY PARTNERS =================
adminRouter.get('/customers', (_req, res) => {
  const customers = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.mobile, u.mobile_verified, u.is_active, u.created_at,
              COUNT(o.id) as order_count,
              COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) as total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       WHERE u.role = 'customer'
       GROUP BY u.id
       ORDER BY u.id DESC`
    )
    .all();
  res.json({ customers });
});

adminRouter.patch('/customers/:id', (req, res) => {
  const id = Number(req.params.id);
  const isActive = req.body?.is_active ? 1 : 0;
  db.prepare("UPDATE users SET is_active = ? WHERE id = ? AND role = 'customer'").run(isActive, id);
  res.json({ ok: true });
});

adminRouter.get('/delivery-partners', (_req, res) => {
  const partners = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.mobile, u.mobile_verified, u.is_active, u.created_at,
              dp.vehicle_type, dp.vehicle_number, dp.service_location_id, dp.approval_status,
              dp.is_available, dp.total_deliveries, dp.total_earnings,
              l.name_en as location_name_en
       FROM users u
       JOIN delivery_partners dp ON dp.user_id = u.id
       LEFT JOIN locations l ON l.id = dp.service_location_id
       WHERE u.role = 'delivery'
       ORDER BY CASE dp.approval_status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, u.id DESC`
    )
    .all();
  res.json({ partners });
});

adminRouter.patch('/delivery-partners/:id/approval', (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.approval_status || '');
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    res.status(400).json({ error: 'Invalid approval status.' });
    return;
  }
  db.prepare('UPDATE delivery_partners SET approval_status = ? WHERE user_id = ?').run(status, id);
  res.json({ ok: true });
});

// ================= ORDERS & DELIVERY ASSIGNMENT =================
adminRouter.get('/orders', (_req, res) => {
  const orders = db
    .prepare(
      `SELECT o.*, u.name as customer_name, u.mobile as customer_mobile,
              l.name_en as location_name_en, l.name_ta as location_name_ta,
              da.delivery_partner_id, da.status as assignment_status, da.partner_payout,
              dp_u.name as partner_name, dp_u.mobile as partner_mobile
       FROM orders o
       JOIN users u ON u.id = o.user_id
       JOIN locations l ON l.id = o.location_id
       LEFT JOIN delivery_assignments da ON da.order_id = o.id
       LEFT JOIN users dp_u ON dp_u.id = da.delivery_partner_id
       ORDER BY o.id DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  res.json({
    orders: orders.map((o) => ({
      ...o,
      address: JSON.parse(String(o.address_snapshot_json || '{}')),
      items: getItems.all(o.id),
    })),
  });
});

adminRouter.patch('/orders/:id/status', (req, res) => {
  const orderId = Number(req.params.id);
  const status = String(req.body?.status || '');
  const validStatuses = [
    'placed',
    'confirmed',
    'packing',
    'assigned',
    'picked_up',
    'out_for_delivery',
    'delivered',
    'cancelled',
  ];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }

  const order = db.prepare('SELECT id, user_id, order_number FROM orders WHERE id = ?').get(orderId) as
    | { id: number; user_id: number; order_number: string }
    | undefined;
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  db.transaction(() => {
    db.prepare(`UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
      status,
      orderId
    );
    if (status === 'delivered') {
      db.prepare(`UPDATE orders SET payment_status = 'collected' WHERE id = ?`).run(orderId);
      db.prepare(
        `UPDATE payments SET status = 'collected', collected_by_user_id = ?, collected_at = datetime('now') WHERE order_id = ?`
      ).run(req.user!.id, orderId);
    }
    db.prepare(
      `INSERT INTO order_notifications (user_id, order_id, title, message) VALUES (?, ?, ?, ?)`
    ).run(
      order.user_id,
      orderId,
      `Order ${order.order_number} Updated`,
      `Your order status is now: ${status.replace(/_/g, ' ')}.`
    );
  })();

  res.json({ ok: true });
});

adminRouter.post('/orders/:id/assign', (req, res) => {
  const orderId = Number(req.params.id);
  const partnerId = Number(req.body?.deliveryPartnerId);
  const payout = Math.max(15, Number(req.body?.partnerPayout || 30));

  const order = db.prepare('SELECT id, user_id, order_number, status FROM orders WHERE id = ?').get(orderId) as
    | { id: number; user_id: number; order_number: string; status: string }
    | undefined;
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  const partner = db
    .prepare(
      `SELECT u.id, u.name, dp.approval_status FROM users u
       JOIN delivery_partners dp ON dp.user_id = u.id
       WHERE u.id = ? AND u.role = 'delivery'`
    )
    .get(partnerId) as { id: number; name: string; approval_status: string } | undefined;

  if (!partner || partner.approval_status !== 'approved') {
    res.status(400).json({ error: 'Please select an approved delivery partner.' });
    return;
  }

  db.transaction(() => {
    db.prepare(
      `INSERT INTO delivery_assignments (order_id, delivery_partner_id, status, partner_payout)
       VALUES (?, ?, 'assigned', ?)
       ON CONFLICT(order_id) DO UPDATE SET
         delivery_partner_id = excluded.delivery_partner_id,
         status = 'assigned',
         partner_payout = excluded.partner_payout,
         assigned_at = datetime('now')`
    ).run(orderId, partner.id, payout);

    db.prepare(
      `UPDATE orders SET status = 'assigned', updated_at = datetime('now') WHERE id = ?`
    ).run(orderId);

    db.prepare(
      `INSERT INTO order_notifications (user_id, order_id, title, message) VALUES (?, ?, ?, ?)`
    ).run(
      order.user_id,
      orderId,
      `Delivery Partner Assigned (${order.order_number})`,
      `${partner.name} has been assigned to deliver your order.`
    );
  })();

  res.json({ ok: true });
});

// ================= ADMIN ACCOUNTS (CREATE ADDITIONAL ADMINS) =================
adminRouter.get('/admins', (_req, res) => {
  const admins = db
    .prepare("SELECT id, name, email, mobile, is_active, created_at FROM users WHERE role = 'admin' ORDER BY id ASC")
    .all();
  res.json({ admins });
});

adminRouter.post('/admins', (req, res) => {
  const { name, email, mobile, password } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanMobile = normalizeIndianMobile(String(mobile || ''));
  const pwd = String(password || '');

  if (!cleanName || !cleanEmail || !cleanMobile || pwd.length < 8) {
    res.status(400).json({
      error: 'Provide name, valid email, 10-digit mobile number, and password (8+ characters).',
    });
    return;
  }

  const exists = db
    .prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?) OR mobile = ?')
    .get(cleanEmail, cleanMobile);
  if (exists) {
    res.status(409).json({ error: 'A user with this email or mobile already exists.' });
    return;
  }

  const info = db
    .prepare(
      `INSERT INTO users (name, email, mobile, password_hash, role, mobile_verified, is_active)
       VALUES (?, ?, ?, ?, 'admin', 1, 1)`
    )
    .run(cleanName, cleanEmail, cleanMobile, hashSecret(pwd));

  res.status(201).json({ id: Number(info.lastInsertRowid), ok: true });
});
