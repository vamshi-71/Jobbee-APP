const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const CONSTANTS = require('../constants');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, CONSTANTS.MESSAGES.USER.NAME_REQUIRED],
    },
    email: {
        type: String,
        required: [true, CONSTANTS.MESSAGES.USER.EMAIL_REQUIRED],
        unique: true,
        validate: [validator.isEmail, CONSTANTS.MESSAGES.USER.INVALID_EMAIL]
    },
    role:{
        type: String,
        enum: {
            values: CONSTANTS.USER.ASSIGNABLE_ROLES,
            message: CONSTANTS.MESSAGES.USER.INVALID_ROLE
        },
        default: CONSTANTS.USER.DEFAULT_ROLE
    },
    password: {
        type: String,
        required: [true, CONSTANTS.MESSAGES.USER.PASSWORD_REQUIRED],
        minlength: [
            CONSTANTS.USER.PASSWORD_MIN_LENGTH,
            CONSTANTS.MESSAGES.USER.PASSWORD_TOO_SHORT
        ],
        select: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date
},
{
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Encrypting password before saving user
userSchema.pre(CONSTANTS.USER.SAVE_HOOK, async function() {
    if (!this.isModified(CONSTANTS.USER.PASSWORD_FIELD)) return;

    this.password = await bcrypt.hash(this.password, CONSTANTS.USER.PASSWORD_HASH_ROUNDS);
});

// return JWT token
userSchema.methods.getJWTToken = function() {
    return jwt.sign({
        id: this._id,
        tokenVersion: this.tokenVersion || CONSTANTS.USER.TOKEN_VERSION_DEFAULT
    }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE_TIME
    });
};

// Compare user password with hashed password in database
userSchema.methods.comparePassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
}

// Generating password reset token
userSchema.methods.getResetPasswordToken = function() {
    // Generating token
    const resetToken = crypto.randomBytes(CONSTANTS.USER.RESET_TOKEN_BYTES)
        .toString(CONSTANTS.AUTH.HASH_ENCODING);

    // Hashing and adding resetPasswordToken to userSchema
    this.resetPasswordToken = crypto.createHash(CONSTANTS.AUTH.HASH_ALGORITHM)
        .update(resetToken)
        .digest(CONSTANTS.AUTH.HASH_ENCODING);

    // Setting token expire time to 30 minutes
    this.resetPasswordExpire = Date.now() + CONSTANTS.USER.RESET_TOKEN_EXPIRATION_MS;

    return resetToken;
};

// show all jobs applied by user using virtual populate
userSchema.virtual(CONSTANTS.USER.APPLIED_JOBS_VIRTUAL, {
    ref: CONSTANTS.JOB.MODEL_NAME,
    localField: CONSTANTS.USER.ID_FIELD,
    foreignField: CONSTANTS.JOB.APPLICANT_ID_FIELD,
    justOne: false
});

module.exports = mongoose.model(CONSTANTS.USER.MODEL_NAME, userSchema);