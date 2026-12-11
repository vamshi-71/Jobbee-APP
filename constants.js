const HTTP_STATUS = {
    OK: 200,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    INTERNAL_SERVER_ERROR: 500
};

const USER_ROLES = {
    USER: 'user',
    EMPLOYER: 'employeer',
    ADMIN: 'admin'
};

const JOB_INDUSTRIES = [
    'Business',
    'Information Technology',
    'Banking',
    'Education/Training',
    'Telecommunication',
    'Others'
];

const JOB_TYPES = ['Permanent', 'Temporary', 'Internship'];
const EDUCATION_LEVELS = ['Bachelors', 'Masters', 'PhD'];
const EXPERIENCE_LEVELS = [
    'No experience',
    '1 Year - 2 Years',
    '2 Year - 5 Years',
    '5+ years'
];

const API = {
    PREFIX: '/api/v1',
    CATCH_ALL_ROUTE: '/{*splat}'
};

const USER = {
    ROLES: USER_ROLES,
    ASSIGNABLE_ROLES: [USER_ROLES.USER, USER_ROLES.EMPLOYER],
    DEFAULT_ROLE: USER_ROLES.USER,
    PASSWORD_MIN_LENGTH: 8,
    PASSWORD_HASH_ROUNDS: 10,
    RESET_TOKEN_BYTES: 20,
    RESET_TOKEN_EXPIRATION_MS: 30 * 60 * 1000,
    TOKEN_VERSION_DEFAULT: 0,
    PASSWORD_SELECT: '+password',
    APPLIED_JOBS_VIRTUAL: 'jobsApplied',
    PASSWORD_FIELD: 'password',
    RESET_PASSWORD_TOKEN_FIELD: 'resetPasswordToken',
    RESET_PASSWORD_EXPIRE_FIELD: 'resetPasswordExpire',
    MODEL_NAME: 'User',
    SAVE_HOOK: 'save',
    ID_FIELD: '_id'
};

const JOB = {
    INDUSTRIES: JOB_INDUSTRIES,
    TYPES: JOB_TYPES,
    EDUCATION_LEVELS,
    EXPERIENCE_LEVELS,
    TITLE_MAX_LENGTH: 150,
    DESCRIPTION_MAX_LENGTH: 1000,
    DEFAULT_POSITION_COUNT: 1,
    DEFAULT_LAST_DATE_DAYS: 7,
    GEO_POINT_TYPE: 'Point',
    GEO_INDEX_TYPE: '2dsphere',
    MODEL_NAME: 'Job',
    DEFAULT_LOCATION: {
        COORDINATES: [-73.9856644, 40.7484405],
        RADIUS_COORDINATES: [-73.9857085, 40.7484405],
        FORMATTED_ADDRESS: '10 Downing St, New York, NY 10014, USA',
        CITY: 'New York',
        STATE: 'NY',
        ZIP_CODE: '10014',
        COUNTRY: 'USA'
    },
    MILES_PER_EARTH_RADIUS: 3963,
    AGGREGATE_COUNT_PER_DOCUMENT: 1,
    APPLIED_JOBS_SELECT: 'title company location skills jobType experience salary lastDate',
    APPLICANT_APPLIED_SELECT: '+applicantApplied',
    APPLICANT_APPLIED_FIELD: 'applicantApplied',
    APPLICANT_ID_FIELD: 'applicantApplied.id',
    USER_ID_FIELD: 'user',
    SLUG_FIELD: 'slug',
    AGGREGATE_FIELDS: {
        EXPERIENCE: '$experience',
        POSITIONS: '$positions',
        SALARY: '$salary'
    },
    UPLOAD_FILE_EXTENSION_PATTERN: /\.docx|\.pdf/,
    FILE_NAME_SPACE: ' ',
    FILE_NAME_SEPARATOR: '_',
    RECRUITER_NAME: 'name'
};

