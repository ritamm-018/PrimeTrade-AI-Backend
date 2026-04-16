const express = require('express');
const { getAllUsers, getSystemStats } = require('../../controllers/admin.controller');
const { authenticate, authorize } = require('../../middleware/auth.middleware');

const router = express.Router();

// Apply auth and admin role guard to all routes
router.use(authenticate, authorize('admin'));

router.get('/users', getAllUsers);
router.get('/stats', getSystemStats);

module.exports = router;
