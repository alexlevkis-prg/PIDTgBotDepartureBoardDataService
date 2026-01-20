 function parseStops(obj) {
    try {
        let result = [];
        obj.stopGroups.forEach(sg => {
            let stops = [];
            sg.stops.forEach(s => {
                stops.push({
                    id: s.id,
                    name: s.altIdosName,
                    zone: s.zone,
                    gtfsIds: s.gtfsIds,
                    lat: s.lat,
                    lon: s.lon,
                    mainTrafficType: s.mainTrafficType,
                    wheelchairAccess: s.wheelchairAccess,
                    platform: s.platform,
                    lines: s.lines
                });
            });
            result.push({
                node: sg.node,
                name: sg.name,
                municipality: sg.municipality,
                cis: sg.cis,
                avgLat: sg.avgLat,
                avgLon: sg.avgLon,
                mainTrafficType: sg.mainTrafficType,
                districtCode: sg.districtCode,
                stops: stops
            });
        });
        return result;
    } catch (ex) {
        console.error(ex.message);
    }
    
 }

 module.exports = {
    parseStops
 }