const API_FILTERS = {
    CONTROL_QUERY_FIELDS: ['sort', 'fields', 'q', 'page', 'limit'],
    FIELD_SEPARATOR: ',',
    FIELD_SEPARATOR_REPLACEMENT: ' ',
    OPERATOR_PREFIX: '$',
    OPERATORS: ['gt', 'gte', 'lt', 'lte', 'in'],
    DEFAULT_SORT: '-postingDate',
    EXCLUDED_VERSION_FIELD: '-__v',
    SEARCH_SEPARATOR: '-',
    SEARCH_WORD_SEPARATOR: ' ',
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    INTEGER_RADIX: 10,
    SEARCH_PHRASE_TEMPLATE: '"{topic}"'
};

const AUTH = {
    COOKIE_NAME: 'token',
    LOGGED_OUT_COOKIE_VALUE: 'none',
    AUTHORIZATION_HEADER: 'authorization',
    HOST_HEADER: 'host',
    BEARER_PREFIX: 'Bearer',
    HEADER_VALUE_SEPARATOR: ' ',
    HASH_ALGORITHM: 'sha256',
    HASH_ENCODING: 'hex',
    COOKIE_EXPIRY_MILLISECONDS_PER_DAY: 24 * 60 * 60 * 1000
};

const GEO = {
    HTTP_ADAPTER: 'https'
};

const MONGO_OPERATORS = {
    MATCH: '$match',
    TEXT: '$text',
    SEARCH: '$search',
    GROUP: '$group',
    TO_UPPER: '$toUpper',
    SUM: '$sum',
    AVG: '$avg',
    MIN: '$min',
    MAX: '$max',
    GREATER_THAN: '$gt',
    GEO_WITHIN: '$geoWithin',
    CENTER_SPHERE: '$centerSphere',
    PUSH: '$push'
};

const RUNTIME = {
    DEVELOPMENT: 'DEVELOPMENT',
    PRODUCTION: 'PRODUCTION',
    PROCESS_UNCAUGHT_EXCEPTION: 'uncaughtException',
    PROCESS_UNHANDLED_REJECTION: 'unhandledRejection',
    FAILURE_EXIT_CODE: 1,
    MONGOOSE_DUPLICATE_KEY_CODE: 11000,
    MONGOOSE_CAST_ERROR: 'CastError',
    MONGOOSE_VALIDATION_ERROR: 'ValidationError',
    JWT_INVALID_ERROR: 'JsonWebTokenError',
    JWT_EXPIRED_ERROR: 'TokenExpiredError',
    UNKNOWN_ERROR_MESSAGE: 'Internal Server Error'
};

