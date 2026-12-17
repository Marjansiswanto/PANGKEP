/* ============================================================
   FIDI-SCIE // RSSI FINGERPRINTING ENGINE
   Analisis pola RSSI untuk: movement detection, location match,
   path loss calibration, GPS-less position prediction
   ============================================================ */

const RSSIFingerprint = {
    config: {
        movementThresholdDB: 5,
        stableThresholdDB: 2,
        minSamplesForLocation: 3,
        minSamplesForPrediction: 15,
        matchMaxErrorDB: 15,
    },

    // ============== ANALISIS RSSI ==============
    analyzeRSSIPattern(observations) {
        if (!observations || observations.length < 2) return null;
        const rssiValues = observations.map(o => o.rssi || -100);
        const mean = rssiValues.reduce((a, b) => a + b, 0) / rssiValues.length;
        const variance = rssiValues.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / rssiValues.length;
        const stdDev = Math.sqrt(variance);
        
        const recent = observations.slice(-5);
        let maxDelta = 0;
        for (let i = 1; i < recent.length; i++) {
            const delta = Math.abs((recent[i].rssi || -100) - (recent[i-1].rssi || -100));
            if (delta > maxDelta) maxDelta = delta;
        }
        
        let movement;
        if (maxDelta < this.config.stableThresholdDB) movement = 'stationary';
        else if (maxDelta < this.config.movementThresholdDB) movement = 'slow-moving';
        else movement = 'fast-moving';
        
        return {
            mean, stdDev, variance, maxDelta, movement,
            sampleCount: observations.length,
            stable: stdDev < this.config.stableThresholdDB,
        };
    },

    // ============== BUILD FINGERPRINT ==============
    buildFingerprint(observations, userLat, userLon) {
        const byObject = {};
        observations.forEach(o => {
            const id = o.bssid || o.id;
            if (!id) return;
            if (!byObject[id]) byObject[id] = [];
            byObject[id].push(o.rssi || -100);
        });
        
        const fingerprint = {};
        Object.entries(byObject).forEach(([id, rssis]) => {
            const mean = rssis.reduce((a, b) => a + b, 0) / rssis.length;
            const stdDev = Math.sqrt(rssis.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / rssis.length);
            fingerprint[id] = { meanRSSI: mean, stdDev, samples: rssis.length };
        });
        
        return {
            lat: userLat, lon: userLon,
            timestamp: Date.now(),
            fingerprint,
            objectCount: Object.keys(fingerprint).length,
        };
    },

    // ============== MATCH LOCATION ==============
    matchLocation(currentFingerprint, storedFingerprints) {
        if (!storedFingerprints || storedFingerprints.length === 0) return null;
        if (!currentFingerprint || Object.keys(currentFingerprint).length === 0) return null;
        
        let bestMatch = null;
        let bestScore = Infinity;
        
        storedFingerprints.forEach(fp => {
            let totalError = 0, commonCount = 0;
            Object.entries(currentFingerprint).forEach(([id, current]) => {
                if (fp.fingerprint[id]) {
                    totalError += Math.abs(current.meanRSSI - fp.fingerprint[id].meanRSSI);
                    commonCount++;
                }
            });
            if (commonCount < 2) return;
            const avgError = totalError / commonCount;
            if (avgError < bestScore) {
                bestScore = avgError;
                bestMatch = { fingerprint: fp, error: avgError, commonObjects: commonCount };
            }
        });
        
        if (!bestMatch || bestMatch.error > this.config.matchMaxErrorDB) return null;
        
        const confidence = Math.max(0, Math.min(100, 100 - bestMatch.error * 5));
        return {
            ...bestMatch,
            confidence,
            matchedLat: bestMatch.fingerprint.lat,
            matchedLon: bestMatch.fingerprint.lon,
        };
    },

    // ============== CALIBRATE PATH LOSS ==============
    calibratePathLoss(observations, knownDistance) {
        if (!observations || observations.length < 3 || knownDistance <= 0) return null;
        const rssiValues = observations.map(o => o.rssi || -100);
        const mean = rssiValues.reduce((a, b) => a + b, 0) / rssiValues.length;
        const txPower = -45;
        const n = (txPower - mean) / (10 * Math.log10(knownDistance));
        return {
            n: Math.max(1.5, Math.min(5.0, n)),
            meanRSSI: mean, knownDistance,
            samples: observations.length,
            calibratedAt: Date.now(),
        };
    },

    // ============== PREDICT POSITION ==============
    predictPosition(currentRSSI, storedFingerprints) {
        if (!storedFingerprints || storedFingerprints.length < 2) return null;
        if (!currentRSSI || Object.keys(currentRSSI).length === 0) return null;
        
        const matched = this.matchLocation(currentRSSI, storedFingerprints);
        if (!matched || matched.confidence < 40) return null;
        
        return {
            lat: matched.matchedLat,
            lon: matched.matchedLon,
            confidence: matched.confidence,
            matchError: matched.error,
            commonObjects: matched.commonObjects,
            predictedAt: Date.now(),
        };
    },

    // ============== HAVERSINE ==============
    haversine(lat1, lon1, lat2, lon2) {
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    },
};

window.RSSIFingerprint = RSSIFingerprint;
console.log('[RSSI-FP] Fingerprinting engine loaded');
