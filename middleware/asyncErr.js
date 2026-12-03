module.exports = (func) => (req, res, next) => {
    return Promise.resolve()
        .then(() => func(req, res, next))
        .catch(next);
};