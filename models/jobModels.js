// const { response } = require('express');
const mongoose = require('mongoose');
const validator = require('validator');
const slugify = require('slugify');
const geoCoder = require('../utils.js/geoCoder.js');
const CONSTANTS = require('../constants');

const jobSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, CONSTANTS.MESSAGES.JOB.TITLE_REQUIRED],
        trim: true,
        maxlength: [CONSTANTS.JOB.TITLE_MAX_LENGTH, CONSTANTS.MESSAGES.JOB.TITLE_TOO_LONG]
    },
    slug: String,
    description: {
        type: String,
        required: [true, CONSTANTS.MESSAGES.JOB.DESCRIPTION_REQUIRED],
        maxlength: [
            CONSTANTS.JOB.DESCRIPTION_MAX_LENGTH,
            CONSTANTS.MESSAGES.JOB.DESCRIPTION_TOO_LONG
        ]
    },
    email: {
        type: String,
        validate: [validator.isEmail, CONSTANTS.MESSAGES.JOB.INVALID_EMAIL]
    },
    address: {
        type: String,
        required: [true, CONSTANTS.MESSAGES.JOB.ADDRESS_REQUIRED]
    },
    location: {
        type: {
            type: String,
            enum: [CONSTANTS.JOB.GEO_POINT_TYPE]
        },
        coordinates: {
            type: [Number],
            index: CONSTANTS.JOB.GEO_INDEX_TYPE
        },
        formattedAddress: String,
        city: String,
        state: String,
        zipcode: String,
        country: String
    },
    company: {
        type: String,
        required: [true, CONSTANTS.MESSAGES.JOB.COMPANY_REQUIRED]
    },
    industry: {
        type: [{
            type: String,
            enum: {
                values: CONSTANTS.JOB.INDUSTRIES,
                message: CONSTANTS.MESSAGES.JOB.INVALID_INDUSTRY
            }
        }],
        required: [true, CONSTANTS.MESSAGES.JOB.INDUSTRY_REQUIRED],
        default: undefined,
        validate: {
            validator: (industries) => industries.length > 0,
            message: CONSTANTS.MESSAGES.JOB.INDUSTRY_REQUIRED
        }
    },
    jobType: {
        type: String,
        required: [true, CONSTANTS.MESSAGES.JOB.TYPE_REQUIRED],
        enum: {
            values: CONSTANTS.JOB.TYPES
        }
    },
    minEducation: {
        type: String,
        required: [true, CONSTANTS.MESSAGES.JOB.EDUCATION_REQUIRED],
        enum: {
            values: CONSTANTS.JOB.EDUCATION_LEVELS,
            message: CONSTANTS.MESSAGES.JOB.INVALID_EDUCATION
        }
    },
    position: {
        type: Number,
        default: CONSTANTS.JOB.DEFAULT_POSITION_COUNT
    },
    experience: {
        type: String,
        required: [true, CONSTANTS.MESSAGES.JOB.EXPERIENCE_REQUIRED],
        enum: {
            values: CONSTANTS.JOB.EXPERIENCE_LEVELS,
            message: CONSTANTS.MESSAGES.JOB.INVALID_EXPERIENCE
        }
    },
    salary: {
        type: Number,
        required: [true, CONSTANTS.MESSAGES.JOB.SALARY_REQUIRED],
    },
    postingDate: {
        type: Date,
        default: Date.now()
    },
    lastDate: {
        type: Date,
        default: new Date().setDate(
            new Date().getDate() + CONSTANTS.JOB.DEFAULT_LAST_DATE_DAYS
        )
    },
    applicantApplied: {
        type: [Object],
        select: false
    },
    user: {
        type: mongoose.Schema.ObjectId,
        ref: CONSTANTS.USER.MODEL_NAME,
        required: true
    }
});

//creating job slug before saving
jobSchema.pre(CONSTANTS.USER.SAVE_HOOK, function (next) {
    //Creating slug before saving to DB
    this.slug = slugify(this.title, { lower: true });
    next;
})

//setting up location 
jobSchema.pre(CONSTANTS.USER.SAVE_HOOK, async function (next) {
    // const location = await geoCoder.geocode(this.address);
    let location;
    this.location = {
        type: CONSTANTS.JOB.GEO_POINT_TYPE,
        // coordinates: [location[0].longitude, location[0].latitude],
        coordinates: [
            ...CONSTANTS.JOB.DEFAULT_LOCATION.COORDINATES
        ],
        // formattedAddress: location[0].formattedAddress,
        formattedAddress: CONSTANTS.JOB.DEFAULT_LOCATION.FORMATTED_ADDRESS,
        // city: location[0].city,
        city: CONSTANTS.JOB.DEFAULT_LOCATION.CITY,
        // state: location[0].location,
        state: CONSTANTS.JOB.DEFAULT_LOCATION.STATE,
        // zipcode: location[0].zipcode,
        zipcode: CONSTANTS.JOB.DEFAULT_LOCATION.ZIP_CODE,
        // country: location[0].countryCodes
        country: CONSTANTS.JOB.DEFAULT_LOCATION.COUNTRY
    }
})

//Exporting jobSchema
module.exports = mongoose.model(CONSTANTS.JOB.MODEL_NAME, jobSchema);