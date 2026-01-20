const cfg = require('./config');
const https = require('https');

function getAllStops() {
    return new Promise(function(resolve, reject) {
        https.get(cfg.stopUrl, (res) => {
        let data = '';
        if (res.statusCode != 200) {
            console.error('Failed request' + res.statusMessage);
            return;
        } else { 
            res.on('data', (chunk) =>{
                data += chunk;
            });

            res.on('end', () => {
                let obj = JSON.parse(data);
                resolve(obj);
            })
        }
        }).on('error', err => {
            console.error(err.message);
            reject(err.message);
        });
    });
}

module.exports = {
    getAllStops
}