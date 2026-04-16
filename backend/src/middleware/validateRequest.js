const { validationResult } = require('express-validator');

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    
    const error = new Error('Validation failed');
    error.name = 'ValidationError';
    error.details = details;
    return next(error);
  }
  next();
};

module.exports = { validateRequest };
