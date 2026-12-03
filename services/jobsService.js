const Job = require('../models/jobModels');
const ErrorHandler = require('../utils.js/error.js');
const APIFilters = require('../utils.js/apiFilters.js');
const path = require('path');
const CONSTANTS = require('../constants');
const fs = require('fs');

exports.getJobs = async (queryString) => {
    const apiFilters = new APIFilters(Job.find(), queryString)
        .filter()
        .sort()
        .limitFields()
        .searchByTopic()
        .paginate();

    return apiFilters.query;
};

exports.newJob = async (jobData) => Job.create(jobData);

exports.getSingleJob = async (id, slug) => {
    const job = await Job.findById(id).where(CONSTANTS.JOB.SLUG_FIELD)
    .equals(slug)
    .populate({
        path: CONSTANTS.JOB.USER_ID_FIELD,
        select: CONSTANTS.JOB.RECRUITER_NAME
    });
    // const job = await Job.find({ $and: [{ _id: id }, { slug: slug }] }).populate({
    //     path: 'user',
    //     select: 'name'
    // });

    if (!job || job.length === 0) {
        throw new ErrorHandler(CONSTANTS.MESSAGES.JOB.NOT_FOUND, CONSTANTS.HTTP_STATUS.NOT_FOUND);
    }

    return job;
};

exports.updateJob = async (id, jobData) => {
    const existingJob = await Job.findById(id);

    if (!existingJob) {
        throw new ErrorHandler(CONSTANTS.MESSAGES.JOB.NOT_FOUND, CONSTANTS.HTTP_STATUS.NOT_FOUND);
    }

    // check if the user is the owner of the job or an admin
    if (existingJob.user.toString() !== req.user.id && req.user.role !== CONSTANTS.USER_ROLES.ADMIN) {
        return new ErrorHandler(CONSTANTS.MESSAGES.JOB.NOT_ALLOWED, CONSTANTS.HTTP_STATUS.FORBIDDEN);
    }

    for (let i = 0; i < deleteJob.applicantApplied.length; i++) {
        const application = deleteJob.applicantApplied[i];
        if (application.resume) {
            await fs.promises.unlink
                (path.join(
                    process.env.UPLOAD_PATH,
                    application.resume
                ));
        }
    }
    return Job.findByIdAndUpdate(id, jobData, {
        new: true,
        runValidators: true
    });
};

exports.getJobsInRadius = async (distance) => {
    const [lng, lat] = CONSTANTS.JOB.DEFAULT_LOCATION.RADIUS_COORDINATES;
    const radius = distance / CONSTANTS.JOB.MILES_PER_EARTH_RADIUS;

    return Job.find({
        location: {
            [CONSTANTS.MONGO_OPERATORS.GEO_WITHIN]: {
                [CONSTANTS.MONGO_OPERATORS.CENTER_SPHERE]: [[lng, lat], radius]
            }
        }
    });
};

exports.deleteJob = async (id) => {
    const existingJob = await Job.findById(id);

    if (!existingJob) {
        throw new ErrorHandler(CONSTANTS.MESSAGES.JOB.NOT_FOUND, CONSTANTS.HTTP_STATUS.NOT_FOUND);
    }

    return Job.findByIdAndDelete(id);
};

