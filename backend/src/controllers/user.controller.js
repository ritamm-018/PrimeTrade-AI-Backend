const { query } = require('../database/connection');

// @desc    Get user profile
// @route   GET /api/v1/users/profile
// @access  Private
const getProfile = async (req, res) => {
  // Return current user's profile
  res.status(200).json({ success: true, data: req.user });
};

// @desc    Update user profile
// @route   PUT /api/v1/users/profile
// @access  Private
const updateProfile = async (req, res) => {
  const { name, avatar_url } = req.body;
  const userId = req.user.id;

  const result = await query(
    'UPDATE users SET name = COALESCE($1, name), avatar_url = COALESCE($2, avatar_url) WHERE id = $3 RETURNING id, name, email, role, avatar_url, updated_at',
    [name, avatar_url, userId]
  );

  res.status(200).json({ success: true, data: result.rows[0] });
};

// @desc    Delete user account (soft delete or deactivate)
// @route   DELETE /api/v1/users/profile
// @access  Private
const deleteProfile = async (req, res) => {
    const userId = req.user.id;
    
    await query('UPDATE users SET is_active = false WHERE id = $1', [userId]);
    // Revoke all tokens
    await query('UPDATE refresh_tokens SET is_revoked = true WHERE user_id = $1', [userId]);

    res.status(200).json({ success: true, data: {} });
}


module.exports = {
  getProfile,
  updateProfile,
  deleteProfile
};
