# Convoy API

Node 22+ Express API backed by `node:sqlite`. From the repository root, install dependencies with `npm --prefix server install`, configure `JWT_SECRET`, then run `npm --prefix server run dev`. `DB_PATH` can point to a persistent SQLite file; by default the API reuses an existing `convoy.sqlite` in the working directory, then `server/convoy.sqlite`, and otherwise creates `server/convoy.sqlite`. Existing databases are opened in place and schema setup does not delete records.

Run the backend tests with `npm --prefix server test`. They use an in-memory SQLite database. The API exposes `GET /api/health` for database health checks; protected application endpoints require a bearer JWT.

The fictional demo seed accounts are for local evaluation only. `npm --prefix server run seed` creates demo data only when the database has no users or vehicles and refuses to change a populated database. For a real account, set `USERNAME`, `USER_PASSWORD` (12+ characters), and `USER_ROLE` (`officer`, `mechanic`, or `driver`) and run `npm --prefix server run create-user`. Neither command performs database migrations that clear existing records.
