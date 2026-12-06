const { homeMarkdown, notFoundMarkdown } = require('../lib/agent-content.cjs');

module.exports = function markdownHandler(req, res) {
  const requestedPath = Array.isArray(req.query?.path) ? req.query.path[0] : req.query?.path;
  const isHome = requestedPath === '/' || requestedPath === undefined;
  const body = isHome ? homeMarkdown : notFoundMarkdown();

  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Vary', 'Accept');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.statusCode = isHome ? 200 : 404;
  res.end(req.method === 'HEAD' ? undefined : body);
};
