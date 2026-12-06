import { Router } from 'express';
import { db } from '../db.ts';
import { requireAuth } from '../middleware.ts';
import { normalizeIndianMobile } from '../smsOtp.ts';

export const shopRouter = Router();

// Public catalog endpoints
shopRouter.get('/locations', (_req, res) => {
  const locations = db.prepare('SELECT * FROM locations ORDER BY id ASC').all();
  res.json({ locations });
});

shopRouter.get('/categories', (_req, res) => {
  const categories = db
    .prepare(
      `SELECT c.*, COUNT(p.id) as product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_available = 1
       WHERE c.is_active = 1
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all();
  res.json({ categories });
});

shopRouter.get('/products', (req, res) => {
  const categorySlug = String(req.query.category || '').trim();
  const search = String(req.query.search || '').trim();
  const locationId = req.query.locationId ? Number(req.query.locationId) : null;
  const sort = String(req.query.sort || 'featured').trim();
  const featuredOnly = req.query.featured === '1';
  const dealsOnly = req.query.deals === '1';
  const inStockOnly = req.query.inStock === '1';

  const clauses: string[] = ['p.is_available = 1', 'c.is_active = 1'];
  const params: Array<string | number> = [];

  if (categorySlug && categorySlug !== 'all') {
    clauses.push('c.slug = ?');
    params.push(categorySlug);
  }
  if (search) {
    clauses.push(
      '(LOWER(p.name_en) LIKE LOWER(?) OR p.name_ta LIKE ? OR LOWER(c.name_en) LIKE LOWER(?) OR c.name_ta LIKE ?)'
    );
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }
  if (featuredOnly) {
    clauses.push('p.is_featured = 1');
  }
  if (dealsOnly) {
    clauses.push('p.discount_percent >= 10');
  }
  if (inStockOnly) {
    clauses.push('p.stock > 0');
  }

  let orderBy = 'p.is_featured DESC, p.id ASC';
  if (sort === 'price_asc') orderBy = 'p.price ASC, p.id ASC';
  else if (sort === 'price_desc') orderBy = 'p.price DESC, p.id ASC';
  else if (sort === 'discount') orderBy = 'p.discount_percent DESC, p.price ASC';
  else if (sort === 'name') orderBy = 'p.name_en ASC';

  const rows = db
    .prepare(
      `SELECT p.*, c.slug as category_slug, c.name_en as category_name_en, c.name_ta as category_name_ta, c.icon_key as category_icon_key
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE ${clauses.join(' AND ')}
       ORDER BY ${orderBy}`
    )
    .all(...params) as Array<Record<string, unknown>>;

  let filtered = rows;
  if (locationId && !Number.isNaN(locationId)) {
    const loc = db.prepare('SELECT id, is_active FROM locations WHERE id = ?').get(locationId) as
      | { id: number; is_active: number }
      | undefined;
    if (!loc || loc.is_active !== 1) {
      res.json({ products: [], locationUnavailable: true });
      return;
    }
    filtered = rows.filter((r) => {
      try {
        const ids = JSON.parse(String(r.available_locations_json || '[]')) as number[];
        return ids.length === 0 || ids.includes(locationId);
      } catch {
        return true;
      }
    });
  }

  res.json({ products: filtered, locationUnavailable: false });
});

// ================= CUSTOMER PROFILE & ADDRESSES =================
shopRouter.get('/profile', requireAuth, (req, res) => {
  const customer = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.mobile, u.role, u.mobile_verified, u.created_at,
              c.preferred_location_id
       FROM users u
       LEFT JOIN customers c ON c.user_id = u.id
       WHERE u.id = ?`
    )
    .get(req.user!.id);
  const addresses = db
    .prepare(
      `SELECT a.*, l.name_en as location_name_en, l.name_ta as location_name_ta, l.delivery_charge, l.estimated_minutes, l.is_active as location_is_active
       FROM addresses a
       JOIN locations l ON l.id = a.location_id
       WHERE a.user_id = ?
       ORDER BY a.is_default DESC, a.id DESC`
    )
    .all(req.user!.id);
  res.json({ profile: customer, addresses });
});

