const express = require('express');
const { query } = require('../database/connection');
const router = express.Router();

/**
 * @swagger
 * /health:
 *   get:
 *     summary: System health check
 *     description: Returns the health status of the API and its dependencies
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: System is healthy
 */
router.get('/', async (req, res) => {
  const healthcheck = {
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    services: {
      database: 'down',
    }
  };

  try {
    await query('SELECT 1');
    healthcheck.services.database = 'up';
    res.status(200).json({ success: true, data: healthcheck });
  } catch (e) {
    healthcheck.message = e.message;
    res.status(503).json({ success: false, data: healthcheck });
  }
});

module.exports = router;
