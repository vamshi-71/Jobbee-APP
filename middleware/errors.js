const ErrorHandler = require('../utils.js/error')
const CONSTANTS = require('../constants');

module.exports = (err, req, res, next) => {
    err.statusCode = err.statusCode || CONSTANTS.HTTP_STATUS.INTERNAL_SERVER_ERROR;

    if (process.env.NODE_ENV === CONSTANTS.RUNTIME.DEVELOPMENT) {
        res.status(err.statusCode).json({
            success: false,
            error: err,
            statusCode: err.statusCode,
            message: err.message,
            stack: err.stack
        });
        return;
    }
     
    if (process.env.NODE_ENV === CONSTANTS.RUNTIME.PRODUCTION) {
        let error = {...err};
        error.message = err.message;

        // Wrong Mongoose Object ID Error
        if (err.name === CONSTANTS.RUNTIME.MONGOOSE_CAST_ERROR) {
            const message = CONSTANTS.formatMessage(
                CONSTANTS.MESSAGES.ERROR.INVALID_RESOURCE_ID,
                { path: err.path }
            );
            error = new ErrorHandler(message, CONSTANTS.HTTP_STATUS.NOT_FOUND);
        }

        // Handling Mongoose Validation Error
        if (err.name === CONSTANTS.RUNTIME.MONGOOSE_VALIDATION_ERROR) {
            const message = Object.values(err.errors).map(value => value.message);
            error = new ErrorHandler(message, CONSTANTS.HTTP_STATUS.BAD_REQUEST);
        }

        // Handling Mongoose duplicate key error
        if (err.code === CONSTANTS.RUNTIME.MONGOOSE_DUPLICATE_KEY_CODE) {
            const message = CONSTANTS.formatMessage(
                CONSTANTS.MESSAGES.ERROR.DUPLICATE_RESOURCE,
                { fields: Object.keys(err.keyValue) }
            );
            error = new ErrorHandler(message, CONSTANTS.HTTP_STATUS.BAD_REQUEST);
        }

        // Handling Wrong JWT token error
        if (err.name === CONSTANTS.RUNTIME.JWT_INVALID_ERROR) {
            error = new ErrorHandler(
                CONSTANTS.MESSAGES.ERROR.JWT_INVALID,
                CONSTANTS.HTTP_STATUS.INTERNAL_SERVER_ERROR
            );
        }

        // Handling Expired JWT token error
        if (err.name === CONSTANTS.RUNTIME.JWT_EXPIRED_ERROR) {
            error = new ErrorHandler(
                CONSTANTS.MESSAGES.ERROR.JWT_EXPIRED,
                CONSTANTS.HTTP_STATUS.INTERNAL_SERVER_ERROR
            );
        }

        res.status(error.statusCode).json({
            success: false,
            statusCode: error.statusCode,
            message: error.message || CONSTANTS.RUNTIME.UNKNOWN_ERROR_MESSAGE
        });
        return;
    }

    res.status(err.statusCode).json({
        success: false,
        statusCode: err.statusCode,
        message: err.message
    });
}