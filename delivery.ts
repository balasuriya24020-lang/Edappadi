import { Router } from 'express';
import { db } from '../db.ts';
import { requireApprovedDelivery, requireDelivery } from '../middleware.ts';

export const deliveryRouter = Router();

deliveryRouter.get('/dashboard', requireDelivery, (req, res) => {
  const partner = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.mobile,
              dp.vehicle_type, dp.vehicle_number, dp.service_location_id, dp.approval_status,
              dp.is_available, dp.total_deliveries, dp.total_earnings,
              l.name_en as location_name_en, l.name_ta as location_name_ta
       FROM users u
       JOIN delivery_partners dp ON dp.user_id = u.id
       LEFT JOIN locations l ON l.id = dp.service_location_id
       WHERE u.id = ?`
    )
    .get(req.user!.id) as Record<string, unknown> | undefined;

  if (!partner) {
    res.status(404).json({ error: 'Delivery partner profile not found.' });
    return;
  }

  if (partner.approval_status !== 'approved') {
    res.json({
      partner,
      assignedOrders: [],
      availableOrders: [],
      completedOrders: [],
    });
    return;
  }

  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');

  const assignedOrders = (
    db
      .prepare(
        `SELECT o.*, da.id as assignment_id, da.status as assignment_status, da.partner_payout,
                u.name as customer_name, u.mobile as customer_mobile,
                l.name_en as location_name_en, l.name_ta as location_name_ta
         FROM delivery_assignments da
         JOIN orders o ON o.id = da.order_id
         JOIN users u ON u.id = o.user_id
         JOIN locations l ON l.id = o.location_id
         WHERE da.delivery_partner_id = ? AND da.status NOT IN ('delivered', 'rejected') AND o.status != 'cancelled'
         ORDER BY da.id DESC`
      )
      .all(req.user!.id) as Array<Record<string, unknown>>
  ).map((o) => ({
    ...o,
    address: JSON.parse(String(o.address_snapshot_json || '{}')),
    items: getItems.all(o.id),
  }));

  const availableOrders = (
    db
      .prepare(
        `SELECT o.*, u.name as customer_name, u.mobile as customer_mobile,
                l.name_en as location_name_en, l.name_ta as location_name_ta
         FROM orders o
         JOIN users u ON u.id = o.user_id
         JOIN locations l ON l.id = o.location_id
         LEFT JOIN delivery_assignments da ON da.order_id = o.id
         WHERE da.id IS NULL AND o.status IN ('placed', 'confirmed', 'packing')
         ORDER BY o.id DESC`
      )
      .all() as Array<Record<string, unknown>>
  ).map((o) => ({
    ...o,
    address: JSON.parse(String(o.address_snapshot_json || '{}')),
    items: getItems.all(o.id),
  }));

  const completedOrders = (
    db
      .prepare(
        `SELECT o.*, da.partner_payout, da.delivered_at,
                u.name as customer_name, u.mobile as customer_mobile,
                l.name_en as location_name_en
         FROM delivery_assignments da
         JOIN orders o ON o.id = da.order_id
         JOIN users u ON u.id = o.user_id
         JOIN locations l ON l.id = o.location_id
         WHERE da.delivery_partner_id = ? AND da.status = 'delivered'
         ORDER BY da.delivered_at DESC
         LIMIT 50`
      )
      .all(req.user!.id) as Array<Record<string, unknown>>
  ).map((o) => ({
    ...o,
    address: JSON.parse(String(o.address_snapshot_json || '{}')),
    items: getItems.all(o.id),
  }));

  res.json({ partner, assignedOrders, availableOrders, completedOrders });
});

deliveryRouter.patch('/availability', requireApprovedDelivery, (req, res) => {
  const isAvailable = req.body?.is_available ? 1 : 0;
  db.prepare('UPDATE delivery_partners SET is_available = ? WHERE user_id = ?').run(
    isAvailable,
    req.user!.id
  );
  res.json({ ok: true, is_available: isAvailable });
});

deliveryRouter.post('/orders/:orderId/accept', requireApprovedDelivery, (req, res) => {
  const orderId = Number(req.params.orderId);
  const order = db
    .prepare('SELECT id, user_id, order_number, status FROM orders WHERE id = ?')
    .get(orderId) as { id: number; user_id: number; order_number: string; status: string } | undefined;

  if (!order || order.status === 'cancelled' || order.status === 'delivered') {
    res.status(400).json({ error: 'Order is no longer available for delivery.' });
    return;
  }

  const existing = db
    .prepare('SELECT * FROM delivery_assignments WHERE order_id = ?')
    .get(orderId) as { id: number; delivery_partner_id: number; status: string } | undefined;

  if (existing && existing.delivery_partner_id !== req.user!.id) {
    res.status(409).json({ error: 'Order has already been assigned to another delivery partner.' });
    return;
  }

  db.transaction(() => {
    if (existing) {
      db.prepare(
        `UPDATE delivery_assignments SET status = 'accepted', accepted_at = datetime('now') WHERE id = ?`
      ).run(existing.id);
    } else {
      db.prepare(
        `INSERT INTO delivery_assignments (order_id, delivery_partner_id, status, partner_payout, accepted_at)
         VALUES (?, ?, 'accepted', 30, datetime('now'))`
      ).run(orderId, req.user!.id);
    }

    db.prepare(
      `UPDATE orders SET status = 'assigned', updated_at = datetime('now') WHERE id = ?`
    ).run(orderId);

    db.prepare(
      `INSERT INTO order_notifications (user_id, order_id, title, message) VALUES (?, ?, ?, ?)`
    ).run(
      order.user_id,
      orderId,
      `Delivery Accepted (${order.order_number})`,
      `${req.user!.name} accepted your order and is heading to pick up your items.`
    );
  })();

  res.json({ ok: true });
});

deliveryRouter.patch('/orders/:orderId/status', requireApprovedDelivery, (req, res) => {
  const orderId = Number(req.params.orderId);
  const nextStatus = String(req.body?.status || '');
  if (!['picked_up', 'out_for_delivery', 'delivered'].includes(nextStatus)) {
    res.status(400).json({ error: 'Invalid delivery status transition.' });
    return;
  }

  const assignment = db
    .prepare(
      `SELECT da.id, da.status, da.partner_payout, o.user_id, o.order_number, o.total_amount
       FROM delivery_assignments da
       JOIN orders o ON o.id = da.order_id
       WHERE da.order_id = ? AND da.delivery_partner_id = ?`
    )
    .get(orderId, req.user!.id) as
    | {
        id: number;
        status: string;
        partner_payout: number;
        user_id: number;
        order_number: string;
        total_amount: number;
      }
    | undefined;

  if (!assignment) {
    res.status(404).json({ error: 'Delivery assignment not found for your account.' });
    return;
  }
  if (assignment.status === 'delivered') {
    res.status(400).json({ error: 'This delivery has already been completed.' });
    return;
  }

  db.transaction(() => {
    if (nextStatus === 'picked_up') {
      db.prepare(
        `UPDATE delivery_assignments SET status = 'picked_up', picked_up_at = datetime('now') WHERE id = ?`
      ).run(assignment.id);
      db.prepare(
        `UPDATE orders SET status = 'picked_up', updated_at = datetime('now') WHERE id = ?`
      ).run(orderId);
      db.prepare(
        `INSERT INTO order_notifications (user_id, order_id, title, message) VALUES (?, ?, ?, ?)`
      ).run(
        assignment.user_id,
        orderId,
        `Order Picked Up (${assignment.order_number})`,
        `${req.user!.name} has picked up your items from the store.`
      );
    } else if (nextStatus === 'out_for_delivery') {
      db.prepare(
        `UPDATE delivery_assignments SET status = 'out_for_delivery' WHERE id = ?`
      ).run(assignment.id);
      db.prepare(
        `UPDATE orders SET status = 'out_for_delivery', updated_at = datetime('now') WHERE id = ?`
      ).run(orderId);
      db.prepare(
        `INSERT INTO order_notifications (user_id, order_id, title, message) VALUES (?, ?, ?, ?)`
      ).run(
        assignment.user_id,
        orderId,
        `Out for Delivery (${assignment.order_number})`,
        `Your order is on the way! Keep ₹${assignment.total_amount} ready for Cash on Delivery.`
      );
    } else if (nextStatus === 'delivered') {
      db.prepare(
        `UPDATE delivery_assignments SET status = 'delivered', delivered_at = datetime('now') WHERE id = ?`
      ).run(assignment.id);
      db.prepare(
        `UPDATE orders SET status = 'delivered', payment_status = 'collected', updated_at = datetime('now') WHERE id = ?`
      ).run(orderId);
      db.prepare(
        `UPDATE payments SET status = 'collected', collected_by_user_id = ?, collected_at = datetime('now') WHERE order_id = ?`
      ).run(req.user!.id, orderId);
      db.prepare(
        `UPDATE delivery_partners SET total_deliveries = total_deliveries + 1, total_earnings = total_earnings + ? WHERE user_id = ?`
      ).run(assignment.partner_payout, req.user!.id);
      db.prepare(
        `INSERT INTO order_notifications (user_id, order_id, title, message) VALUES (?, ?, ?, ?)`
      ).run(
        assignment.user_id,
        orderId,
        `Delivered (${assignment.order_number})`,
        `Your order has been delivered and Cash on Delivery (₹${assignment.total_amount}) received. Thank you for shopping with EDAPPADI EXPRESS!`
      );
    }
  })();

  res.json({ ok: true });
});
