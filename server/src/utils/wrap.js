// Express 4 does not catch errors thrown in async handlers. Wrap every async handler with this.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
