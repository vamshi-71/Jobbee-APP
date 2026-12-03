const crypto = require('crypto');
const User = require('../models/usersModel');
const ErrorHandler = require('../utils.js/error.js');
const sendEmail = require('../utils.js/sendEmail.js');
const CONSTANTS = require('../constants');

exports.registerUser = async (userData) => User.create(userData);

// Login user
// reqBody: { email, password }
// returns: user data if successful, throws error if not
exports.loginUser = async (reqBody) => {
    const { email, password } = reqBody;
    if (!email || !password) {
        throw new ErrorHandler(
            CONSTANTS.MESSAGES.AUTH.LOGIN_CREDENTIALS_REQUIRED,
            CONSTANTS.HTTP_STATUS.BAD_REQUEST
        );
    }

    const user = await User.findOne({ email }).select(CONSTANTS.USER.PASSWORD_SELECT);

    if (!user) {
        throw new ErrorHandler(CONSTANTS.MESSAGES.AUTH.INVALID_EMAIL, CONSTANTS.HTTP_STATUS.UNAUTHORIZED);
    }

    const isPasswordMatch = await user.comparePassword(password);

    if (!isPasswordMatch) {
        throw new ErrorHandler(
            CONSTANTS.MESSAGES.AUTH.INVALID_PASSWORD,
            CONSTANTS.HTTP_STATUS.UNAUTHORIZED
        );
    }

    return user;
};

exports.forgotPassword = async (email, resetUrl) => {
    const user = await User.findOne({ email });

    if (!user) {
        throw new ErrorHandler(
            CONSTANTS.formatMessage(CONSTANTS.MESSAGES.AUTH.USER_NOT_FOUND, { email }),
            CONSTANTS.HTTP_STATUS.NOT_FOUND
        );
    }

    // Generate reset token
    const resetToken = user.getResetPasswordToken();
    // Save the user with the reset token and expiration
    await user.save({ validateBeforeSave: false });

    const message = CONSTANTS.formatMessage(CONSTANTS.MESSAGES.AUTH.PASSWORD_RESET_EMAIL_BODY, {
        resetUrl,
        resetToken
    });

    try {
        await sendEmail({
            email: user.email,
            subject: CONSTANTS.MESSAGES.AUTH.PASSWORD_RESET_EMAIL_SUBJECT,
            message
        });
    } catch (error) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save({ validateBeforeSave: false });

        throw new ErrorHandler(error.message, CONSTANTS.HTTP_STATUS.INTERNAL_SERVER_ERROR);
    }

    return user;
};

exports.resetPassword = async (token, password) => {
    // Hash the token to compare with the stored hashed token
    const resetPasswordToken = crypto.createHash(CONSTANTS.AUTH.HASH_ALGORITHM)
        .update(token)
        .digest(CONSTANTS.AUTH.HASH_ENCODING);

    // Find the user by the reset token and ensure the token has not expired
    const user = await User.findOne({
        [CONSTANTS.USER.RESET_PASSWORD_TOKEN_FIELD]: resetPasswordToken,
        [CONSTANTS.USER.RESET_PASSWORD_EXPIRE_FIELD]: {
            [CONSTANTS.MONGO_OPERATORS.GREATER_THAN]: Date.now()
        }
    });

    // If user is not found, it means the token is invalid or has expired
    if (!user) {
        throw new ErrorHandler(
            CONSTANTS.MESSAGES.AUTH.INVALID_OR_EXPIRED_RESET_TOKEN,
            CONSTANTS.HTTP_STATUS.BAD_REQUEST
        );
    }

    // Set the new password and clear the reset token fields
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    return user;
};
