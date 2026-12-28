import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/database.js';
import { config } from '../config/env.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const db = getDb();
  const user = db
    .prepare(
      `SELECT u.user_id, u.full_name, u.email, u.password_hash, u.role_id, u.is_active, r.role_name
       FROM users u
       JOIN roles r ON u.role_id = r.role_id
       WHERE u.email = ?`
    )
    .get(email.trim().toLowerCase());

  if (!user || !user.is_active) {
    return res.status(401).json({ error: 'Invalid credentials or inactive account' });
  }

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const permissions = db
    .prepare('SELECT city_id, can_view, can_edit, can_publish FROM user_city_permissions WHERE user_id = ?')
    .all(user.user_id);

  const token = jwt.sign(
    { user_id: user.user_id, role_id: user.role_id },
    config.jwtSecret,
    { expiresIn: '12h' }
  );

  res.json({
    token,
    user: {
      user_id: user.user_id,
      full_name: user.full_name,
      email: user.email,
      role_id: user.role_id,
      role_name: user.role_name,
      city_permissions: permissions,
    },
  });
});

router.get('/me', authenticateToken, (req, res) => {
  const db = getDb();
  const permissions = db
    .prepare('SELECT city_id, can_view, can_edit, can_publish FROM user_city_permissions WHERE user_id = ?')
    .all(req.user.user_id);

  res.json({
    user: {
      ...req.user,
      city_permissions: permissions,
    },
  });
});

export default router;
