import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { queryOne, queryAll } from '../db/libsqlAdapter.js';
import { config } from '../config/env.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await queryOne(
      `SELECT u.user_id, u.full_name, u.email, u.password_hash, u.role_id, u.is_active, r.role_name
       FROM users u
       JOIN roles r ON u.role_id = r.role_id
       WHERE u.email = ?`,
      [email.trim().toLowerCase()]
    );

    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Invalid credentials or inactive account' });
    }

    const valid = bcrypt.compareSync(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const permissions = await queryAll(
      'SELECT city_id, can_view, can_edit, can_publish FROM user_city_permissions WHERE user_id = ?',
      [user.user_id]
    );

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
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticateToken, async (req, res, next) => {
  try {
    const permissions = await queryAll(
      'SELECT city_id, can_view, can_edit, can_publish FROM user_city_permissions WHERE user_id = ?',
      [req.user.user_id]
    );

    res.json({
      user: {
        ...req.user,
        city_permissions: permissions,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
