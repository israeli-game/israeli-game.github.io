#!/usr/bin/env python3
"""שרת פיתוח מקומי ללא מטמון (כדי שאחרי כל שינוי בקוד הדפדפן תמיד יטען את הגרסה העדכנית).
הרצה:  python3 tools/serve.py   ואז http://localhost:8765"""
import http.server, os, functools

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
handler = functools.partial(NoCache, directory=root)
print('http://localhost:8765  (Ctrl+C לעצירה)')
http.server.ThreadingHTTPServer(('', 8765), handler).serve_forever()
