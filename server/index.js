'use strict';
const { createApp } = require('./app');
const { createDatabase } = require('./db');
const port = Number(process.env.PORT || 4200);
const app = createApp({ db: createDatabase(process.env.DB_PATH || './convoy.sqlite') });
app.listen(port, () => console.log(`Convoy API listening on ${port}`));
