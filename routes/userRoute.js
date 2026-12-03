const express = require('express');
const router = express.Router();

const { getUserDetails, updatePassword, updateProfile, deleteProfile, getAppliedJobs, getPublishedJobs, getAllUsers, deleteUserAdmin } = require('../controllers/userController');
const {isAuthenticatedUser, authorizeRoles} = require('../middleware/auth');
const CONSTANTS = require('../constants');

router.use(isAuthenticatedUser);

// Get user details route
router.route('/me').get(getUserDetails);

// Get user applied jobs
router.route('/jobs/applied').get(
    authorizeRoles(CONSTANTS.USER.ROLES.USER),
    getAppliedJobs
);

router.route('/jobs/published').get(
    authorizeRoles(CONSTANTS.USER.ROLES.EMPLOYER, CONSTANTS.USER.ROLES.ADMIN),
    getPublishedJobs
);


// Update user password route
router.route('/password/update').put(updatePassword);

// Update user profile route
router.route('/me/update').put(updateProfile);

// Delete user profile route
router.route('/me/delete').delete(deleteProfile);

// Admin only routes
router.route('/admin/users').get(
    authorizeRoles(CONSTANTS.USER.ROLES.ADMIN),
    getAllUsers
);

// 
router.route('/admin/user/:id').delete(
    authorizeRoles(CONSTANTS.USER.ROLES.ADMIN),
    deleteUserAdmin
);

module.exports = router;