#!/usr/bin/env python3
"""שרת קטן לכלי סקירת התמונות: מגיש את האתר ושומר את הסימונים ל-data/photo-review.json.
הרצה: python3 tools/review_server.py   ואז לפתוח http://localhost:8766/tools/review.html"""
import http.server, json, pathlib, functools

ROOT = pathlib.Path(__file__).resolve().parent.parent
REVIEW = ROOT / 'data/photo-review.json'

class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_GET(self):
        if self.path.startswith('/api/review'):
            body = REVIEW.read_bytes() if REVIEW.exists() else b'{}'
            self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(body); return
        super().do_GET()
    def do_POST(self):
        if self.path.startswith('/api/review'):
            data = self.rfile.read(int(self.headers.get('Content-Length', 0)))
            json.loads(data)                       # ולידציה
            REVIEW.write_bytes(data)
            self.send_response(200); self.end_headers(); self.wfile.write(b'ok'); return
        self.send_error(404)
    def log_message(self, *a): pass

if __name__ == '__main__':
    print('http://localhost:8766/tools/review.html')
    http.server.ThreadingHTTPServer(('127.0.0.1', 8766), functools.partial(H, directory=str(ROOT))).serve_forever()
