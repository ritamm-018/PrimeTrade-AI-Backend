const express = require('express');
const { body } = require('express-validator');
const { getProfile, updateProfile, deleteProfile } = require('../../controllers/user.controller');
const { validateRequest } = require('../../middleware/validateRequest');
const { authenticate } = require('../../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate); // Protect all user routes

const updateValidation = [
    body('name').optional().trim().isLength({ max: 100 }),
    body('avatar_url').optional().isURL().withMessage('Must be a valid URL')
];

router.get('/profile', getProfile);
router.put('/profile', updateValidation, validateRequest, updateProfile);
router.delete('/profile', deleteProfile);

module.exports = router;
