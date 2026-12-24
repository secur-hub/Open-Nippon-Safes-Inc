"""Serve il gioco sul computer: python -I strumenti/servi.py [porta] [cartella]. Come http.server, ma regge tante richieste insieme."""
import sys, os, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
class Servizio(ThreadingHTTPServer): request_queue_size = 256; daemon_threads = True
# il browser che cambia pagina interrompe i file a meta': non e' un errore
Servizio.handle_error = lambda self, *a: None if isinstance(sys.exc_info()[1], ConnectionError) else ThreadingHTTPServer.handle_error(self, *a)
class Pagine(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
if __name__ == '__main__':
    porta = int(sys.argv[1]) if len(sys.argv) > 1 else 8765; cartella = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'gioco')
    with Servizio(('127.0.0.1', porta), functools.partial(Pagine, directory=cartella)) as s: s.serve_forever()
