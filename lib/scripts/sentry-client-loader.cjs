module.exports = function sentryClientLoader(source) {
  return source.replace(/\b__SENTRY_TRACING__\b/g, 'false');
};
