'use strict';
const { createApp } = require('./app');
const { createDatabase } = require('./db');
const path = require('node:path');
const port = Number(process.env.PORT || 4200);
const app = createApp({ db: createDatabase() });
if (process.env.NODE_ENV === 'production') {
  const webRoot = path.resolve(__dirname, '../web/dist');
  app.use(require('express').static(webRoot, { index: false, maxAge: '1y', immutable: true, setHeaders(res, file) {
    if (file.endsWith(`${path.sep}index.html`)) res.setHeader('Cache-Control', 'no-cache');
  } }));
  app.get('*', (req, res, next) => req.path.startsWith('/api') ? next() : res.sendFile(path.join(webRoot, 'index.html')));
}
const server = app.listen(port, () => console.log(`Convoy API listening on ${port}`));
function shutdown() { server.close(() => { app.locals.db.close(); process.exit(0); }); }
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
