'use strict';
const bcrypt = require('bcryptjs');
const { createDatabase } = require('./db');
const db = createDatabase();
const existing = db.prepare('SELECT (SELECT COUNT(*) FROM users) + (SELECT COUNT(*) FROM vehicles) AS count').get().count;
if (existing > 0) {
  db.close();
  console.error('Seed stopped: this database already contains records. Choose an empty DB_PATH for demo data; existing data was not changed.');
  process.exitCode = 1;
} else {
const hash = bcrypt.hashSync('pass1234', 10);
const addUser = db.prepare('INSERT INTO users(username,passwordHash,role) VALUES(?,?,?)');
const users = {};
for (const [username, role] of [['officer1','officer'],['mech1','mechanic'],...Array.from({length:4},(_,i)=>[`driver${i+1}`,'driver'])]) {
  users[username] = Number(addUser.run(username,hash,role).lastInsertRowid);
}
const addVehicle = db.prepare('INSERT INTO vehicles(regNo,type,make,odometer,status,lastServiceOdo,lastServiceDate) VALUES(?,?,?,?,?,?,?)');
const fleet = [
  ['KA01AB1001','Truck','Tata',28100,'available',24000,'2026-06-01'],['KA01AB1002','Van','Mahindra',12400,'available',9000,'2026-10-01'],
  ['KA01AB1003','Truck','Ashok Leyland',45200,'available',42000,'2026-08-01'],['KA01AB1004','Car','Maruti',8700,'available',6000,'2026-09-10'],
  ['KA01AB1005','Van','Force',19200,'available',17000,'2026-09-01'],['KA01AB1006','Truck','BharatBenz',36750,'available',33000,'2026-07-15'],
  ['KA01AB1007','Car','Hyundai',14200,'available',10000,'2026-08-20'],['KA01AB1008','Van','Tata',25100,'available',20000,'2026-05-01'],
  ['KA01AB1009','Truck','Eicher',30800,'available',29000,'2026-10-10'],['KA01AB1010','Car','Honda',11300,'available',8000,'2026-09-15']
];
const vehicleIds = fleet.map(v => Number(addVehicle.run(...v).lastInsertRowid));
const addTrip = db.prepare('INSERT INTO trips(userId,vehicleId,fromPlace,toPlace,startOdo,endOdo,date,closedAt) VALUES(?,?,?,?,?,?,?,CURRENT_TIMESTAMP)');
addTrip.run(users.driver1,vehicleIds[0],'Bengaluru','Mysuru',27700,28100,'2026-11-18');
addTrip.run(users.driver2,vehicleIds[3],'Bengaluru','Tumakuru',8300,8700,'2026-11-20');
const addFuel = db.prepare('INSERT INTO fuel(vehicleId,litres,cost,odometer,date) VALUES(?,?,?,?,?)');
addFuel.run(vehicleIds[0],55,5500,27500,'2026-11-10'); addFuel.run(vehicleIds[0],48,4800,28000,'2026-11-18');
const addJob = db.prepare('INSERT INTO service_jobs(vehicleId,kind,notes,status,cost,createdAt,completedAt) VALUES(?,?,? ,?,?,?,?)');
addJob.run(vehicleIds[8],'Oil change','Routine service','complete',3500,'2026-10-01','2026-10-01');
addJob.run(vehicleIds[5],'Brake inspection','Inspect brake pads','open',null,'2026-11-22',null);
db.prepare("UPDATE vehicles SET status='in_service' WHERE id=?").run(vehicleIds[5]);
console.log(`Seeded ${Object.keys(users).length} users and ${vehicleIds.length} vehicles.`);
db.close();
}
