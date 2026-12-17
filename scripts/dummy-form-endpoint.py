#!/usr/bin/env python3
"""Throwaway JSON endpoint for testing the lead forms locally.

Usage:
    python3 scripts/dummy-form-endpoint.py [port]

Temporarily point CONFIG.formEndpoint at http://127.0.0.1:<port>/form, submit
the form from a local server, then revert the config to ''. Every submission is
printed as pretty JSON and answered with 200 {"ok": true}.
"""
import json
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer


class Handler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Accept')

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_POST(self):
        length = int(self.headers.get('Content-Length') or 0)
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw or b'{}')
        except json.JSONDecodeError:
            data = {'_raw': raw.decode('utf-8', 'replace')}
        print('\n--- submission on %s ---' % self.path)
        print(json.dumps(data, indent=2, ensure_ascii=False), flush=True)
        body = b'{"ok": true}'
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        pass  # keep the terminal focused on submissions


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8793
    print('Dummy form endpoint on http://127.0.0.1:%d/form (Ctrl+C to stop)' % port, flush=True)
    HTTPServer(('127.0.0.1', port), Handler).serve_forever()
