const asyncErr = require('../middleware/asyncErr');
const sendToken = require('../utils.js/jwtToken.js');
const userService = require('../services/userService');
const Job = require('../models/jobModels');
const CONSTANTS = require('../constants');

//Get user details => /api/v1/me
exports.getUserDetails = asyncErr(async (req, res) => {
    const user = await userService.getUserDetails(req.user.id);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        data: user,
        statusCode: CONSTANTS.HTTP_STATUS.OK
    });
});

// update current user password => /api/v1/password/update
exports.updatePassword = asyncErr(async (req, res) => {
    const user = await userService.updatePassword(
        req.user.id,
        req.body.currentPassword,
        req.body.newPassword
    );

    sendToken(user, CONSTANTS.HTTP_STATUS.OK, res);
});

// update user profile => /api/v1/me/update
exports.updateProfile = asyncErr(async (req, res) => {
    const user = await userService.updateProfile(req.user.id, req.body);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        data: user,
        statusCode: CONSTANTS.HTTP_STATUS.OK
    });
});

// show all applied jobs => /api/v1/jobs/applied
exports.getAppliedJobs = asyncErr(async (req, res) => {
    const jobs = await Job.find({
        [CONSTANTS.JOB.APPLICANT_ID_FIELD]: req.user.id
    }).select(CONSTANTS.JOB.APPLICANT_APPLIED_SELECT);
    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        results: jobs.length,
        data: jobs
    })
});

// Delete user profile => /api/v1/me/delete
exports.deleteProfile = asyncErr(async (req, res) => {
    await userService.deleteProfile(req.user.id, req.user.role);

    res.cookie(CONSTANTS.AUTH.COOKIE_NAME, CONSTANTS.AUTH.LOGGED_OUT_COOKIE_VALUE, {
        expires: new Date(Date.now()),
        httpOnly: true
    });
    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        message: CONSTANTS.MESSAGES.USER.DELETED
    });
});

// Adding controller methods that only accessible by admin


// Show all user => /api/v1/admin/users
exports.getAllUsers = asyncErr(async (req, res) => {
    const users = await userService.getAllUsers(req.query);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        results: users.length,
        data: users
    });
});

// show all jobs published by the employer => /api/v1/jobs/published
exports.getPublishedJobs = asyncErr(async (req, res) => {
   const jobs = await Job.find({user : req.user.id});
    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        results: jobs.length,
        data: jobs
    })
});

// Delete user (Admin only) => /api/v1/admin/user/:id
exports.deleteUserAdmin = asyncErr(async (req, res) => {
    await userService.deleteUserAdmin(req.params.id);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        message: CONSTANTS.MESSAGES.USER.DELETED
    });
});
