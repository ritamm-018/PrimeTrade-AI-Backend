const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { query } = require('../database/connection');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/token.utils');
const logger = require('../config/logger');

// @desc    Register a new user
// @route   POST /api/v1/auth/register
// @access  Public
const register = async (req, res) => {
  const { name, email, password } = req.body;

  // Check if user exists
  const existingUser = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existingUser.rows.length > 0) {
    return res.status(400).json({ success: false, error: 'User with this email already exists' });
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  // Determine role based on email for testing (in prod this would be strictly controlled)
  const role = email.includes('admin') ? 'admin' : 'user';

  // Create user
  const result = await query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, avatar_url, created_at',
    [name, email, passwordHash, role]
  );
  
  const user = result.rows[0];

  // Generate tokens
  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);

  // Hash refresh token before storing
  const hashedRefreshToken = crypto.createHash('sha256').update(refreshToken).digest('hex');

  // Store refresh token
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

  await query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address) VALUES ($1, $2, $3, $4, $5)',
    [user.id, hashedRefreshToken, expiresAt, req.headers['user-agent'], req.ip]
  );

  res.status(201).json({
    success: true,
    data: {
      user,
      accessToken,
      refreshToken
    }
  });
};

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
const login = async (req, res) => {
  const { email, password } = req.body;

  // Check user
  const result = await query('SELECT * FROM users WHERE email = $1 AND is_active = true', [email]);
  if (result.rows.length === 0) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }

  const user = result.rows[0];

  // Check password
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }

  // Generate tokens
  const accessToken = generateAccessToken(user.id, user.role);
  const refreshToken = generateRefreshToken(user.id);

  // Hash refresh token before storing
  const hashedRefreshToken = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address) VALUES ($1, $2, $3, $4, $5)',
    [user.id, hashedRefreshToken, expiresAt, req.headers['user-agent'], req.ip]
  );
  
  // Update last login
  await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

  // Remove password from response
  delete user.password_hash;

  res.status(200).json({
    success: true,
    data: {
      user,
      accessToken,
      refreshToken
    }
  });
};

// @desc    Refresh token
// @route   POST /api/v1/auth/refresh
// @access  Public
const refresh = async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(401).json({ success: false, error: 'Refresh token is required' });
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const hashedToken = crypto.createHash('sha256').update(refreshToken).digest('hex');

    // Check if token exists in DB and is not revoked
    const result = await query(
      'SELECT * FROM refresh_tokens WHERE user_id = $1 AND token_hash = $2 AND is_revoked = false AND expires_at > NOW()',
      [decoded.id, hashedToken]
    );

    if (result.rows.length === 0) {
      throw new Error('Invalid or expired refresh token');
    }

    // Get user to ensure they still exist and get role
    const userResult = await query('SELECT id, role, is_active FROM users WHERE id = $1', [decoded.id]);
    if (userResult.rows.length === 0 || !userResult.rows[0].is_active) {
      throw new Error('User no longer exists or is deactivated');
    }

    const newAccessToken = generateAccessToken(decoded.id, userResult.rows[0].role);

    res.status(200).json({
      success: true,
      data: {
        accessToken: newAccessToken
      }
    });
  } catch (err) {
    logger.error('Refresh token error:', err.message);
    res.status(401).json({ success: false, error: 'Invalid or expired refresh token' });
  }
};

// @desc    Logout user
// @route   POST /api/v1/auth/logout
// @access  Private
const logout = async (req, res) => {
  const { refreshToken } = req.body;
  const userId = req.user.id;

  if (refreshToken) {
      const hashedToken = crypto.createHash('sha256').update(refreshToken).digest('hex');
      // Revoke this specific token
      await query('UPDATE refresh_tokens SET is_revoked = true WHERE user_id = $1 AND token_hash = $2', [userId, hashedToken]);
  } else {
      // Revoke all tokens for this user on logout from all devices (optional behavior)
      // await query('UPDATE refresh_tokens SET is_revoked = true WHERE user_id = $1', [userId]);
  }

  res.status(200).json({ success: true, data: {} });
};

// @desc    Get current logged in user
// @route   GET /api/v1/auth/me
// @access  Private
const getMe = async (req, res) => {
  const user = req.user;
  res.status(200).json({ success: true, data: user });
};


module.exports = {
  register,
  login,
  refresh,
  logout,
  getMe
};
