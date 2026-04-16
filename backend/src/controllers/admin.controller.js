const { query } = require('../database/connection');

// @desc    Get all users (Dashboard data)
// @route   GET /api/v1/admin/users
// @access  Private/Admin
const getAllUsers = async (req, res) => {
    const { limit = 20, page = 1 } = req.query;
    const offset = (page - 1) * limit;

    const result = await query(
        'SELECT id, name, email, role, is_active, last_login_at, created_at FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2',
        [limit, offset]
    );

    const countResult = await query('SELECT COUNT(*) FROM users');
    
    res.status(200).json({ 
        success: true, 
        count: result.rows.length,
        total: parseInt(countResult.rows[0].count),
        data: result.rows 
    });
};

// @desc    Get system stats
// @route   GET /api/v1/admin/stats
// @access  Private/Admin
const getSystemStats = async (req, res) => {
    const userCount = await query('SELECT COUNT(*) FROM users');
    const taskCount = await query('SELECT COUNT(*) FROM tasks WHERE is_deleted = false');
    const tasksDone = await query("SELECT COUNT(*) FROM tasks WHERE status = 'done' AND is_deleted = false");
    
    const recentUsers = await query('SELECT id, name, email, created_at FROM users ORDER BY created_at DESC LIMIT 5');

    res.status(200).json({
        success: true,
        data: {
            totalUsers: parseInt(userCount.rows[0].count),
            totalTasks: parseInt(taskCount.rows[0].count),
            completedTasks: parseInt(tasksDone.rows[0].count),
            recentSignups: recentUsers.rows
        }
    });
};

module.exports = {
    getAllUsers,
    getSystemStats
};
