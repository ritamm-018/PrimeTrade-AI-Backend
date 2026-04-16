const logger = require('../config/logger');

const errorHandler = (err, req, res, next) => {
  logger.error(`${err.name}: ${err.message}\n${err.stack}`);

  // Default error format
  const errorResponse = {
    success: false,
    error: 'Internal Server Error',
    message: err.message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  };

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      details: err.details
    });
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Authentication failed or token invalid'
    });
  }

  if (err.name === 'ForbiddenError') {
    return res.status(403).json({
      success: false,
      error: 'Forbidden',
      message: 'You do not have permission to access this resource'
    });
  }
  
  if (err.name === 'NotFoundError') {
      return res.status(404).json({
          success: false,
          error: 'Not Found',
          message: err.message
      });
  }

  return res.status(err.status || 500).json(errorResponse);
};

module.exports = { errorHandler };
