const CONSTANTS = require('../constants');

class APIFilters {
    constructor(query, queryStr) {
        this.query = query;
        this.queryStr = queryStr;
    }

    filter() {
        // Copying the query string to a new object to avoid mutating the original query string
        const queryObj = {...this.queryStr};

        // Removing fields from query
        CONSTANTS.API_FILTERS.CONTROL_QUERY_FIELDS.forEach(field => delete queryObj[field]);

        // Advance filter using : lt, lte, gt, gte
        let queryStr = JSON.stringify(queryObj);
        const operatorPattern = new RegExp(
            `\\b(${CONSTANTS.API_FILTERS.OPERATORS.join('|')})\\b`,
            'g'
        );
        queryStr = queryStr.replace(
            operatorPattern,
            match => `${CONSTANTS.API_FILTERS.OPERATOR_PREFIX}${match}`
        );

        this.query = this.query.find(JSON.parse(queryStr));
        return this;
    }

    sort() {
        if (this.queryStr.sort) {
            // Sorting by multiple fields
            this.query = this.query.sort(this.queryStr.sort
                .split(CONSTANTS.API_FILTERS.FIELD_SEPARATOR)
                .join(CONSTANTS.API_FILTERS.FIELD_SEPARATOR_REPLACEMENT));
        } else {
            // Sorting by default field by postingDate in descending order
            this.query = this.query.sort(CONSTANTS.API_FILTERS.DEFAULT_SORT);
        }
        return this;
    }

    limitFields() {
        if (this.queryStr.fields) {
            // Selecting only the fields that are requested in the query
            this.query = this.query.select(this.queryStr.fields
                .split(CONSTANTS.API_FILTERS.FIELD_SEPARATOR)
                .join(CONSTANTS.API_FILTERS.FIELD_SEPARATOR_REPLACEMENT));
        } else {
            // Excluding __v field from the response
            this.query = this.query.select(CONSTANTS.API_FILTERS.EXCLUDED_VERSION_FIELD);
        }
        return this;
    }

    searchByTopic() {
        if (this.queryStr.q) {
            // Searching for jobs by topic using text search
            const topic = this.queryStr.q
                .split(CONSTANTS.API_FILTERS.SEARCH_SEPARATOR)
                .join(CONSTANTS.API_FILTERS.SEARCH_WORD_SEPARATOR);
            // Using text search to find jobs that match the topic
            this.query = this.query.find({
                [CONSTANTS.MONGO_OPERATORS.TEXT]: {
                    [CONSTANTS.MONGO_OPERATORS.SEARCH]: CONSTANTS.formatMessage(
                        CONSTANTS.API_FILTERS.SEARCH_PHRASE_TEMPLATE,
                        { topic }
                    )
                }
            });
        }
        return this;
    }

    paginate() {
        const page = parseInt(this.queryStr.page, CONSTANTS.API_FILTERS.INTEGER_RADIX)
            || CONSTANTS.API_FILTERS.DEFAULT_PAGE;
        const limit = parseInt(this.queryStr.limit, CONSTANTS.API_FILTERS.INTEGER_RADIX)
            || CONSTANTS.API_FILTERS.DEFAULT_LIMIT;
        const skipResult = (page - 1) * limit;

        this.query = this.query.skip(skipResult).limit(limit);
        return this;
    }
}

module.exports = APIFilters;