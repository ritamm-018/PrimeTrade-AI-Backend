const express = require('express');
const { body } = require('express-validator');
const { getTasks, getTask, createTask, updateTask, deleteTask } = require('../../controllers/task.controller');
const { validateRequest } = require('../../middleware/validateRequest');
const { authenticate } = require('../../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate);

const createValidation = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
  body('status').optional().isIn(['todo', 'in_progress', 'done', 'cancelled']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('due_date').optional().isISO8601().toDate(),
  body('tags').optional().isArray()
];

const updateValidation = [
  body('title').optional().trim().notEmpty().isLength({ max: 200 }),
  body('status').optional().isIn(['todo', 'in_progress', 'done', 'cancelled']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('due_date').optional().isISO8601().toDate(),
  body('tags').optional().isArray()
];

router.route('/')
  .get(getTasks)
  .post(createValidation, validateRequest, createTask);

router.route('/:id')
  .get(getTask)
  .put(updateValidation, validateRequest, updateTask)
  .delete(deleteTask);

module.exports = router;
