const asyncErr = require('../middleware/asyncErr');
const sendToken = require('../utils.js/jwtToken.js');
const authService = require('../services/authService');
const CONSTANTS = require('../constants');

// Register a new user => /api/v1/register
exports.registerUser = asyncErr(async (req, res, next) => {
    const { name, email, password, role } = req.body;
    const user = await authService.registerUser({ name, email, password, role });
    sendToken(user, CONSTANTS.HTTP_STATUS.OK, res);
});

// Login a user => /api/v1/login
exports.loginUser = asyncErr(async (req, res, next) => {
    const user = await authService.loginUser(req.body);
    sendToken(user, CONSTANTS.HTTP_STATUS.OK, res, true);
});

// Forgot password => /api/v1/password/forgot
exports.forgotPassword = asyncErr(async (req, res, next) => {
    const resetUrl = `${req.protocol}://${req.get(CONSTANTS.AUTH.HOST_HEADER)}${CONSTANTS.API.PREFIX}/password/reset`;
    const user = await authService.forgotPassword(req.body.email, resetUrl);

    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
        message: CONSTANTS.formatMessage(CONSTANTS.MESSAGES.AUTH.EMAIL_SENT, {
            email: user.email
        }),
        statusCode: CONSTANTS.HTTP_STATUS.OK
    });
});

// Reset password => /api/v1/password/reset/:token  
exports.resetPassword = asyncErr(async (req, res, next) => {
    const user = await authService.resetPassword(req.params.token, req.body.password);
    sendToken(user, CONSTANTS.HTTP_STATUS.OK, res);
});

// Logout a user => /api/v1/logout
exports.logout = asyncErr(async (req, res, next) => {
    // req.user.tokenVersion = (req.user.tokenVersion || 0) + 1;
    // await req.user.save();

    // res.clearCookie(CONSTANTS.AUTH.COOKIE_NAME, {
    //     httpOnly: true,
    //     path: '/'
    // });
      res.cookie(CONSTANTS.AUTH.COOKIE_NAME, CONSTANTS.AUTH.LOGGED_OUT_COOKIE_VALUE, {
      expires: new Date(Date.now()),
      httpOnly: true
    });
    res.status(CONSTANTS.HTTP_STATUS.OK).json({
        success: true,
      message: CONSTANTS.MESSAGES.AUTH.USER_LOGGED_OUT,
      statusCode: CONSTANTS.HTTP_STATUS.OK
    });
});