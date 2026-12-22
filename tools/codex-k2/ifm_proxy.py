#!/usr/bin/env python3
"""Local proxy between Codex and the IFM gateway.

The IFM gateway rejects custom tools that use a grammar format (Codex's freeform
`apply_patch` tool), but accepts plain-text custom tools. This proxy rewrites
grammar-format custom tools to text format (copying the grammar into the tool
description) and forwards everything else unchanged, streaming responses back.

Listens on 127.0.0.1:18080 by default. The API key is passed through from the
client's Authorization header; this proxy stores no secrets.
"""
import http.client
import json
import os
import socketserver
import ssl
import sys
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

UPSTREAM_HOST = os.environ.get("IFM_PROXY_UPSTREAM", "api.ifm.ai")
LISTEN_PORT = int(os.environ.get("IFM_PROXY_PORT", "18080"))
HOP_HEADERS = {"connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
               "te", "trailers", "transfer-encoding", "upgrade", "host", "content-length"}


def rewrite_tools(tools):
    changed = 0
    for tool in tools or []:
        fmt = tool.get("format") if isinstance(tool, dict) else None
        if tool.get("type") == "custom" and isinstance(fmt, dict) and fmt.get("type") == "grammar":
            grammar = fmt.get("definition", "")
            tool["format"] = {"type": "text"}
            tool["description"] = (tool.get("description", "") +
                                   "\n\nThe input is free-form text (not JSON) that must match this "
                                   f"{fmt.get('syntax', '')} grammar:\n{grammar}")
            changed += 1
        if isinstance(tool, dict) and isinstance(tool.get("tools"), list):  # namespaces
            changed += rewrite_tools(tool["tools"])
    return changed


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        sys.stderr.write("ifm-proxy: " + (fmt % args) + "\n")

    def _forward(self):
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length) if length else b""
        encoded = self.headers.get("Content-Encoding", "identity").lower() not in ("", "identity")
        if body and not encoded and "json" in (self.headers.get("Content-Type") or ""):
            try:
                payload = json.loads(body)
                if isinstance(payload, dict) and rewrite_tools(payload.get("tools")):
                    body = json.dumps(payload).encode()
            except ValueError:
                pass
        headers = {k: v for k, v in self.headers.items() if k.lower() not in HOP_HEADERS}
        headers["Host"] = UPSTREAM_HOST
        headers["Content-Length"] = str(len(body))
        conn = http.client.HTTPSConnection(UPSTREAM_HOST, timeout=900,
                                           context=ssl.create_default_context())
        started = time.time()
        stage = "connect"
        streamed = 0
        try:
            conn.request(self.command, self.path, body=body if body else None, headers=headers)
            stage = "upstream-response"
            resp = conn.getresponse()
            if resp.status >= 400:
                sys.stderr.write(f"ifm-proxy: upstream {resp.status} {resp.reason} "
                                 f"request-id={resp.getheader('x-request-id')} "
                                 f"after {time.time() - started:.1f}s\n")
            stage = "stream-to-client"
            self.send_response(resp.status, resp.reason)
            for k, v in resp.getheaders():
                if k.lower() not in HOP_HEADERS:
                    self.send_header(k, v)
            self.send_header("Transfer-Encoding", "chunked")
            self.send_header("Connection", "close")
            self.end_headers()
            while True:
                stage = "upstream-read"
                chunk = resp.read1(65536)
                if not chunk:
                    break
                stage = "client-write"
                self.wfile.write(b"%x\r\n%s\r\n" % (len(chunk), chunk))
                self.wfile.flush()
                streamed += len(chunk)
            self.wfile.write(b"0\r\n\r\n")
            self.wfile.flush()
        except Exception as exc:  # upstream/network error, or the client went away
            sys.stderr.write(f"ifm-proxy: ERROR stage={stage} {type(exc).__name__}: {exc} "
                             f"after {time.time() - started:.1f}s, {streamed} bytes streamed\n")
            if stage in ("stream-to-client", "upstream-read", "client-write"):
                return  # response already started; can't send a 502 any more
            try:
                msg = json.dumps({"error": {"message": f"ifm-proxy: {exc}", "type": "proxy_error"}}).encode()
                self.send_response(502)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(msg)))
                self.send_header("Connection", "close")
                self.end_headers()
                self.wfile.write(msg)
            except Exception:
                pass
        finally:
            conn.close()
            self.close_connection = True

    do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = _forward


class Server(socketserver.ThreadingMixIn, HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    Server(("127.0.0.1", LISTEN_PORT), Handler).serve_forever()
