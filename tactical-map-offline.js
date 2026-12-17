/* ============================================================
   FIDI-SCIE // OFFLINE TACTICAL MAP (Canvas-based)
   Zero external dependencies — works 100% offline
   ============================================================ */

const TacticalMapOffline = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    
    config: {
        pixelPerMeter: 0.5,
        gridSpacingM: 500,
        rangeRingsM: [100, 500, 1000, 2000, 5000, 10000],
        minZoom: 0.05,
        maxZoom: 5,
    },
    
    state: {
        userLat: 0, userLon: 0, userHeading: 0, userAlt: 0,
        bts: [],
        wifi: [],
        aircraft: [],
        satellites: [],
        selected: null,
        showRings: true,
        showLabels: true,
        showGrid: true,
    },
    
    // ==================== INIT ====================
    init(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) { console.warn('[TacticalMap] canvas not found:', canvasId); return; }
        this.ctx = this.canvas.getContext('2d');
        this.resize();
        window.addEventListener('resize', () => { this.resize(); this.render(); });
        console.log('[TacticalMap] Initialized — offline mode:', canvasId);
    },
    
    resize() {
        const parent = this.canvas.parentElement;
        const rect = parent.getBoundingClientRect();
        this.canvas.width = rect.width || 800;
        this.canvas.height = rect.height || 500;
        this.width = this.canvas.width;
        this.height = this.canvas.height;
    },
    
    // ==================== SETTERS ====================
    setUser(lat, lon, heading = 0, alt = 0) {
        this.state.userLat = lat;
        this.state.userLon = lon;
        this.state.userHeading = heading;
        this.state.userAlt = alt;
    },
    
    setBTS(btsList) {
        this.state.bts = btsList.map(b => ({ ...b, lat: b.lat, lon: b.lon }));
    },
    
    setWifi(wifiList) { this.state.wifi = wifiList; },
    setAircraft(list) { this.state.aircraft = list; },
    setSatellites(list) { this.state.satellites = list; },
    
    setSelected(type, id) { this.state.selected = { type, id }; },
    
    // ==================== ZOOM ====================
    zoomIn() {
        this.config.pixelPerMeter = Math.min(this.config.maxZoom, this.config.pixelPerMeter * 1.4);
        this.render();
    },
    zoomOut() {
        this.config.pixelPerMeter = Math.max(this.config.minZoom, this.config.pixelPerMeter / 1.4);
        this.render();
    },
    zoomReset() {
        this.config.pixelPerMeter = 0.5;
        this.render();
    },
    
    // ==================== AUTO-ZOOM FIT ALL ====================
    fitAll() {
        const positions = [];
        this.state.bts.forEach(b => { if (b.lat && b.lon) positions.push({ lat: b.lat, lon: b.lon }); });
        this.state.wifi.forEach(w => {
            const brgRad = (w.sudut || 0) * Math.PI / 180;
            const dist = w.jarak || 0;
            const dLat = (dist * Math.cos(brgRad)) / 111320;
            const dLon = (dist * Math.sin(brgRad)) / (111320 * Math.cos(this.state.userLat * Math.PI / 180));
            positions.push({ lat: this.state.userLat + dLat, lon: this.state.userLon + dLon });
        });
        this.state.aircraft.forEach(a => { if (a.lat && a.lon) positions.push({ lat: a.lat, lon: a.lon }); });
        if (positions.length === 0) return;
        
        let maxDist = 0;
        positions.forEach(p => {
            const d = this.haversine(this.state.userLat, this.state.userLon, p.lat, p.lon);
            if (d > maxDist) maxDist = d;
        });
        
        const screenHalf = Math.min(this.width, this.height) / 2 * 0.8;
        this.config.pixelPerMeter = screenHalf / Math.max(maxDist, 500);
    },
    
    // ==================== TRANSFORMS ====================
    latLonToPixel(lat, lon) {
        const userLat = this.state.userLat;
        const userLon = this.state.userLon;
        const cosLat = Math.cos(userLat * Math.PI / 180);
        const dMetersX = (lon - userLon) * 111320 * cosLat;
        const dMetersY = (lat - userLat) * 111320;
        const headingRad = -this.state.userHeading * Math.PI / 180;
        const rotatedX = dMetersX * Math.cos(headingRad) - dMetersY * Math.sin(headingRad);
        const rotatedY = dMetersX * Math.sin(headingRad) + dMetersY * Math.cos(headingRad);
        const px = rotatedX * this.config.pixelPerMeter;
        const py = -rotatedY * this.config.pixelPerMeter;
        return {
            x: this.width / 2 + px,
            y: this.height / 2 + py,
            offscreen: Math.abs(px) > this.width / 2 || Math.abs(py) > this.height / 2,
        };
    },
    
    polarToPixel(bearingDeg, distanceM) {
        const rad = bearingDeg * Math.PI / 180;
        const dX = Math.sin(rad) * distanceM;
        const dY = Math.cos(rad) * distanceM;
        const headingRad = -this.state.userHeading * Math.PI / 180;
        const rotX = dX * Math.cos(headingRad) - dY * Math.sin(headingRad);
        const rotY = dX * Math.sin(headingRad) + dY * Math.cos(headingRad);
        return {
            x: this.width / 2 + rotX * this.config.pixelPerMeter,
            y: this.height / 2 - rotY * this.config.pixelPerMeter,
            offscreen: Math.abs(rotX) * this.config.pixelPerMeter > this.width / 2,
        };
    },
    
    // ==================== RENDER ====================
    render() {
        if (!this.ctx) return;
        const ctx = this.ctx;
        const w = this.width, h = this.height;
        const cx = w / 2, cy = h / 2;
        
        ctx.fillStyle = '#050a0f';
        ctx.fillRect(0, 0, w, h);
        
        if (this.state.showGrid) this.drawGrid(ctx, w, h);
        if (this.state.showRings) this.drawRangeRings(ctx, cx, cy);
        
        this.state.bts.forEach(bts => {
            const pos = this.latLonToPixel(bts.lat, bts.lon);
            if (!pos.offscreen) this.drawBTS(ctx, pos, bts);
        });
        
        this.state.aircraft.forEach(ac => {
            if (!ac.lat || !ac.lon) return;
            const pos = this.latLonToPixel(ac.lat, ac.lon);
            if (!pos.offscreen) this.drawAircraft(ctx, pos, ac);
        });
        
        this.state.satellites.forEach(sat => {
            if (!sat.lat || !sat.lon) return;
            const pos = this.latLonToPixel(sat.lat, sat.lon);
            if (!pos.offscreen) this.drawSatellite(ctx, pos, sat);
        });
        
        this.state.wifi.forEach(wifi => {
            const pos = this.polarToPixel(wifi.sudut || 0, wifi.jarak || 0);
            if (!pos.offscreen) this.drawWiFi(ctx, pos, wifi);
        });
        
        this.drawUser(ctx, cx, cy);
        this.drawCompass(ctx, w - 60, 60);
        this.drawScaleBar(ctx, 20, h - 30);
        this.drawCoordinateOverlay(ctx, 20, 20);
        this.drawLegend(ctx, w - 170, h - 140);
    },
    
    drawGrid(ctx, w, h) {
        const spacing = this.config.gridSpacingM * this.config.pixelPerMeter;
        if (spacing < 20) return;
        ctx.strokeStyle = 'rgba(0, 204, 255, 0.12)';
        ctx.lineWidth = 1;
        const offsetX = (w / 2) % spacing;
        for (let x = offsetX; x < w; x += spacing) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        const offsetY = (h / 2) % spacing;
        for (let y = offsetY; y < h; y += spacing) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    },
    
    drawRangeRings(ctx, cx, cy) {
        ctx.setLineDash([4, 4]);
        this.config.rangeRingsM.forEach((rangeM, idx) => {
            const radius = rangeM * this.config.pixelPerMeter;
            if (radius > Math.max(this.width, this.height)) return;
            ctx.strokeStyle = idx === 2 ? 'rgba(0, 255, 204, 0.35)' : 'rgba(0, 255, 204, 0.18)';
            ctx.lineWidth = idx === 2 ? 1.5 : 1;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(0, 255, 204, 0.6)';
            ctx.font = '10px "Share Tech Mono", monospace';
            const label = rangeM >= 1000 ? `${rangeM/1000}km` : `${rangeM}m`;
            ctx.fillText(label, cx + 4, cy - radius + 12);
            ctx.setLineDash([4, 4]);
        });
        ctx.setLineDash([]);
    },
    
    drawBTS(ctx, pos, bts) {
        const isSelected = this.state.selected && this.state.selected.type === 'bts' && this.state.selected.id === bts.id;
        const grad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, isSelected ? 20 : 14);
        grad.addColorStop(0, 'rgba(0, 255, 102, 0.5)');
        grad.addColorStop(1, 'rgba(0, 255, 102, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(pos.x, pos.y, isSelected ? 20 : 14, 0, Math.PI * 2); ctx.fill();
        
        const size = isSelected ? 9 : 7;
        ctx.strokeStyle = '#00ff66';
        ctx.fillStyle = isSelected ? '#00ff66' : 'rgba(0, 255, 102, 0.4)';
        ctx.lineWidth = 2;
        ctx.strokeRect(pos.x - size, pos.y - size, size * 2, size * 2);
        ctx.fillRect(pos.x - size, pos.y - size, size * 2, size * 2);
        
        ctx.strokeStyle = 'rgba(0, 255, 102, 0.2)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(this.width / 2, this.height / 2); ctx.lineTo(pos.x, pos.y); ctx.stroke();
        ctx.setLineDash([]);
        
        if (this.state.showLabels) {
            ctx.fillStyle = '#00ff66';
            ctx.font = '10px "Share Tech Mono", monospace';
            ctx.fillText((bts.name || 'BTS').substring(0, 12), pos.x + 11, pos.y + 3);
        }
    },
    
    drawWiFi(ctx, pos, wifi) {
        const isSelected = this.state.selected && this.state.selected.type === 'wifi' && this.state.selected.id === wifi.bssid;
        const isClose = (wifi.jarak || 0) < 5;
        const baseColor = isClose ? '#ff3333' : '#ffaa00';
        const grad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, isSelected ? 18 : 12);
        grad.addColorStop(0, isClose ? 'rgba(255, 51, 51, 0.5)' : 'rgba(255, 170, 0, 0.4)');
        grad.addColorStop(1, isClose ? 'rgba(255, 51, 51, 0)' : 'rgba(255, 170, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(pos.x, pos.y, isSelected ? 18 : 12, 0, Math.PI * 2); ctx.fill();
        
        const size = isSelected ? 6 : 5;
        ctx.strokeStyle = baseColor;
        ctx.fillStyle = baseColor;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(pos.x, pos.y, size, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        
        if (this.state.showLabels && wifi.ssid) {
            ctx.fillStyle = baseColor;
            ctx.font = '9px "Share Tech Mono", monospace';
            ctx.fillText(wifi.ssid.substring(0, 10), pos.x + 8, pos.y - 4);
            ctx.fillStyle = 'rgba(255, 170, 0, 0.7)';
            ctx.fillText((wifi.jarak || 0).toFixed(0) + 'm', pos.x + 8, pos.y + 6);
        }
    },
    
    drawAircraft(ctx, pos, ac) {
        const isSelected = this.state.selected && this.state.selected.type === 'aircraft' && this.state.selected.id === ac.icao24;
        const heading = (ac.heading || 0) * Math.PI / 180;
        const size = isSelected ? 12 : 9;
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(heading);
        ctx.strokeStyle = '#ff3333';
        ctx.fillStyle = 'rgba(255, 51, 51, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(-size * 0.6, size * 0.5);
        ctx.lineTo(0, size * 0.2);
        ctx.lineTo(size * 0.6, size * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        
        if (this.state.showLabels && ac.callsign) {
            ctx.fillStyle = '#ff3333';
            ctx.font = '10px "Share Tech Mono", monospace';
            ctx.fillText(ac.callsign, pos.x + 12, pos.y + 3);
        }
    },
    
    drawSatellite(ctx, pos, sat) {
        const isSelected = this.state.selected && this.state.selected.type === 'satellite' && this.state.selected.id === sat.name;
        const size = isSelected ? 8 : 6;
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = '#00ccff';
        ctx.fillStyle = 'rgba(0, 204, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.strokeRect(-size, -size, size * 2, size * 2);
        ctx.fillRect(-size, -size, size * 2, size * 2);
        ctx.restore();
        
        if (this.state.showLabels && sat.name) {
            ctx.fillStyle = '#00ccff';
            ctx.font = '9px "Share Tech Mono", monospace';
            ctx.fillText(sat.name.substring(0, 10), pos.x + 10, pos.y - 2);
            ctx.fillStyle = 'rgba(0, 204, 255, 0.6)';
            ctx.fillText(`${(sat.elevation || 0).toFixed(0)}°`, pos.x + 10, pos.y + 8);
        }
    },
    
    drawUser(ctx, cx, cy) {
        const pulseR = 18 + Math.sin(Date.now() / 500) * 3;
        ctx.strokeStyle = 'rgba(0, 204, 255, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx, cy, pulseR, 0, Math.PI * 2); ctx.stroke();
        
        const headingRad = this.state.userHeading * Math.PI / 180;
        const size = 12;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(headingRad);
        ctx.fillStyle = '#00ccff';
        ctx.strokeStyle = '#00ccff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(-size * 0.65, size * 0.7);
        ctx.lineTo(0, size * 0.4);
        ctx.lineTo(size * 0.65, size * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
    },
    
    drawCompass(ctx, x, y) {
        const size = 32;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.beginPath(); ctx.arc(x, y, size + 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(0, 255, 204, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.stroke();
        
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-this.state.userHeading * Math.PI / 180);
        ctx.fillStyle = '#ff3333';
        ctx.beginPath();
        ctx.moveTo(0, -size + 4);
        ctx.lineTo(-5, -size + 14);
        ctx.lineTo(5, -size + 14);
        ctx.closePath();
        ctx.fill();
        ctx.font = 'bold 12px "Share Tech Mono", monospace';
        ctx.fillStyle = '#ff3333';
        ctx.textAlign = 'center';
        ctx.fillText('N', 0, -size + 26);
        ctx.font = '9px "Share Tech Mono", monospace';
        ctx.fillStyle = 'rgba(0, 255, 204, 0.5)';
        ctx.fillText('E', size - 8, 3);
        ctx.fillText('S', 0, size - 8);
        ctx.fillText('W', -size + 8, 3);
        ctx.restore();
        ctx.textAlign = 'left';
    },
    
    drawScaleBar(ctx, x, y) {
        const targetWidth = 120;
        const rawMeters = targetWidth / this.config.pixelPerMeter;
        const niceValues = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 50000];
        const meters = niceValues.reduce((prev, curr) => Math.abs(curr - rawMeters) < Math.abs(prev - rawMeters) ? curr : prev);
        const barWidth = meters * this.config.pixelPerMeter;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(x - 8, y - 22, barWidth + 16, 30);
        ctx.strokeStyle = '#00ffcc';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + barWidth, y); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5);
        ctx.moveTo(x + barWidth, y - 5); ctx.lineTo(x + barWidth, y + 5);
        ctx.stroke();
        ctx.fillStyle = '#00ffcc';
        ctx.font = '10px "Share Tech Mono", monospace';
        const label = meters >= 1000 ? `${meters/1000}km` : `${meters}m`;
        ctx.textAlign = 'center';
        ctx.fillText(label, x + barWidth / 2, y - 8);
        ctx.textAlign = 'left';
    },
    
    drawCoordinateOverlay(ctx, x, y) {
        const boxW = 260, boxH = 72;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(x - 5, y - 5, boxW, boxH);
        ctx.strokeStyle = 'rgba(0, 255, 204, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 5, y - 5, boxW, boxH);
        ctx.fillStyle = '#00ffcc';
        ctx.font = '11px "Share Tech Mono", monospace';
        ctx.fillText(`LAT: ${this.state.userLat.toFixed(5)}°`, x + 5, y + 12);
        ctx.fillText(`LON: ${this.state.userLon.toFixed(5)}°`, x + 5, y + 28);
        ctx.fillStyle = '#ffaa00';
        ctx.fillText(`HDG: ${this.state.userHeading.toFixed(0)}°  ALT: ${this.state.userAlt.toFixed(0)}m`, x + 5, y + 44);
        ctx.fillStyle = 'rgba(0, 255, 204, 0.5)';
        ctx.font = '9px "Share Tech Mono", monospace';
        ctx.fillText(`ZOOM: ${this.config.pixelPerMeter.toFixed(2)} px/m | OFFLINE`, x + 5, y + 60);
    },
    
    drawLegend(ctx, x, y) {
        const items = [
            { color: '#00ccff', label: 'USER', shape: 'triangle' },
            { color: '#00ff66', label: 'BTS (FIXED)', shape: 'square' },
            { color: '#ffaa00', label: 'WiFi', shape: 'circle' },
            { color: '#ff3333', label: 'Aircraft', shape: 'triangle' },
            { color: '#00ccff', label: 'Satellite', shape: 'diamond' },
        ];
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(x - 5, y - 5, 145, items.length * 18 + 10);
        ctx.strokeStyle = 'rgba(0, 255, 204, 0.2)';
        ctx.strokeRect(x - 5, y - 5, 145, items.length * 18 + 10);
        ctx.font = '9px "Share Tech Mono", monospace';
        items.forEach((item, i) => {
            const iy = y + 8 + i * 18;
            ctx.fillStyle = item.color;
            ctx.strokeStyle = item.color;
            ctx.lineWidth = 1.5;
            switch(item.shape) {
                case 'square':
                    ctx.strokeRect(x, iy - 4, 8, 8);
                    break;
                case 'circle':
                    ctx.beginPath(); ctx.arc(x + 4, iy, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    break;
                case 'triangle':
                    ctx.beginPath();
                    ctx.moveTo(x + 4, iy - 4);
                    ctx.lineTo(x, iy + 4);
                    ctx.lineTo(x + 8, iy + 4);
                    ctx.closePath();
                    ctx.fill(); ctx.stroke();
                    break;
                case 'diamond':
                    ctx.save(); ctx.translate(x + 4, iy); ctx.rotate(Math.PI / 4);
                    ctx.strokeRect(-3, -3, 6, 6); ctx.restore();
                    break;
            }
            ctx.fillStyle = item.color;
            ctx.fillText(item.label, x + 14, iy + 3);
        });
    },
    
    hitTest(x, y) {
        const hitRadius = 20;
        let closest = null;
        let minDist = hitRadius;
        this.state.bts.forEach(bts => {
            const pos = this.latLonToPixel(bts.lat, bts.lon);
            const dist = Math.hypot(pos.x - x, pos.y - y);
            if (dist < minDist) { minDist = dist; closest = { type: 'bts', data: bts }; }
        });
        this.state.wifi.forEach(wifi => {
            const pos = this.polarToPixel(wifi.sudut || 0, wifi.jarak || 0);
            const dist = Math.hypot(pos.x - x, pos.y - y);
            if (dist < minDist) { minDist = dist; closest = { type: 'wifi', data: wifi }; }
        });
        this.state.aircraft.forEach(ac => {
            if (!ac.lat || !ac.lon) return;
            const pos = this.latLonToPixel(ac.lat, ac.lon);
            const dist = Math.hypot(pos.x - x, pos.y - y);
            if (dist < minDist) { minDist = dist; closest = { type: 'aircraft', data: ac }; }
        });
        this.state.satellites.forEach(sat => {
            if (!sat.lat || !sat.lon) return;
            const pos = this.latLonToPixel(sat.lat, sat.lon);
            const dist = Math.hypot(pos.x - x, pos.y - y);
            if (dist < minDist) { minDist = dist; closest = { type: 'satellite', data: sat }; }
        });
        return closest;
    },
    
    haversine(lat1, lon1, lat2, lon2) {
        const R = 6371000;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLon/2)**2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    },
};

window.TacticalMapOffline = TacticalMapOffline;
console.log('[TacticalMapOffline] Module loaded');
