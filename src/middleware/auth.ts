import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { adminUsers } from '../db/schema.ts';
import { ensureSeededOnce } from '../db/seed.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminUser?: {
    id: number;
    email: string;
    role: string;
    displayName: string | null;
  };
}

const DEFAULT_OWNER_EMAILS = ['laminmarega28@gmail.com', 'assgaye83@gmail.com'];

function getOwnerAllowlist(): Set<string> {
  const configured = (process.env['OWNER_EMAILS'] ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set(configured.length > 0 ? configured : DEFAULT_OWNER_EMAILS);
}

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token' });
    return;
  }

  try {
    await ensureSeededOnce();
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email ?? '').trim().toLowerCase();

    if (!email || decoded.email_verified !== true) {
      res.status(403).json({ error: 'Forbidden: A verified Google email address is required.' });
      return;
    }

    const ownerAllowlist = getOwnerAllowlist();
    if (!ownerAllowlist.has(email)) {
      res.status(403).json({
        error: 'Access restricted: Only the website owner can access L Creation Studio Admin.',
      });
      return;
    }

    const matched = await db
      .select()
      .from(adminUsers)
      .where(sql`LOWER(${adminUsers.email}) = ${email}`)
      .limit(1);

    const adminRecord = matched[0];
    if (!adminRecord || !adminRecord.isActive || adminRecord.role !== 'owner') {
      res.status(403).json({
        error: 'Access restricted: Only the website owner can access L Creation Studio Admin.',
      });
      return;
    }

    if (adminRecord.uid !== decoded.uid || (!adminRecord.displayName && decoded.name)) {
      await db
        .update(adminUsers)
        .set({
          uid: decoded.uid,
          displayName: adminRecord.displayName || decoded.name || null,
        })
        .where(eq(adminUsers.id, adminRecord.id));
    }

    req.user = decoded;
    req.adminUser = {
      id: adminRecord.id,
      email: adminRecord.email,
      role: adminRecord.role,
      displayName: adminRecord.displayName || decoded.name || null,
    };
    next();
  } catch (error) {
    console.error('Owner verification failed:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token' });
  }
};
