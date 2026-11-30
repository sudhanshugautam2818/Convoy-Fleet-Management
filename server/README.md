# Convoy API

Node 22+ Express API backed by `node:sqlite`. The server listens on port 4200 by default; configure `PORT`, `DB_PATH`, and `JWT_SECRET` through the environment. Run commands from this directory.

```sh
npm install
npm run seed
npm run dev
npm test
```

`npm start` runs the production entry point. `createApp({ db, jwtSecret })` is exported from `app.js` for in-process use and accepts an already-open `DatabaseSync` instance. `createDatabase(path)` creates schema at the supplied path; use `:memory:` for isolated tests. All routes are under `/api` and return JSON. Login with the seed accounts (`officer1`, `mech1`, `driver1` through `driver4`), password `pass1234`.

Roles: officers manage vehicles and audit; mechanics and officers manage service jobs; drivers create trips and drivers/officers may record fuel. Errors use `{ "error": "..." }`; duplicate vehicle registrations and unavailable vehicles return 409, invalid odometer/cost/input returns 400. Mutations append rows to the audit table, which has no update or delete endpoint.