shopRouter.put('/profile', requireAuth, (req, res) => {
  const { name, email, preferredLocationId } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase() || null;

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Name must be at least 2 characters.' });
    return;
  }
  db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(
    cleanName,
    cleanEmail,
    req.user!.id
  );
  if (req.user!.role === 'customer') {
    db.prepare(
      `INSERT INTO customers (user_id, preferred_location_id) VALUES (?, ?)
       ON CONFLICT(user_id) DO UPDATE SET preferred_location_id = excluded.preferred_location_id`
    ).run(req.user!.id, preferredLocationId ? Number(preferredLocationId) : null);
  }
  res.json({ ok: true });
});

shopRouter.get('/addresses', requireAuth, (req, res) => {
  const addresses = db
    .prepare(
      `SELECT a.*, l.name_en as location_name_en, l.name_ta as location_name_ta, l.delivery_charge, l.estimated_minutes, l.is_active as location_is_active
       FROM addresses a
       JOIN locations l ON l.id = a.location_id
       WHERE a.user_id = ?
       ORDER BY a.is_default DESC, a.id DESC`
    )
    .all(req.user!.id);
  res.json({ addresses });
});

shopRouter.post('/addresses', requireAuth, (req, res) => {
  const { locationId, label, recipientName, phone, streetLine, landmark, pincode, isDefault } =
    req.body || {};
  const loc = db.prepare('SELECT id, pincode, is_active FROM locations WHERE id = ?').get(Number(locationId)) as
    | { id: number; pincode: string; is_active: number }
    | undefined;
  if (!loc) {
    res.status(400).json({ error: 'Please select a valid delivery town.' });
    return;
  }
  const cleanStreet = String(streetLine || '').trim();
  const cleanRecipient = String(recipientName || req.user!.name).trim();
  const cleanPhone = normalizeIndianMobile(String(phone || req.user!.mobile));
  if (cleanStreet.length < 5) {
    res.status(400).json({ error: 'Please enter your complete door number & street address.' });
    return;
  }
  if (!cleanPhone) {
    res.status(400).json({ error: 'Please enter a valid 10-digit contact mobile number.' });
    return;
  }

  const save = db.transaction(() => {
    if (isDefault) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user!.id);
    }
    const existingCount = (
      db.prepare('SELECT COUNT(*) as c FROM addresses WHERE user_id = ?').get(req.user!.id) as {
        c: number;
      }
    ).c;
    const defaultFlag = isDefault || existingCount === 0 ? 1 : 0;

    const info = db
      .prepare(
        `INSERT INTO addresses (user_id, location_id, label, recipient_name, phone, street_line, landmark, pincode, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.user!.id,
        loc.id,
        String(label || 'Home').trim(),
        cleanRecipient,
        cleanPhone,
        cleanStreet,
        String(landmark || '').trim(),
        String(pincode || loc.pincode).trim(),
        defaultFlag
      );
    return Number(info.lastInsertRowid);
  });

  const id = save();
  res.status(201).json({ id, ok: true });
});

shopRouter.delete('/addresses/:id', requireAuth, (req, res) => {
  const addrId = Number(req.params.id);
  const info = db
    .prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?')
    .run(addrId, req.user!.id);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Address not found.' });
    return;
  }
  res.json({ ok: true });
});

// ================= CART & WISHLIST =================
shopRouter.get('/cart', requireAuth, (req, res) => {
  const items = db
    .prepare(
      `SELECT ci.id, ci.product_id, ci.quantity,
              p.name_en, p.name_ta, p.unit, p.price, p.mrp, p.discount_percent, p.stock, p.image_url, p.is_available,
              c.name_en as category_name_en, c.icon_key as category_icon_key
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE ci.user_id = ?
       ORDER BY ci.id DESC`
    )
    .all(req.user!.id);
  res.json({ items });
});

shopRouter.post('/cart', requireAuth, (req, res) => {
  const productId = Number(req.body?.productId);
  const quantity = Math.max(1, Math.min(50, Number(req.body?.quantity || 1)));
  const product = db
    .prepare('SELECT id, stock, is_available FROM products WHERE id = ?')
    .get(productId) as { id: number; stock: number; is_available: number } | undefined;

  if (!product || product.is_available !== 1) {
    res.status(404).json({ error: 'Product is not available.' });
    return;
  }
  if (product.stock < quantity) {
    res.status(400).json({ error: `Only ${product.stock} left in stock.` });
    return;
  }

  db.prepare(
    `INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)
     ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = MIN(?, cart_items.quantity + excluded.quantity)`
  ).run(req.user!.id, productId, quantity, product.stock);

  res.json({ ok: true });
});

shopRouter.patch('/cart/:productId', requireAuth, (req, res) => {
  const productId = Number(req.params.productId);
  const quantity = Number(req.body?.quantity || 0);
  if (quantity <= 0) {
    db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(
      req.user!.id,
      productId
    );
    res.json({ ok: true });
    return;
  }

  const product = db.prepare('SELECT stock FROM products WHERE id = ?').get(productId) as
    | { stock: number }
    | undefined;
  if (!product || quantity > product.stock) {
    res.status(400).json({ error: `Only ${product?.stock ?? 0} available in stock.` });
    return;
  }

  db.prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?').run(
    quantity,
    req.user!.id,
    productId
  );
  res.json({ ok: true });
});

shopRouter.delete('/cart', requireAuth, (req, res) => {
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user!.id);
  res.json({ ok: true });
});

shopRouter.get('/wishlist', requireAuth, (req, res) => {
  const items = db
    .prepare(
      `SELECT p.*, c.slug as category_slug, c.name_en as category_name_en, c.name_ta as category_name_ta, c.icon_key as category_icon_key
       FROM wishlist_items wi
       JOIN products p ON p.id = wi.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE wi.user_id = ?
       ORDER BY wi.id DESC`
    )
    .all(req.user!.id);
  res.json({ items });
});

shopRouter.post('/wishlist/toggle', requireAuth, (req, res) => {
  const productId = Number(req.body?.productId);
  const existing = db
    .prepare('SELECT id FROM wishlist_items WHERE user_id = ? AND product_id = ?')
    .get(req.user!.id, productId) as { id: number } | undefined;

  if (existing) {
    db.prepare('DELETE FROM wishlist_items WHERE id = ?').run(existing.id);
    res.json({ wished: false });
  } else {
    db.prepare('INSERT OR IGNORE INTO wishlist_items (user_id, product_id) VALUES (?, ?)').run(
      req.user!.id,
      productId
    );
    res.json({ wished: true });
  }
});

// ================= ORDERS & TRACKING (COD ONLY) =================
shopRouter.post('/orders', requireAuth, (req, res) => {
  const { locationId, addressId, addressInput, items, customerNotes } = req.body || {};

  const loc = db.prepare('SELECT * FROM locations WHERE id = ?').get(Number(locationId)) as
    | {
        id: number;
        name_en: string;
        name_ta: string;
        pincode: string;
        delivery_charge: number;
        free_delivery_above: number;
        estimated_minutes: string;
        is_active: number;
      }
    | undefined;

  if (!loc || loc.is_active !== 1) {
    res.status(400).json({ error: 'Delivery is currently unavailable in the selected town.' });
    return;
  }

  let addressSnapshot: Record<string, string | number> | null = null;
  if (addressId) {
    const saved = db
      .prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?')
      .get(Number(addressId), req.user!.id) as Record<string, unknown> | undefined;
    if (!saved) {
      res.status(400).json({ error: 'Selected delivery address not found.' });
      return;
    }
    addressSnapshot = {
      label: String(saved.label),
      recipientName: String(saved.recipient_name),
      phone: String(saved.phone),
      streetLine: String(saved.street_line),
      landmark: String(saved.landmark || ''),
      pincode: String(saved.pincode),
      townEn: loc.name_en,
      townTa: loc.name_ta,
    };
  } else if (addressInput && typeof addressInput === 'object') {
    const street = String(addressInput.streetLine || '').trim();
    const phone = normalizeIndianMobile(String(addressInput.phone || req.user!.mobile));
    if (street.length < 5 || !phone) {
      res.status(400).json({ error: 'Please provide a complete delivery address and 10-digit phone number.' });
      return;
    }
    addressSnapshot = {
      label: String(addressInput.label || 'Home').trim(),
      recipientName: String(addressInput.recipientName || req.user!.name).trim(),
      phone,
      streetLine: street,
      landmark: String(addressInput.landmark || '').trim(),
      pincode: String(addressInput.pincode || loc.pincode).trim(),
      townEn: loc.name_en,
      townTa: loc.name_ta,
    };
  } else {
    res.status(400).json({ error: 'Please choose or enter a delivery address.' });
    return;
  }

  const orderItemsInput: Array<{ productId: number; quantity: number }> = Array.isArray(items) && items.length > 0
    ? items.map((i: { productId: number; quantity: number }) => ({
        productId: Number(i.productId),
        quantity: Math.max(1, Math.min(50, Number(i.quantity || 1))),
      }))
    : (
        db
          .prepare('SELECT product_id as productId, quantity FROM cart_items WHERE user_id = ?')
          .all(req.user!.id) as Array<{ productId: number; quantity: number }>
      );

  if (orderItemsInput.length === 0) {
    res.status(400).json({ error: 'Your cart is empty.' });
    return;
  }

  try {
    const createOrderTx = db.transaction(() => {
      let subtotal = 0;
      let mrpTotal = 0;
      const verifiedItems: Array<{
        productId: number;
        name_en: string;
        name_ta: string;
        unit: string;
        price: number;
        mrp: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      for (const reqItem of orderItemsInput) {
        const prod = db
          .prepare('SELECT * FROM products WHERE id = ? AND is_available = 1')
          .get(reqItem.productId) as
          | {
              id: number;
              name_en: string;
              name_ta: string;
              unit: string;
              price: number;
              mrp: number;
              stock: number;
            }
          | undefined;
        if (!prod) {
          throw new Error('One or more items in your cart are no longer available.');
        }
        if (prod.stock < reqItem.quantity) {
          throw new Error(`Insufficient stock for ${prod.name_en} (only ${prod.stock} left).`);
        }

        const lineTotal = prod.price * reqItem.quantity;
        subtotal += lineTotal;
        mrpTotal += prod.mrp * reqItem.quantity;
        verifiedItems.push({
          productId: prod.id,
          name_en: prod.name_en,
          name_ta: prod.name_ta,
          unit: prod.unit,
          price: prod.price,
          mrp: prod.mrp,
          quantity: reqItem.quantity,
          lineTotal,
        });
      }

      const deliveryCharge = subtotal >= loc.free_delivery_above ? 0 : loc.delivery_charge;
      const discountTotal = Math.max(0, mrpTotal - subtotal);
      const totalAmount = subtotal + deliveryCharge;
      const orderNumber = `EDX-${new Date().getFullYear().toString().slice(-2)}${String(
        Date.now()
      ).slice(-6)}`;

      const orderInfo = db
        .prepare(
          `INSERT INTO orders (
            order_number, user_id, location_id, address_snapshot_json,
            subtotal, delivery_charge, discount_total, total_amount,
            payment_method, payment_status, status, customer_notes, estimated_delivery
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'COD', 'pending', 'placed', ?, ?)`
        )
        .run(
          orderNumber,
          req.user!.id,
          loc.id,
          JSON.stringify(addressSnapshot),
          subtotal,
          deliveryCharge,
          discountTotal,
          totalAmount,
          String(customerNotes || '').trim(),
          loc.estimated_minutes
        );

      const orderId = Number(orderInfo.lastInsertRowid);

      const insertItem = db.prepare(
        `INSERT INTO order_items (order_id, product_id, product_name_en, product_name_ta, unit, price, mrp, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const decrementStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

      for (const item of verifiedItems) {
        insertItem.run(
          orderId,
          item.productId,
          item.name_en,
          item.name_ta,
          item.unit,
          item.price,
          item.mrp,
          item.quantity,
          item.lineTotal
        );
        decrementStock.run(item.quantity, item.productId);
      }

      db.prepare(
        `INSERT INTO payments (order_id, method, amount, status) VALUES (?, 'COD', ?, 'pending')`
      ).run(orderId, totalAmount);

      db.prepare(
        `INSERT INTO order_notifications (user_id, order_id, title, message)
         VALUES (?, ?, ?, ?)`
      ).run(
        req.user!.id,
        orderId,
        `Order ${orderNumber} Placed`,
        `Your Cash on Delivery order of ₹${totalAmount} for ${loc.name_en} is confirmed and queued for packing.`
      );

      db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user!.id);

      return { orderId, orderNumber, totalAmount };
    });

    const created = createOrderTx();
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to place order.' });
  }
});

