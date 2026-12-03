const jwt = require('jsonwebtoken');
const userModel = require('../models/usersModel');
const asyncErr = require('../middleware/asyncErr');
const ErrorHandler = require('../utils.js/error.js');
const CONSTANTS = require('../constants');

// Check if user is authenticated or not
exports.isAuthenticatedUser = asyncErr(async (req, res, next) => {
    let token = req.cookies[CONSTANTS.AUTH.COOKIE_NAME];
    // Check if the token is present in the Authorization header
    if (req.headers[CONSTANTS.AUTH.AUTHORIZATION_HEADER] &&
        req.headers[CONSTANTS.AUTH.AUTHORIZATION_HEADER].startsWith(CONSTANTS.AUTH.BEARER_PREFIX)) {
        token = req.headers[CONSTANTS.AUTH.AUTHORIZATION_HEADER]
            .split(CONSTANTS.AUTH.HEADER_VALUE_SEPARATOR)[1];
    };

    if(!token) {
        return next(new ErrorHandler(
            CONSTANTS.MESSAGES.AUTH.LOGIN_REQUIRED,
            CONSTANTS.HTTP_STATUS.UNAUTHORIZED
        ));
    };

    const decodedData = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await userModel.findById(decodedData.id);

    // if (!req.user || (decodedData.tokenVersion || 0) !== (req.user.tokenVersion || 0)) {
    //     return next(new ErrorHandler(
    //         CONSTANTS.MESSAGES.AUTH.LOGIN_REQUIRED,
    //         CONSTANTS.HTTP_STATUS.UNAUTHORIZED
    //     ));
    // }

    next();
});

// Handling user roles
exports.authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(new ErrorHandler(
                CONSTANTS.formatMessage(CONSTANTS.MESSAGES.AUTH.ROLE_NOT_ALLOWED, {
                    role: req.user.role
                }),
                CONSTANTS.HTTP_STATUS.FORBIDDEN
            ));
        }
        next();
    };
};