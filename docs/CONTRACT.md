# Convoy – Vehicle & Fleet Maintenance Tracker
Non-ML full-stack app. Backend: Node (>=22) + Express + `node:sqlite`. Frontend: React + Vite. API port 4200, web port 5280. Same style as a sibling project "Sentinel" (JWT, bcryptjs, supertest tests).

## Roles
`officer` (full control), `mechanic` (service jobs), `driver` (own trips).
## API (JSON, prefix /api, Bearer JWT)
- POST /auth/login {username,password} -> {token,user}; GET /me
- GET/POST /vehicles (officer) {regNo,type,make,odometer,status} ; PATCH /vehicles/:id
- GET/POST /trips : driver logs {vehicleId,from,to,startOdo,endOdo,date}; a vehicle cannot have two open trips or be on trip while status='in_service' (409); odometer must not go backwards (400)
- GET/POST /service-jobs (mechanic/officer) {vehicleId,kind,notes}; POST /service-jobs/:id/complete {cost,notes} sets vehicle back to 'available'
- GET /alerts : vehicles due for service (odometer since last service >= 5000 km or >180 days) and open jobs
- GET /fuel, POST /fuel {vehicleId,litres,cost,odometer}; GET /vehicles/:id/summary (km, fuel efficiency km/l, total cost)
- GET /audit (officer) append-only log of every mutation
- GET /dashboard -> {available,onTrip,inService,dueForService,openJobs}
Seed (npm run seed): officer `officer1`, mechanic `mech1`, drivers `driver1..driver4`, all password `pass1234`; ~10 vehicles, some trips/fuel/jobs. Fictional data.
## Layout
`server/` (tests via node:test), `web/`, root README.md, docs/.
## Rules
Small commits on your branch only; stay in your directory.