shopRouter.get('/orders', requireAuth, (req, res) => {
  const orders = db
    .prepare(
      `SELECT o.*, l.name_en as location_name_en, l.name_ta as location_name_ta,
              da.status as delivery_status, dp_u.name as partner_name, dp_u.mobile as partner_mobile
       FROM orders o
       JOIN locations l ON l.id = o.location_id
       LEFT JOIN delivery_assignments da ON da.order_id = o.id
       LEFT JOIN users dp_u ON dp_u.id = da.delivery_partner_id
       WHERE o.user_id = ?
       ORDER BY o.id DESC`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const enriched = orders.map((o) => ({
    ...o,
    address: JSON.parse(String(o.address_snapshot_json || '{}')),
    items: getItems.all(o.id),
  }));

  res.json({ orders: enriched });
});

shopRouter.post('/orders/:id/cancel', requireAuth, (req, res) => {
  const orderId = Number(req.params.id);
  const reason = String(req.body?.reason || 'Cancelled by customer').trim();

  const order = db
    .prepare('SELECT id, user_id, status, order_number FROM orders WHERE id = ?')
    .get(orderId) as { id: number; user_id: number; status: string; order_number: string } | undefined;

  if (!order || order.user_id !== req.user!.id) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  if (!['placed', 'confirmed'].includes(order.status)) {
    res.status(400).json({
      error: 'This order is already being packed or out for delivery and cannot be cancelled.',
    });
    return;
  }

  const cancelTx = db.transaction(() => {
    db.prepare(
      `UPDATE orders SET status = 'cancelled', cancellation_reason = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(reason, orderId);
    db.prepare(`UPDATE payments SET status = 'cancelled' WHERE order_id = ?`).run(orderId);

    const items = db
      .prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?')
      .all(orderId) as Array<{ product_id: number; quantity: number }>;
    const restore = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
    for (const it of items) {
      restore.run(it.quantity, it.product_id);
    }

    db.prepare(
      `INSERT INTO order_notifications (user_id, order_id, title, message)
       VALUES (?, ?, ?, ?)`
    ).run(
      req.user!.id,
      orderId,
      `Order ${order.order_number} Cancelled`,
      `Your order has been cancelled successfully.`
    );
  });

  cancelTx();
  res.json({ ok: true });
});

shopRouter.get('/notifications', requireAuth, (req, res) => {
  const notifications = db
    .prepare('SELECT * FROM order_notifications WHERE user_id = ? ORDER BY id DESC LIMIT 25')
    .all(req.user!.id);
  res.json({ notifications });
});

shopRouter.post('/notifications/read-all', requireAuth, (req, res) => {
  db.prepare('UPDATE order_notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.id);
  res.json({ ok: true });
});
