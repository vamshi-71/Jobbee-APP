const express = require('express');
const router = express.Router();
const { registerUser, loginUser, forgotPassword, logout, resetPassword } = require('../controllers/authController');
const { isAuthenticatedUser } = require('../middleware/auth.js');

// Register a new user => /api/v1/register
router.route('/register').post(registerUser);

// Login a user => /api/v1/login
router.route('/login').post(loginUser);

// forgot password => /api/v1/password/forgot
router.route('/password/forgot').post(forgotPassword);

//reset password => /api/v1/password/reset/:token
router.route('/password/reset/:token').put(resetPassword);

// Logout a user => /api/v1/logout
router.route('/logout').get(isAuthenticatedUser, logout);

module.exports = router