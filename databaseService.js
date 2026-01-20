const cfg = require('./config');
const pgp = require('pg-promise')();
const crypto = require('crypto');

const key = crypto
    .createHash("sha512")
    .update('HAS8SS9iLGcHNOtnitOmcr8VuWbPWeGt')
    .digest("hex")
    .substring(0, 32);

function insertDataToDatabase(stopGroups) {

    const db = pgp({
        user: decrypt(cfg.pgUser),
        password: decrypt(cfg.pgPassword),
        host: cfg.pgHost,
        port: cfg.pgPort,
        database: cfg.pgDatabase
    });
    deleteOldData(db).then(() => {
        stopGroups.forEach(sg => {
            if (sg.stops.every(s => !s.zone.includes("10") && (s.zone.includes('P') || s.zone.includes('0') || s.zone.includes('B')))) {
                insertUpdateStop(sg, db);
            }
        });
    });
}

function insertUpdateStop(stop, db) {
    return new Promise(function(resolve, reject) { 
        try{
            let queryString = [];
            queryString.push('INSERT INTO public.\"Stops\" (\"Name\", \"Latitude\", \"Longitude\", \"Node\") ');
            queryString.push('VALUES ($1, $2, $3, $4) ');
            queryString.push('ON CONFLICT (\"Node\") ');
            queryString.push('DO UPDATE SET \"Name\" = $1, \"Latitude\" = $2, \"Longitude\" = $3 ');
            queryString.push('RETURNING \"Id\"');
            db.one(queryString.join(""), [stop.name, stop.avgLat, stop.avgLon, stop.node])
                .then(st => {
                    console.log('inserted/updated stop ' + st.Id);
                    stop.stops.forEach(s => {
                        insertUpdatePlatform(s, st.Id, db).then(pf => {
                            console.log('inserted/updated platform ' + s.id);
                        });
                    });
                    resolve(stop.Id);
                }).catch((err) => {
                    console.error(err.message);
                    reject(err.message);
                });
        } catch (ex) {
            console.error(ex.message);
            reject(ex.message);
        }
    });
}

function insertUpdatePlatform(platform, stopId, db) {
    return new Promise(function(resolve, reject) {
         try {
            let queryString = [];
            queryString.push('INSERT INTO public.\"Platforms\" (\"Id\", \"PlatformCode\", \"Name\", \"GtfsIds\", \"Zone\", \"StopId\", \"TransportType\", \"Latitude\", \"Longitude\") ');
            queryString.push('VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)');
            queryString.push('ON CONFLICT (\"Id\") ');
            queryString.push('DO UPDATE SET \"PlatformCode\" = $2, \"Name\" = $3, \"GtfsIds\" = $4, \"Zone\" = $5, \"StopId\" = $6, \"TransportType\" = $7, \"Latitude\" = $8, \"Longitude\" = $9 ');
            queryString.push('RETURNING \"Id\"');
            db.one(queryString.join(""), [platform.id, platform.platform, platform.name, platform.gtfsIds.join(','), platform.zone, stopId, platform.mainTrafficType, platform.lat, platform.lon])
                .then(p => {
                    platform.lines.forEach(l => {
                        insertUpdateLine(l, p.Id, db);
                    });
                    resolve(p.Id);
                }).catch((err) => {
                    console.error(err.message);
                });
        } catch (ex) {
            console.error(ex.message);
            reject(ex.message);
        }   
    });
}

function insertUpdateLine(line, platformId, db) {
    return new Promise(function(resolve, reject) {
        try {
            let queryString = [];
            queryString.push('INSERT INTO public.\"PlatformLines\" (\"PlatformId\", \"Direction\", \"LineNumber\", \"LineName\", \"Type\", \"IsNight\") ');
            queryString.push('VALUES ($1, $2, $3, $4, $5, $6)');
            queryString.push('ON CONFLICT (\"PlatformId\", \"LineNumber\", \"Direction\", \"Type\") ');
            queryString.push('DO UPDATE SET \"PlatformId\" = $1, \"Direction\" = $2, \"LineNumber\" = $3, \"LineName\" = $4, \"Type\" = $5, \"IsNight\" = $6 ');
            queryString.push('RETURNING \"Id\"');
            db.one(queryString.join(""), [platformId, line.direction, line.id, line.name, line.type, line.isNight ? true : false])
                .then(data => {
                    console.log('inserted/updated line ' + data.Id);
                    resolve(data.Id);
                }).catch((err) => {
                    console.error(err.message);
                });
        } catch (ex) {
            console.error(ex.message);
            reject(ex.message);
        }
    });
}

function deleteOldData(db) {
    return new Promise(function(resolve, reject) {
        try {
            let queryString = [];
            queryString.push('DELETE FROM public."PlatformLines";\r\n');
            queryString.push('DELETE FROM public."Platforms";\r\n');
            queryString.push('DELETE FROM public."Stops";\r\n');
            queryString.push('ALTER SEQUENCE public."PlatformLines_Id_seq" RESTART;\r\n');    
            queryString.push('ALTER SEQUENCE public."Stops_Id_seq" RESTART;\r\n');
            queryString.push('TRUNCATE public."PlatformLines" RESTART IDENTITY;\r\n');
            queryString.push('TRUNCATE public."Platforms" RESTART IDENTITY;\r\n');
            queryString.push('TRUNCATE public."Stops" RESTART IDENTITY CASCADE;');
            db.none(queryString.join("")).then(() => {
                console.log('Data has been deleted');
                resolve();
            })
        } catch (ex) {
            console.error(ex.message);
            reject();
        }
    });
}

function decrypt(data) {
    const algorithm = "aes-256-cbc";
    const inputIV = data.slice(0, 32)
    const encrypted = data.slice(32)
    const decipher = crypto.createDecipheriv(
        algorithm,
        Buffer.from(key),
        Buffer.from(inputIV, "hex"),
    );
    let decrypted = decipher.update(encrypted, "hex", "utf-8")
    decrypted += decipher.final("utf-8")
    return decrypted
}

module.exports = {
    insertDataToDatabase
}