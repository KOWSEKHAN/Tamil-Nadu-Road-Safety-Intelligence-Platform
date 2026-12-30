import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { queryOne } from '../db/libsqlAdapter.js';

export async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await queryOne(
      'SELECT user_id, full_name, email, role_id, is_active FROM users WHERE user_id = ?',
      [payload.user_id]
    );

    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Account is inactive or not found' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role_id)) {
      return res.status(403).json({ error: 'Insufficient role permissions' });
    }
    next();
  };
}

export function requireCityAccess(permissionField = 'can_view') {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (req.user.role_id === 'super_admin') {
      return next();
    }
    const cityId = req.params.cityId || req.body?.city_id || req.query?.city_id;
    if (!cityId) {
      return res.status(400).json({ error: 'city_id is required for city-level access check' });
    }

    try {
      const perm = await queryOne(
        'SELECT can_view, can_edit, can_publish FROM user_city_permissions WHERE user_id = ? AND city_id = ?',
        [req.user.user_id, cityId]
      );

      if (!perm || !perm[permissionField]) {
        return res.status(403).json({ error: 'You do not have permission for this city' });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
