const express = require('express');
const app = express();
const dotenv = require('dotenv');
const connectDatabase = require('./config/db');
const ErrorHandler = require('./utils.js/error.js');
const cookieParser = require('cookie-parser');
const fileUpload = require('express-fileupload');
const CONSTANTS = require('./constants');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const cors = require('cors');
const bodyParser = require('body-parser');

// setting config env file variables
dotenv.config({ path: './config/config.env' });

// Handling uncaught exceptions errors
process.on(CONSTANTS.RUNTIME.PROCESS_UNCAUGHT_EXCEPTION, (err) => {
    console.log(CONSTANTS.formatMessage(CONSTANTS.MESSAGES.SERVER.UNCAUGHT_ERROR_LOG, {
        error: err.stack
    }));
    console.log(CONSTANTS.MESSAGES.SERVER.UNCAUGHT_SHUTDOWN);
    process.exit(CONSTANTS.RUNTIME.FAILURE_EXIT_CODE);
});

// body parser
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static('public'));

// Using helmet for security
app.use(helmet());

connectDatabase();

//setting up body parser
app.use(express.json());

// Using cookie parser
app.use(cookieParser());

// Using file upload
app.use(fileUpload());

// Using mongoSanitize to prevent NOSQL injection
app.use(mongoSanitize());

// preventing param pollution
app.use(hpp());

// Rate Limiting
const limiter = rateLimit({
    windowMs: CONSTANTS.RATE_LIMIT.WINDOW_MS,
    max: CONSTANTS.RATE_LIMIT.MAX_REQUESTS,
    message: CONSTANTS.MESSAGES.SERVER.RATE_LIMIT_EXCEEDED
});
app.use(limiter);

// Set up CORS - Accessible by other domains
app.use(cors());

//Importing routes
const jobs = require('./routes/jobsRoute');
const auth = require('./routes/authentication');
const user = require('./routes/userRoute');

//Using routes
app.use(CONSTANTS.API.PREFIX, auth);

app.use(CONSTANTS.API.PREFIX, jobs);

app.use(CONSTANTS.API.PREFIX, user);

app.all(CONSTANTS.API.CATCH_ALL_ROUTE, (req, res, next) => {
    next(new ErrorHandler(CONSTANTS.formatMessage(CONSTANTS.MESSAGES.ERROR.ROUTE_NOT_FOUND, {
        url: req.originalUrl
    }), CONSTANTS.HTTP_STATUS.NOT_FOUND));
})

const PORT = process.env.PORT;

const server = app.listen(PORT, () => {
    console.log(CONSTANTS.formatMessage(CONSTANTS.MESSAGES.SERVER.STARTED, {
        port: PORT,
        environment: process.env.NODE_ENV
    }));
});

// Handling unhandled promise rejections
process.on(CONSTANTS.RUNTIME.PROCESS_UNHANDLED_REJECTION, (err) => {
    console.log(CONSTANTS.formatMessage(CONSTANTS.MESSAGES.SERVER.REJECTION_ERROR_LOG, {
        error: err.message
    }));
    console.log(CONSTANTS.MESSAGES.SERVER.REJECTION_SHUTDOWN);
    server.close(() => {
        process.exit(CONSTANTS.RUNTIME.FAILURE_EXIT_CODE);
    });
});