const fs = require('fs');
const path = require('path');
const User = require('../models/usersModel');
const Job = require('../models/jobModels');
const ErrorHandler = require('../utils.js/error.js');
const CONSTANTS = require('../constants');
const APIFilters = require('../utils.js/apiFilters');

exports.getAllUsers = async (queryString) => {
    const apiFilters = new APIFilters(User.find(), queryString)
        .filter()
        .sort()
        .limitFields()
        .paginate();

    return apiFilters.query;
};

exports.getUserDetails = async (id) => {
    const user = await User.findById(id).populate({
        path: CONSTANTS.USER.APPLIED_JOBS_VIRTUAL,
        select: CONSTANTS.JOB.APPLIED_JOBS_SELECT
    });
    const {
        resetPasswordExpire,
        resetPasswordToken,
        tokenVersion,
        ...userData
    } = user.toObject();

    return userData;
};

exports.updatePassword = async (id, currentPassword, newPassword) => {
    const user = await User.findById(id).select(CONSTANTS.USER.PASSWORD_SELECT);

    const isPasswordMatch = await user.comparePassword(currentPassword);
    if (!isPasswordMatch) {
        throw new ErrorHandler(
            CONSTANTS.MESSAGES.USER.CURRENT_PASSWORD_INCORRECT,
            CONSTANTS.HTTP_STATUS.UNAUTHORIZED
        );
    }

    if (currentPassword === newPassword) {
        throw new ErrorHandler(
            CONSTANTS.MESSAGES.USER.PASSWORD_REUSE,
            CONSTANTS.HTTP_STATUS.BAD_REQUEST
        );
    }

    user.password = newPassword;
    await user.save();

    return user;
};

exports.updateProfile = async (id, profileData) => {
    const newUserData = {
        name: profileData.name,
        email: profileData.email
    };

    return await User.findByIdAndUpdate(id, newUserData, {
        new: true,
        runValidators: true
    });
};

exports.deleteProfile = async (id, role) => {
    await deleteUserData(id, role);
    return await User.findByIdAndDelete(id);
};

// delete user files and emplyeer jobs
async function deleteUserData (user, role) {
    const userId = user && (user._id || user.id) ? (user._id || user.id) : user;

    if (role === CONSTANTS.USER.ROLES.EMPLOYER) {
        await Job.deleteMany({ user: userId });
    }

    if (role === CONSTANTS.USER.ROLES.USER) {
        const appliedJobs = await Job.find({
            [CONSTANTS.JOB.APPLICANT_ID_FIELD]: userId
        }).select(CONSTANTS.JOB.APPLICANT_APPLIED_SELECT);

        for (const job of appliedJobs) {
            const applicationIndex = job.applicantApplied.findIndex(
                (application) => String(application.id) === String(userId)
            );

            if (applicationIndex === -1) {
                continue;
            }

            const [application] = job.applicantApplied.splice(applicationIndex, 1);
            await job.save();

            if (application.resume) {
                await fs.promises.unlink(path.join(
                    process.env.UPLOAD_PATH,
                    application.resume
                ));
            }
        }
    }
};

// Delte User (Admin only) => /api/v1/admin/user/:id
exports.deleteUserAdmin = async (id) => {
    const user = await User.findById(id);
    if(!user) {
        return new ErrorHandler(
            CONSTANTS.MESSAGES.USER.NOT_FOUND,
            CONSTANTS.HTTP_STATUS.NOT_FOUND
        );
    }
    return await deleteUserData(user, user.role);
}