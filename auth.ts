import { Router } from 'express';
import { db, generateToken, hashSecret, verifySecret } from '../db.ts';
import { requireAuth, resolveUserFromToken } from '../middleware.ts';
import {
  getLocalOtpStatus,
  normalizeIndianMobile,
  requestLocalDemoOtp,
  verifyLocalDemoOtp,
} from '../smsOtp.ts';

export const authRouter = Router();

function createSession(userId: number): string {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
  return token;
}

authRouter.get('/sms-status', (_req, res) => {
  res.json(getLocalOtpStatus());
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRouter.post('/logout', requireAuth, (req, res) => {
  if (req.authToken) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.authToken);
  }
  res.json({ ok: true });
});

// ================= ADMIN AUTH =================
authRouter.get('/admin/status', (_req, res) => {
  const unclaimed = db
    .prepare(
      `SELECT id, name, email, mobile FROM users
       WHERE role = 'admin' AND password_hash IS NULL
       LIMIT 1`
    )
    .get() as { id: number; name: string; email: string; mobile: string } | undefined;

  res.json({
    requiresSetup: Boolean(unclaimed),
    adminHint: unclaimed
      ? { name: unclaimed.name, email: unclaimed.email, mobile: unclaimed.mobile }
      : null,
  });
});

authRouter.post('/admin/setup', (req, res) => {
  const { identifier, password, confirmPassword } = req.body || {};
  const idStr = String(identifier || '').trim();
  const pwd = String(password || '');
  const confirm = String(confirmPassword || '');

  if (!idStr) {
    res.status(400).json({ error: 'Enter Admin name, email, or mobile number.' });
    return;
  }
  if (pwd.length < 8) {
    res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
    return;
  }
  if (pwd !== confirm) {
    res.status(400).json({ error: 'Passwords do not match.' });
    return;
  }

  const normalizedMobile = normalizeIndianMobile(idStr);
  const unclaimed = db
    .prepare(
      `SELECT id, name, email, mobile, password_hash FROM users
       WHERE role = 'admin' AND (LOWER(name) = LOWER(?) OR LOWER(email) = LOWER(?) OR mobile = ?)
       LIMIT 1`
    )
    .get(idStr, idStr, normalizedMobile || idStr) as
    | { id: number; name: string; email: string; mobile: string; password_hash: string | null }
    | undefined;

  if (!unclaimed) {
    res.status(403).json({
      error: 'Public Admin registration is disabled. Identifier must match the pre-authorized Admin account.',
    });
    return;
  }
  if (unclaimed.password_hash) {
    res.status(403).json({
      error: 'Admin password has already been configured. Please sign in normally.',
    });
    return;
  }

  const result = db
    .prepare('UPDATE users SET password_hash = ? WHERE id = ? AND password_hash IS NULL')
    .run(hashSecret(pwd), unclaimed.id);

  if (result.changes === 0) {
    res.status(403).json({ error: 'Admin setup already completed.' });
    return;
  }

  const token = createSession(unclaimed.id);
  const user = resolveUserFromToken(token);
  res.json({ token, user, message: 'Admin password set securely. Welcome to EDAPPADI EXPRESS.' });
});

authRouter.post('/admin/login', (req, res) => {
  const { identifier, password } = req.body || {};
  const idStr = String(identifier || '').trim();
  const pwd = String(password || '');

  if (!idStr || !pwd) {
    res.status(400).json({ error: 'Please enter Admin name/email/mobile and password.' });
    return;
  }

  const normalizedMobile = normalizeIndianMobile(idStr);
  const admin = db
    .prepare(
      `SELECT id, password_hash, is_active FROM users
       WHERE role = 'admin' AND (LOWER(name) = LOWER(?) OR LOWER(email) = LOWER(?) OR mobile = ?)
       LIMIT 1`
    )
    .get(idStr, idStr, normalizedMobile || idStr) as
    | { id: number; password_hash: string | null; is_active: number }
    | undefined;

  if (!admin) {
    res.status(401).json({ error: 'Invalid Admin credentials.' });
    return;
  }
  if (!admin.password_hash) {
    res.status(409).json({
      error: 'Admin password is not set yet. Complete the one-time Admin Setup first.',
      requiresSetup: true,
    });
    return;
  }
  if (admin.is_active !== 1) {
    res.status(403).json({ error: 'This Admin account has been deactivated.' });
    return;
  }

  if (!verifySecret(pwd, admin.password_hash)) {
    res.status(401).json({ error: 'Invalid Admin credentials.' });
    return;
  }

  const token = createSession(admin.id);
  const user = resolveUserFromToken(token);
  res.json({ token, user });
});

