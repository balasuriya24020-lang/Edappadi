import crypto from 'crypto';
import { db, hashSecret, verifySecret } from './db.ts';

export interface LocalOtpStatus {
  mode: 'local_demo';
  externalApiRequired: false;
}

export function getLocalOtpStatus(): LocalOtpStatus {
  return {
    mode: 'local_demo',
    externalApiRequired: false,
  };
}

export function normalizeIndianMobile(input: string): string | null {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return digits;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return digits.slice(2);
  }
  return null;
}

export function requestLocalDemoOtp(
  rawMobile: string,
  purpose: 'customer_auth' | 'delivery_auth'
): {
  ok: boolean;
  status: number;
  message: string;
  demoOtp?: string;
  cooldownSeconds?: number;
  expiresInSeconds?: number;
} {
  const mobile = normalizeIndianMobile(rawMobile);
  if (!mobile) {
    return {
      ok: false,
      status: 400,
      message: 'Please enter a valid 10-digit Indian mobile number starting with 6-9.',
    };
  }

  const recent = db
    .prepare(
      `SELECT id, last_sent_at FROM otp_records
       WHERE mobile = ? AND purpose = ?
       ORDER BY id DESC LIMIT 1`
    )
    .get(mobile, purpose) as { id: number; last_sent_at: string } | undefined;

  if (recent) {
    const elapsedSec = Math.floor((Date.now() - new Date(recent.last_sent_at + 'Z').getTime()) / 1000);
    if (elapsedSec < 20) {
      return {
        ok: false,
        status: 429,
        message: `Please wait ${20 - elapsedSec} seconds before generating a new code.`,
        cooldownSeconds: 20 - elapsedSec,
      };
    }
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashSecret(otp);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  db.prepare(
    `INSERT INTO otp_records (mobile, purpose, otp_hash, expires_at, attempts, verified, last_sent_at)
     VALUES (?, ?, ?, ?, 0, 0, datetime('now'))`
  ).run(mobile, purpose, otpHash, expiresAt);

  return {
    ok: true,
    status: 200,
    message: `Free local verification code generated for +91 ${mobile}. Valid for 5 minutes.`,
    demoOtp: otp,
    cooldownSeconds: 20,
    expiresInSeconds: 300,
  };
}

export function verifyLocalDemoOtp(
  rawMobile: string,
  purpose: 'customer_auth' | 'delivery_auth',
  otpCode: string
): { ok: boolean; status: number; message: string; mobile?: string } {
  const mobile = normalizeIndianMobile(rawMobile);
  if (!mobile) {
    return { ok: false, status: 400, message: 'Invalid 10-digit Indian mobile number.' };
  }
  const code = String(otpCode || '').trim();
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, status: 400, message: 'Please enter the 6-digit verification code.' };
  }

  const record = db
    .prepare(
      `SELECT id, otp_hash, expires_at, attempts, verified
       FROM otp_records
       WHERE mobile = ? AND purpose = ?
       ORDER BY id DESC LIMIT 1`
    )
    .get(mobile, purpose) as
    | { id: number; otp_hash: string; expires_at: string; attempts: number; verified: number }
    | undefined;

  if (!record || record.verified === 1) {
    return { ok: false, status: 400, message: 'No active code found. Please generate a new code.' };
  }

  if (record.attempts >= 5) {
    return {
      ok: false,
      status: 429,
      message: 'Maximum verification attempts reached. Please generate a new code.',
    };
  }

  if (Date.now() > new Date(record.expires_at).getTime()) {
    return { ok: false, status: 400, message: 'Verification code expired. Please tap Resend Code.' };
  }

  if (!verifySecret(code, record.otp_hash)) {
    db.prepare('UPDATE otp_records SET attempts = attempts + 1 WHERE id = ?').run(record.id);
    return { ok: false, status: 400, message: 'Incorrect verification code. Please try again.' };
  }

  db.prepare('UPDATE otp_records SET verified = 1 WHERE id = ?').run(record.id);
  return { ok: true, status: 200, message: 'Mobile number verified locally.', mobile };
}
