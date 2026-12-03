const nodeGeoCoder = require('node-geocoder');
const CONSTANTS = require('../constants');

const options = {
    provider: process.env.GEOCODER_PROVIDER,
    httpAdapter: CONSTANTS.GEO.HTTP_ADAPTER,
    apiKey: process.env.GEOCODER_API_KEY,
    formatter: null
}

const geoCoder = nodeGeoCoder(options);

module.exports = geoCoder;