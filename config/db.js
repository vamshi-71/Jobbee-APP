const mongoose = require('mongoose');
const CONSTANTS = require('../constants');

const connectDatabase = () => {
    mongoose.connect(process.env.DB_LOCAL_URI, {
    }).then(con => {
        console.log(CONSTANTS.MESSAGES.SERVER.DATABASE_CONNECTED);
    });
}

module.exports = connectDatabase;