#!/data/data/com.termux/files/usr/bin/bash
# ══════════════════════════════════════════════════════════
#  FIDI-SCIE // RADAR INSTALLER (Termux Bootstrap)
# ══════════════════════════════════════════════════════════
set -e

REPO="https://pangkep.fidi-scie.id"
FILES="radar.html weapons.html server_gabungan.py"

clear 2>/dev/null || true
echo "════════════════════════════════════════"
echo "  FIDI-SCIE // RADAR INSTALLER"
echo "════════════════════════════════════════"
echo ""

echo "[1/5] Update packages..."
pkg update -y -o Dpkg::Options::="--force-confold" 2>&1 | tail -1

echo ""
echo "[2/5] Install python + termux-api + curl..."
pkg install -y python termux-api curl 2>&1 | tail -1

echo ""
echo "[3/5] Download radar files to ~/"
cd ~
for f in $FILES; do
    printf "  -> %s ... " "$f"
    if curl -sSL -f -o "$f" "$REPO/$f"; then
        echo "OK"
    else
        echo "FAIL (check URL / network)"
        exit 1
    fi
done

echo ""
echo "[4/5] Create widget shortcut..."
mkdir -p ~/.shortcuts
cat > ~/.shortcuts/Start_Radar.sh << 'WEOF'
#!/data/data/com.termux/files/usr/bin/bash
termux-wake-lock
pkill -f server_gabungan.py 2>/dev/null
cd ~
python server_gabungan.py
WEOF
chmod +x ~/.shortcuts/Start_Radar.sh
echo "  -> ~/.shortcuts/Start_Radar.sh"

echo ""
echo "[5/5] Starting server..."
pkill -f server_gabungan.py 2>/dev/null || true
termux-wake-lock 2>/dev/null || echo "  (wake-lock permission not granted yet)"

cd ~
echo "════════════════════════════════════════"
echo "  ✓ INSTALLATION COMPLETE"
echo "════════════════════════════════════════"
echo ""
echo "Server running: http://localhost:8080/radar.html"
echo "Press CTRL+C to stop server"
echo ""
echo "⚠ IMPORTANT:"
echo "  • Do NOT swipe Termux away from recent apps"
echo "  • Grant LOCATION permission to Termux (Settings → Apps)"
echo "  • Grant UNRESTRICTED BATTERY to Termux"
echo ""
echo "Return to browser — it will auto-redirect."
echo ""

python server_gabungan.py
