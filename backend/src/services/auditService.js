import crypto from 'crypto';
import { executeSql } from '../db/libsqlAdapter.js';

export async function logAudit({ userId = null, action, entityType, entityId = null, cityId = null, details = null }) {
  await executeSql(
    `INSERT INTO administrative_audit_logs (log_id, user_id, action, entity_type, entity_id, city_id, details)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      crypto.randomUUID(),
      userId,
      action,
      entityType,
      entityId,
      cityId,
      details ? JSON.stringify(details) : null,
    ]
  );
}
