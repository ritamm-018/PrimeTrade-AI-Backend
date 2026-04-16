const jwt = require('jsonwebtoken');
const { query } = require('../database/connection');

const authenticate = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      const error = new Error('Not authorized to access this route');
      error.name = 'UnauthorizedError';
      throw error;
    }

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    
    // Check if user still exists
    const result = await query('SELECT id, name, email, role, is_active FROM users WHERE id = $1 AND is_active = true', [decoded.id]);
    
    if (result.rows.length === 0) {
      const error = new Error('The user belonging to this token no longer exists or is deactivated.');
      error.name = 'UnauthorizedError';
      throw error;
    }

    req.user = result.rows[0];
    next();
  } catch (err) {
    const error = new Error('Not authorized to access this route');
    error.name = 'UnauthorizedError';
    next(error);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      const error = new Error(`User role '${req.user.role}' is not authorized to access this route`);
      error.name = 'ForbiddenError';
      return next(error);
    }
    next();
  };
};

module.exports = { authenticate, authorize };