const MESSAGES = {
    AUTH: {
        LOGIN_CREDENTIALS_REQUIRED: 'Please provide email and password',
        INVALID_EMAIL: 'Invalid Email',
        INVALID_PASSWORD: 'Invalid Password',
        USER_NOT_FOUND: 'User not found with this {email}',
        INVALID_OR_EXPIRED_RESET_TOKEN: 'Invalid or expired token',
        PASSWORD_RESET_EMAIL_SUBJECT: 'Jobbee Password Recovery',
        PASSWORD_RESET_EMAIL_BODY: 'Your password reset token is as follows:\n\n{resetUrl}/{resetToken}\n\nIf you have not requested this email, please ignore it.',
        LOGIN_REQUIRED: 'Please login to access this resource',
        ROLE_NOT_ALLOWED: 'Role {role} is not allowed to access this resource',
        USER_LOGGED_OUT: 'User logged out successfully',
        EMAIL_SENT: 'Email sent to {email} successfully'
    },
    USER: {
        NAME_REQUIRED: 'Please enter your name.',
        EMAIL_REQUIRED: 'Please enter your email.',
        INVALID_EMAIL: 'Please enter a valid email address.',
        INVALID_ROLE: 'Please enter a valid role.',
        PASSWORD_REQUIRED: 'Please enter your password.',
        PASSWORD_TOO_SHORT: 'Password must be at least 8 characters long',
        CURRENT_PASSWORD_INCORRECT: 'Current password is incorrect',
        PASSWORD_REUSE: 'New password cannot be the same as the current password',
        DELETED: 'User deleted successfully'
    },
    JOB: {
        TITLE_REQUIRED: 'Enter Job Title.',
        TITLE_TOO_LONG: 'Jobtitle can not exceed 150 characters.',
        DESCRIPTION_REQUIRED: 'Enter Job description',
        DESCRIPTION_TOO_LONG: 'Job description can not exceed 1000 characters.',
        INVALID_EMAIL: 'Please enter a valid email address.',
        ADDRESS_REQUIRED: 'Please add an address',
        COMPANY_REQUIRED: 'Please add company name',
        INVALID_INDUSTRY: 'Please select correct options for industry',
        INDUSTRY_REQUIRED: 'Please select at least one industry',
        TYPE_REQUIRED: 'Please enter job type',
        EDUCATION_REQUIRED: 'Please enter minimum education',
        INVALID_EDUCATION: 'Please select correct options for Education.',
        EXPERIENCE_REQUIRED: 'Please enter required experience for this job',
        INVALID_EXPERIENCE: 'Please select correct options for experience',
        SALARY_REQUIRED: 'Please enter expected salary for job',
        NOT_FOUND: 'Job not found',
        NOT_FOUND_PERIOD: 'Job not found.',
        NO_STATUS_FOUND: 'No status found for {topic}',
        APPLICATION_DATE_PASSED: 'You can not apply to this job. Date is over.',
        ALREADY_APPLIED: 'You have already applied for this job.',
        RESUME_REQUIRED: 'Please upload file.',
        RESUME_INVALID_TYPE: 'Please upload document file.',
        RESUME_TOO_LARGE: 'Please upload file less than 2MB.',
        RESUME_UPLOAD_FAILED: 'Resume upload failed.',
        CREATED: 'Job created',
        NOT_ALLOWED: 'You are not allowed to delete.',
        UPDATED: 'Job data is updated',
        DELETED: 'Job is deleted',
        APPLIED: 'Applied to Job successfully.',
        APPLIED_CONTROLLER: 'Applied to job successfully',
        WITHIN_RADIUS: 'Jobs within {distance} miles of {zipcode}'
    },
    EMAIL: {
        MISSING_TOKEN: 'Missing email configuration: MAIL_TOKEN',
        INCOMPLETE_CONTENT: 'Email recipient, subject, and message are required',
        MISSING_SENDER: 'Missing email configuration: MAILTRAP_FROM_EMAIL or MAILTRAP_FROM_NAME'
    },
    ERROR: {
        INVALID_RESOURCE_ID: 'Resource not found. Invalid: {path}',
        DUPLICATE_RESOURCE: 'Duplicate {fields} entered',
        JWT_INVALID: 'JSON Web token is invalid. Try Again!',
        JWT_EXPIRED: 'JSON Web token is expired. Try Again!',
        ROUTE_NOT_FOUND: '{url} route not found'
    },
    SERVER: {
        DATABASE_CONNECTED: 'MongoDB database connected with host',
        UNCAUGHT_ERROR_LOG: 'Error: {error}',
        REJECTION_ERROR_LOG: 'Error: {error}',
        UNCAUGHT_SHUTDOWN: 'Shutting down the server due to uncaught exception',
        REJECTION_SHUTDOWN: 'Shutting down the server due to unhandled promise rejection',
        STARTED: 'Server started on {port} in {environment} mode.',
        RATE_LIMIT_EXCEEDED: 'Too many requests from this IP, please try again after 10 minutes.'
    }
};

const RATE_LIMIT = {
    WINDOW_MS: 10*60*1000, //10mins
    MAX_REQUESTS: 50, 
}

const formatMessage = (template, values) => Object.entries(values || {}).reduce(
    (message, [key, value]) => message.replace(`{${key}}`, String(value)),
    template
);

module.exports = {
    API,
    API_FILTERS,
    AUTH,
    GEO,
    HTTP_STATUS,
    JOB,
    MESSAGES,
    MONGO_OPERATORS,
    RUNTIME,
    USER,
    USER_ROLES,
    RATE_LIMIT,
    formatMessage
};