const stopService = require('./stopService');
const stopParser = require('./stopParser');
const databaseService = require('./databaseService');


stopService.getAllStops().then((fileObj) => {
    let parsed = stopParser.parseStops(fileObj);
    databaseService.insertDataToDatabase(parsed);
    console.log('success');
}).catch((err) => {
    console.error(err.message);
})