// ================= FREE LOCAL DEMO OTP ENDPOINT =================
authRouter.post('/otp/request', (req, res) => {
  const { mobile, purpose } = req.body || {};
  const validPurpose = purpose === 'delivery_auth' ? 'delivery_auth' : 'customer_auth';
  const result = requestLocalDemoOtp(String(mobile || ''), validPurpose);
  res.status(result.status).json(result);
});

// ================= CUSTOMER AUTH =================
authRouter.post('/customer/register', (req, res) => {
  const { name, mobile, email, password, otp, preferredLocationId } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanMobile = normalizeIndianMobile(String(mobile || ''));
  const cleanEmail = String(email || '').trim().toLowerCase() || null;
  const pwd = String(password || '');

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    return;
  }
  if (!cleanMobile) {
    res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    return;
  }
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM users WHERE mobile = ? OR (email IS NOT NULL AND LOWER(email) = LOWER(?))')
    .get(cleanMobile, cleanEmail || '') as { id: number } | undefined;
  if (existing) {
    res.status(409).json({ error: 'An account with this mobile number or email already exists. Please login.' });
    return;
  }

  let mobileVerified = 0;
  if (otp) {
    const otpCheck = verifyLocalDemoOtp(cleanMobile, 'customer_auth', String(otp));
    if (!otpCheck.ok) {
      res.status(otpCheck.status).json({ error: otpCheck.message });
      return;
    }
    mobileVerified = 1;
  }

  if (!otp && pwd.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    return;
  }

  const passwordHash = pwd ? hashSecret(pwd) : null;
  const insert = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO users (name, email, mobile, password_hash, role, mobile_verified, is_active)
         VALUES (?, ?, ?, ?, 'customer', ?, 1)`
      )
      .run(cleanName, cleanEmail, cleanMobile, passwordHash, mobileVerified);
    const userId = Number(info.lastInsertRowid);
    db.prepare('INSERT INTO customers (user_id, preferred_location_id) VALUES (?, ?)').run(
      userId,
      preferredLocationId ? Number(preferredLocationId) : null
    );
    return userId;
  });

  const userId = insert();
  const token = createSession(userId);
  const user = resolveUserFromToken(token);
  res.status(201).json({ token, user });
});

authRouter.post('/customer/login', (req, res) => {
  const { mobile, password, otp } = req.body || {};
  const cleanMobile = normalizeIndianMobile(String(mobile || ''));
  if (!cleanMobile) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }

  const account = db
    .prepare(
      `SELECT id, password_hash, is_active, role FROM users
       WHERE mobile = ? AND role = 'customer'
       LIMIT 1`
    )
    .get(cleanMobile) as
    | { id: number; password_hash: string | null; is_active: number; role: string }
    | undefined;

  if (!account) {
    res.status(404).json({ error: 'No customer account found with this mobile number. Please register.' });
    return;
  }
  if (account.is_active !== 1) {
    res.status(403).json({ error: 'Your account is currently suspended. Contact EDAPPADI EXPRESS support.' });
    return;
  }

  if (otp) {
    const otpCheck = verifyLocalDemoOtp(cleanMobile, 'customer_auth', String(otp));
    if (!otpCheck.ok) {
      res.status(otpCheck.status).json({ error: otpCheck.message });
      return;
    }
    db.prepare('UPDATE users SET mobile_verified = 1 WHERE id = ?').run(account.id);
  } else {
    if (!password || !verifySecret(String(password), account.password_hash)) {
      res.status(401).json({ error: 'Incorrect mobile number or password.' });
      return;
    }
  }

  const token = createSession(account.id);
  const user = resolveUserFromToken(token);
  res.json({ token, user });
});

// ================= DELIVERY PARTNER AUTH =================
authRouter.post('/delivery/register', (req, res) => {
  const { name, mobile, email, password, otp, vehicleType, vehicleNumber, serviceLocationId } =
    req.body || {};
  const cleanName = String(name || '').trim();
  const cleanMobile = normalizeIndianMobile(String(mobile || ''));
  const cleanEmail = String(email || '').trim().toLowerCase() || null;
  const pwd = String(password || '');

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Please enter your full name.' });
    return;
  }
  if (!cleanMobile) {
    res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    return;
  }
  if (pwd.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM users WHERE mobile = ? OR (email IS NOT NULL AND LOWER(email) = LOWER(?))')
    .get(cleanMobile, cleanEmail || '') as { id: number } | undefined;
  if (existing) {
    res.status(409).json({ error: 'An account with this mobile number or email already exists.' });
    return;
  }

  let mobileVerified = 0;
  if (otp) {
    const otpCheck = verifyLocalDemoOtp(cleanMobile, 'delivery_auth', String(otp));
    if (!otpCheck.ok) {
      res.status(otpCheck.status).json({ error: otpCheck.message });
      return;
    }
    mobileVerified = 1;
  }

  const insert = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO users (name, email, mobile, password_hash, role, mobile_verified, is_active)
         VALUES (?, ?, ?, ?, 'delivery', ?, 1)`
      )
      .run(cleanName, cleanEmail, cleanMobile, hashSecret(pwd), mobileVerified);
    const userId = Number(info.lastInsertRowid);
    db.prepare(
      `INSERT INTO delivery_partners (user_id, vehicle_type, vehicle_number, service_location_id, approval_status, is_available)
       VALUES (?, ?, ?, ?, 'pending', 1)`
    ).run(
      userId,
      String(vehicleType || 'Two-Wheeler').trim(),
      String(vehicleNumber || '').trim().toUpperCase(),
      serviceLocationId ? Number(serviceLocationId) : 1
    );
    return userId;
  });

  const userId = insert();
  const token = createSession(userId);
  const user = resolveUserFromToken(token);
  res.status(201).json({
    token,
    user,
    message: 'Registration submitted. An Admin will review and approve your delivery partner account.',
  });
});

