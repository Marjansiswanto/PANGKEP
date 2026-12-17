/* ============================================================
   FIDI-SCIE // KALMAN FILTER FOR GPS FUSION
   Smooths GPS + predicts position during signal loss
   ============================================================ */

const KalmanGPS = {
    state: {
        lat: null, lon: null,
        variance: 10000,
        latVelocity: 0, lonVelocity: 0,
        lastUpdate: 0,
        initialized: false,
    },
    
    Q: 0.001,
    R_base: 25,
    
    update(lat, lon, accuracy = 5) {
        const now = Date.now();
        
        if (!this.state.initialized) {
            this.state.lat = lat;
            this.state.lon = lon;
            this.state.variance = accuracy * accuracy;
            this.state.lastUpdate = now;
            this.state.initialized = true;
            return { lat, lon, variance: this.state.variance, smoothed: false };
        }
        
        const dt = (now - this.state.lastUpdate) / 1000;
        const predictedLat = this.state.lat + this.state.latVelocity * dt;
        const predictedLon = this.state.lon + this.state.lonVelocity * dt;
        const predictedVariance = this.state.variance + this.Q * dt;
        
        const R = accuracy * accuracy * 4;
        const K = predictedVariance / (predictedVariance + R);
        
        const newLat = predictedLat + K * (lat - predictedLat);
        const newLon = predictedLon + K * (lon - predictedLon);
        const newVariance = (1 - K) * predictedVariance;
        
        if (dt > 0 && dt < 5) {
            this.state.latVelocity = (newLat - this.state.lat) / dt;
            this.state.lonVelocity = (newLon - this.state.lon) / dt;
        }
        
        this.state.lat = newLat;
        this.state.lon = newLon;
        this.state.variance = newVariance;
        this.state.lastUpdate = now;
        
        return {
            lat: newLat, lon: newLon,
            variance: newVariance,
            accuracy: Math.sqrt(newVariance),
            smoothed: true,
            kalmanGain: K,
        };
    },
    
    predict(secondsAhead = 5) {
        if (!this.state.initialized) return null;
        return {
            lat: this.state.lat + this.state.latVelocity * secondsAhead,
            lon: this.state.lon + this.state.lonVelocity * secondsAhead,
            confidence: Math.max(0, 100 - secondsAhead * 10),
        };
    },
    
    reset() {
        this.state = {
            lat: null, lon: null, variance: 10000,
            latVelocity: 0, lonVelocity: 0,
            lastUpdate: 0, initialized: false,
        };
    },
    
    detectAnomaly(lat, lon, accuracy = 5) {
        if (!this.state.initialized) return false;
        const dist = this.haversine(this.state.lat, this.state.lon, lat, lon);
        const expectedMax = Math.max(accuracy * 3, this.state.variance ** 0.5 * 3);
        return dist > expectedMax;
    },
    
    haversine(lat1, lon1, lat2, lon2) {
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    },
};

window.KalmanGPS = KalmanGPS;
console.log('[Kalman-GPS] Loaded');