exports.getJobStatus = async (topic) => {
    const status = await Job.aggregate([
        {
            [CONSTANTS.MONGO_OPERATORS.MATCH]: {
                [CONSTANTS.MONGO_OPERATORS.TEXT]: {
                    [CONSTANTS.MONGO_OPERATORS.SEARCH]: CONSTANTS.formatMessage(
                        CONSTANTS.API_FILTERS.SEARCH_PHRASE_TEMPLATE,
                        { topic }
                    )
                }
            }
        },
        {
            [CONSTANTS.MONGO_OPERATORS.GROUP]: {
                _id: {
                    [CONSTANTS.MONGO_OPERATORS.TO_UPPER]: CONSTANTS.JOB.AGGREGATE_FIELDS.EXPERIENCE
                },
                totalJobs: {
                    [CONSTANTS.MONGO_OPERATORS.SUM]:
                        CONSTANTS.JOB.AGGREGATE_COUNT_PER_DOCUMENT
                },
                avgPositions: {
                    [CONSTANTS.MONGO_OPERATORS.AVG]: CONSTANTS.JOB.AGGREGATE_FIELDS.POSITIONS
                },
                minSalary: {
                    [CONSTANTS.MONGO_OPERATORS.MIN]: CONSTANTS.JOB.AGGREGATE_FIELDS.SALARY
                },
                maxSalary: {
                    [CONSTANTS.MONGO_OPERATORS.MAX]: CONSTANTS.JOB.AGGREGATE_FIELDS.SALARY
                },
                avgSalary: {
                    [CONSTANTS.MONGO_OPERATORS.AVG]: CONSTANTS.JOB.AGGREGATE_FIELDS.SALARY
                }
            }
        }
    ]);

    if (status.length === 0) {
        throw new ErrorHandler(
            CONSTANTS.formatMessage(CONSTANTS.MESSAGES.JOB.NO_STATUS_FOUND, { topic }),
            CONSTANTS.HTTP_STATUS.OK
        );
    }

    return status;
};

exports.applyJob = async (req) => {
  let job = await Job.findById(req.params.id).select(CONSTANTS.JOB.APPLICANT_APPLIED_SELECT);

    if (!job) {
        return new ErrorHandler(
            CONSTANTS.MESSAGES.JOB.NOT_FOUND_PERIOD,
            CONSTANTS.HTTP_STATUS.NOT_FOUND
        );
    }

    // Check that if job last date has been passed or not
    if (job.lastDate < new Date(Date.now())) {
        return new ErrorHandler(
            CONSTANTS.MESSAGES.JOB.APPLICATION_DATE_PASSED,
            CONSTANTS.HTTP_STATUS.BAD_REQUEST
        );
    }

    // Check if user has applied before
    for (let i = 0; i < job.applicantApplied.length; i++) {
        if (job.applicantApplied[i].id === req.user.id) {
            return new ErrorHandler(
                CONSTANTS.MESSAGES.JOB.ALREADY_APPLIED,
                CONSTANTS.HTTP_STATUS.BAD_REQUEST
            );
        }
    }

    // Check the files
    if (!req.files) {
        return new ErrorHandler(CONSTANTS.MESSAGES.JOB.RESUME_REQUIRED, CONSTANTS.HTTP_STATUS.BAD_REQUEST);
    }

    const file = req.files.file;

    // Check file type
    if (!CONSTANTS.JOB.UPLOAD_FILE_EXTENSION_PATTERN.test(path.extname(file.name))) {
        return new ErrorHandler(
            CONSTANTS.MESSAGES.JOB.RESUME_INVALID_TYPE,
            CONSTANTS.HTTP_STATUS.BAD_REQUEST
        );
    }

    // Check doucument size
    if (file.size > process.env.MAX_FILE_SIZE) {
        return new ErrorHandler(
            CONSTANTS.MESSAGES.JOB.RESUME_TOO_LARGE,
            CONSTANTS.HTTP_STATUS.BAD_REQUEST
        );
    }

    // Renaming resume
    file.name = `${req.user.name.replace(
        CONSTANTS.JOB.FILE_NAME_SPACE,
        CONSTANTS.JOB.FILE_NAME_SEPARATOR
    )}_${job._id}${path.parse(file.name).ext}`;

    file.mv(path.join(
        process.env.UPLOAD_PATH,
        file.name
    ), async err => {
        if (err) {
            console.log(err);
            return new ErrorHandler(
                CONSTANTS.MESSAGES.JOB.RESUME_UPLOAD_FAILED,
                CONSTANTS.HTTP_STATUS.INTERNAL_SERVER_ERROR
            );
        }

        await Job.findByIdAndUpdate(req.params.id, {
            [CONSTANTS.MONGO_OPERATORS.PUSH]: {
                [CONSTANTS.JOB.APPLICANT_APPLIED_FIELD]: {
                    id: req.user.id,
                    resume: file.name
                }
            }
        }, {
            new: true,
            runValidators: true,
            useFindAndModify: false
        });

        res.status(CONSTANTS.HTTP_STATUS.OK).json({
            success: true,
            message: CONSTANTS.MESSAGES.JOB.APPLIED,
            data: file.name
        })

    });
}
