"""Serve il gioco sul computer: python -I strumenti/servi.py [porta] [cartella]. Come http.server, ma regge tante richieste insieme."""
import sys, os, re, io, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
class Servizio(ThreadingHTTPServer): request_queue_size = 256; daemon_threads = True
# il browser che cambia pagina interrompe i file a meta': non e' un errore
Servizio.handle_error = lambda self, *a: None if isinstance(sys.exc_info()[1], ConnectionError) else ThreadingHTTPServer.handle_error(self, *a)
class Pagine(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Accept-Ranges', 'bytes'); super().end_headers()
    def send_head(self):
        """un pezzo di file (Range), come fanno i siti veri: serve per far partire un suono da meta'"""
        r = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers.get('Range', '')); f = self.translate_path(self.path)
        if not r or not os.path.isfile(f): return super().send_head()
        n = os.path.getsize(f); a = int(r[1]); b = min(int(r[2] or n-1), n-1)
        if a > b: self.send_response(416); self.send_header('Content-Range', f'bytes */{n}'); self.send_header('Content-Length', '0'); self.end_headers(); return None
        with open(f, 'rb') as h: h.seek(a); d = h.read(b-a+1)
        self.send_response(206); self.send_header('Content-Type', self.guess_type(f)); self.send_header('Content-Range', f'bytes {a}-{b}/{n}'); self.send_header('Content-Length', str(len(d))); self.end_headers(); return io.BytesIO(d)
if __name__ == '__main__':
    porta = int(sys.argv[1]) if len(sys.argv) > 1 else 8765; cartella = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gioco')
    with Servizio(('127.0.0.1', porta), functools.partial(Pagine, directory=cartella)) as s: s.serve_forever()
