import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

export interface AuthUser {
  id: number;
  name: string;
  email: string | null;
  mobile: string;
  role: 'admin' | 'customer' | 'delivery';
  mobile_verified: number;
  is_active: number;
  approval_status?: 'pending' | 'approved' | 'rejected';
  vehicle_type?: string;
  vehicle_number?: string;
  service_location_id?: number | null;
  is_available?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      authToken?: string;
    }
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function resolveUserFromToken(token: string): AuthUser | null {
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.mobile, u.role, u.mobile_verified, u.is_active,
              s.expires_at,
              dp.approval_status, dp.vehicle_type, dp.vehicle_number, dp.service_location_id, dp.is_available
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN delivery_partners dp ON dp.user_id = u.id
       WHERE s.token = ?`
    )
    .get(token) as (AuthUser & { expires_at: string }) | undefined;

  if (!row || row.is_active !== 1) return null;
  if (Date.now() > new Date(row.expires_at).getTime()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    mobile: row.mobile,
    role: row.role,
    mobile_verified: row.mobile_verified,
    is_active: row.is_active,
    approval_status: row.approval_status,
    vehicle_type: row.vehicle_type,
    vehicle_number: row.vehicle_number,
    service_location_id: row.service_location_id,
    is_available: row.is_available,
  };
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const user = resolveUserFromToken(token);
    if (user) {
      req.user = user;
      req.authToken = token;
    }
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const user = resolveUserFromToken(token);
  if (!user) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.user = user;
  req.authToken = token;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Admin authorization required.' });
      return;
    }
    next();
  });
}

export function requireDelivery(req: Request, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'delivery') {
      res.status(403).json({ error: 'Delivery partner authorization required.' });
      return;
    }
    next();
  });
}

export function requireApprovedDelivery(req: Request, res: Response, next: NextFunction): void {
  requireDelivery(req, res, () => {
    if (req.user?.approval_status !== 'approved') {
      res.status(403).json({
        error: 'Your delivery partner account is pending Admin approval.',
        approvalStatus: req.user?.approval_status || 'pending',
      });
      return;
    }
    next();
  });
}

export function sanitizeImageUrl(input: unknown, fallback: string): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URLs
  }
  return fallback;
}
