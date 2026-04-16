const { query } = require('../database/connection');
const sanitizeHtml = require('sanitize-html');

// @desc    Get all tasks for current user
// @route   GET /api/v1/tasks
// @access  Private
const getTasks = async (req, res) => {
  const { status, priority, limit = 10, page = 1, search } = req.query;
  const offset = (page - 1) * limit;

  let queryStr = 'SELECT * FROM tasks WHERE owner_id = $1 AND is_deleted = false';
  const queryParams = [req.user.id];
  let paramIndex = 2;

  if (status) {
    queryStr += ` AND status = $${paramIndex}`;
    queryParams.push(status);
    paramIndex++;
  }

  if (priority) {
    queryStr += ` AND priority = $${paramIndex}`;
    queryParams.push(priority);
    paramIndex++;
  }

  if (search) {
      queryStr += ` AND (title ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`;
      queryParams.push(`%${search}%`);
      paramIndex++;
  }

  queryStr += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
  queryParams.push(limit, offset);

  const result = await query(queryStr, queryParams);
  
  // Get total count for pagination
  let countQueryStr = 'SELECT COUNT(*) FROM tasks WHERE owner_id = $1 AND is_deleted = false';
  const countParams = [req.user.id];
  paramIndex = 2;

  if (status) { countQueryStr += ` AND status = $${paramIndex++}`; countParams.push(status); }
  if (priority) { countQueryStr += ` AND priority = $${paramIndex++}`; countParams.push(priority); }
  if (search) { countQueryStr += ` AND (title ILIKE $${paramIndex++} OR description ILIKE $${paramIndex-1})`; countParams.push(`%${search}%`); }

  const countResult = await query(countQueryStr, countParams);
  const total = parseInt(countResult.rows[0].count);

  res.status(200).json({
    success: true,
    count: result.rows.length,
    pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
    },
    data: result.rows
  });
};

// @desc    Get single task
// @route   GET /api/v1/tasks/:id
// @access  Private
const getTask = async (req, res) => {
  const result = await query('SELECT * FROM tasks WHERE id = $1 AND owner_id = $2 AND is_deleted = false', [req.params.id, req.user.id]);

  if (result.rows.length === 0) {
    return res.status(404).json({ success: false, error: 'Task not found' });
  }

  res.status(200).json({ success: true, data: result.rows[0] });
};

// @desc    Create new task
// @route   POST /api/v1/tasks
// @access  Private
const createTask = async (req, res) => {
  const { title, description, status, priority, due_date, tags } = req.body;
  
  // Sanitize HTML in description
  const cleanDescription = description ? sanitizeHtml(description) : null;

  const result = await query(
    'INSERT INTO tasks (title, description, status, priority, due_date, owner_id, tags) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
    [title, cleanDescription, status || 'todo', priority || 'medium', due_date, req.user.id, tags || []]
  );

  res.status(201).json({ success: true, data: result.rows[0] });
};

// @desc    Update task
// @route   PUT /api/v1/tasks/:id
// @access  Private
const updateTask = async (req, res) => {
  const { title, description, status, priority, due_date, tags } = req.body;
  
  // Check if it exists and belongs to user
  const checkResult = await query('SELECT id FROM tasks WHERE id = $1 AND owner_id = $2 AND is_deleted = false', [req.params.id, req.user.id]);
  if (checkResult.rows.length === 0) {
    return res.status(404).json({ success: false, error: 'Task not found' });
  }

  const cleanDescription = description !== undefined ? sanitizeHtml(description) : undefined;

  const result = await query(
    `UPDATE tasks 
     SET title = COALESCE($1, title), 
         description = COALESCE($2, description), 
         status = COALESCE($3, status), 
         priority = COALESCE($4, priority), 
         due_date = COALESCE($5, due_date), 
         tags = COALESCE($6, tags) 
     WHERE id = $7 AND owner_id = $8
     RETURNING *`,
    [title, cleanDescription, status, priority, due_date, tags, req.params.id, req.user.id]
  );

  res.status(200).json({ success: true, data: result.rows[0] });
};

// @desc    Delete task (soft delete)
// @route   DELETE /api/v1/tasks/:id
// @access  Private
const deleteTask = async (req, res) => {
  const result = await query(
    'UPDATE tasks SET is_deleted = true WHERE id = $1 AND owner_id = $2 RETURNING id',
    [req.params.id, req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ success: false, error: 'Task not found' });
  }

  res.status(200).json({ success: true, data: {} });
};

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask
};
