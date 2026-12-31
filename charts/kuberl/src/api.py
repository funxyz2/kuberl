import os
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

delay = int(os.environ["SERVICE_MS"]) / 1000

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        time.sleep(delay)
        self.send_response(204)
        self.end_headers()

    def log_message(self, *args):
        pass

# One worker per pod. Requests queue when the service is saturated.
HTTPServer.request_queue_size = 128
HTTPServer(("", 8000), Handler).serve_forever()