authRouter.post('/delivery/login', (req, res) => {
  const { mobile, password, otp } = req.body || {};
  const cleanMobile = normalizeIndianMobile(String(mobile || ''));
  if (!cleanMobile) {
    res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }

  const account = db
    .prepare(
      `SELECT id, password_hash, is_active FROM users
       WHERE mobile = ? AND role = 'delivery'
       LIMIT 1`
    )
    .get(cleanMobile) as
    | { id: number; password_hash: string | null; is_active: number }
    | undefined;

  if (!account) {
    res.status(404).json({ error: 'No delivery partner account found with this mobile number.' });
    return;
  }
  if (account.is_active !== 1) {
    res.status(403).json({ error: 'This delivery partner account is inactive.' });
    return;
  }

  if (otp) {
    const otpCheck = verifyLocalDemoOtp(cleanMobile, 'delivery_auth', String(otp));
    if (!otpCheck.ok) {
      res.status(otpCheck.status).json({ error: otpCheck.message });
      return;
    }
    db.prepare('UPDATE users SET mobile_verified = 1 WHERE id = ?').run(account.id);
  } else {
    if (!password || !verifySecret(String(password), account.password_hash)) {
      res.status(401).json({ error: 'Incorrect mobile number or password.' });
      return;
    }
  }

  const token = createSession(account.id);
  const user = resolveUserFromToken(token);
  res.json({ token, user });
});
