import subprocess
import json
import time
import random
import http.server
import socketserver
import threading
import os
import math

# --- FUNGSI MATEMATIKA UNTUK JARAK ---
def hitung_jarak(rssi, tx_power=-45, n=2.0):
    if rssi == 0: return -1
    # Rumus Log-Distance untuk konversi sinyal >
    return round(10 ** ((tx_power - rssi) / (10>

# --- FUNGSI WEB SERVER ---
def start_server():
    PORT = 8080
    home_dir = os.path.expanduser("~")
    Handler = lambda *args, **kwargs: http.serv>
