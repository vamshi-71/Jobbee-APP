const asyncErr = require('../middleware/asyncErr.js');
const jobsService = require('../services/jobsService');
const CONSTANTS = require('../constants');

//Get all jobs => /api/v1/jobs
exports.getJobs = asyncErr(async(req, res, next) => {
    const jobs = await jobsService.getJobs(req.query);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        results: jobs.length,
        data: jobs
    });
});

//Create a new Job which calls /job/new
exports.newJob = asyncErr(async (req, res, next) => {
    const job = await jobsService.newJob(req.body);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        message: CONSTANTS.MESSAGES.JOB.CREATED,
        data: job
    })
});

// Get a single job with id and slug => /api/v1/job/:id/:slug
exports.getSingleJob = asyncErr(async (req, res, next) => {
    const job = await jobsService.getSingleJob(req.params.id, req.params.slug);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        data: job
    });
});

//Update Job => /api/v1/job/:id
exports.updateJob = asyncErr(async (req, res, next) => {
    const job = await jobsService.updateJob(req.params.id, req.body);
    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        message: CONSTANTS.MESSAGES.JOB.UPDATED,
        data: job
    });
});

//Search Jobs with Radius => /api/v1/jobs/radius/:zipcode/:distance
exports.getJobsInRadius = asyncErr(async (req, res, next) => {
    const { zipcode, distance } = req.params;
    const jobs = await jobsService.getJobsInRadius(distance);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        results: jobs.length,
        message: CONSTANTS.formatMessage(CONSTANTS.MESSAGES.JOB.WITHIN_RADIUS, {
            distance,
            zipcode
        }),
        data: jobs
    })
});

// Delete Job => /api/v1/job/:id
exports.deleteJob = asyncErr(async (req, res, next) => {
    const job = await jobsService.deleteJob(req.params.id);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        message: CONSTANTS.MESSAGES.JOB.DELETED,
        data: job
    });
});

// Get status about a topic => /api/v1/job/status/:topic
exports.getJobStatus = asyncErr(async (req, res, next) => {
    const status = await jobsService.getJobStatus(req.params.topic);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        data: status
    });
});

// Apply for a job => /api/v1/job/:id/apply
exports.applyJob = asyncErr(async (req, res, next) => {
    // const job = await jobsService.applyJob(req.params.id, req.files, req.user);
    const job = await jobsService.applyJob(req);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        message: CONSTANTS.MESSAGES.JOB.APPLIED_CONTROLLER,
        data: job
    });
});