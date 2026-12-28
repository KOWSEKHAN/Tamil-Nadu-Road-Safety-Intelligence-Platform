import crypto from 'crypto';
import { getDb } from '../db/database.js';

export function logAudit({ userId = null, action, entityType, entityId = null, cityId = null, details = null }) {
  const db = getDb();
  db.prepare(
    `INSERT INTO administrative_audit_logs (log_id, user_id, action, entity_type, entity_id, city_id, details)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    userId,
    action,
    entityType,
    entityId,
    cityId,
    details ? JSON.stringify(details) : null
  );
}
