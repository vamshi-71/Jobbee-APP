const CONSTANTS = require('../constants');

// create and send token and save in the cookie
const sendToken = (user, statusCode, res, includeUserDetails = false) => {
    // Create JWT token
    const token = user.getJWTToken();

    // Options for cookie
    const options = {
        expires: new Date(Date.now() +
            process.env.COOKIE_EXPIRE_TIME *
            CONSTANTS.AUTH.COOKIE_EXPIRY_MILLISECONDS_PER_DAY),
        httpOnly: true
    };

    // if(process.env.NODE_ENV === 'production') {
    //     options.secure = true;
    // }
    
    const response = {
        success: true,
        token,
        statusCode
    };

    if (includeUserDetails) {
        response.name = user.name;
        response.email = user.email;
        response.role = user.role;
    }

    res.status(statusCode).cookie(CONSTANTS.AUTH.COOKIE_NAME, token, options).json(response);
}

module.exports = sendToken;