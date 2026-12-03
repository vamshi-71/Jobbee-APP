const express = require('express');
const router = express.Router();

//Importing jobs from controller
const { getJobs,
    getSingleJob,
    newJob,
    getJobsInRadius,
    updateJob,
    deleteJob,
    getJobStatus,
    applyJob
} = require('../controllers/jobsControllers');

const { isAuthenticatedUser, authorizeRoles } = require('../middleware/auth.js');
const CONSTANTS = require('../constants');

// Get method routes
// Fetch all jobs => /api/v1/jobs
router.route('/jobs').get(getJobs);

// Get a single job with id and slug => /api/v1/job/:id/:slug
router.route('/job/:id/:slug').get(getSingleJob);

// Search Jobs with Radius => /api/v1/jobs/radius/:zipcode/:distance
router.route('/job/radius/:zipcode/:distance').get(getJobsInRadius);

// Get status of jobs => /api/v1/jobs/status/:topic
router.route('/jobs/status/:topic').get(getJobStatus);

// Post, Put and Delete method routes
// Create a new Job which calls /job/new
router.route('/job/new').post(
    isAuthenticatedUser,
    authorizeRoles(CONSTANTS.USER.ROLES.EMPLOYER, CONSTANTS.USER.ROLES.ADMIN),
    newJob
);

// Update Job => /api/v1/job/:id
router.route('/job/:id')
    .put(
        isAuthenticatedUser,
        authorizeRoles(CONSTANTS.USER.ROLES.EMPLOYER, CONSTANTS.USER.ROLES.ADMIN),
        updateJob
    )
    .delete(
        isAuthenticatedUser,
        authorizeRoles(CONSTANTS.USER.ROLES.EMPLOYER, CONSTANTS.USER.ROLES.ADMIN),
        deleteJob
    );

// Apply for a job => /api/v1/job/:id/apply
router.route('/job/:id/apply').put(
    isAuthenticatedUser,
    authorizeRoles(CONSTANTS.USER.ROLES.USER),
    applyJob
);
module.exports = router;