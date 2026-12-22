import { createServer as createHttpServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { posix } from "node:path";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

import { getRequestListener } from "@hono/node-server";
import type { Hono } from "hono";

import { errorToBody, notFoundBody } from "./errors.js";

type ViteMiddlewares = (req: IncomingMessage, res: ServerResponse, next: (error?: unknown) => void) => void;

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
};

const HTTP_CACHE_ONE_YEAR = "public, max-age=31536000, immutable";
const HTTP_CACHE_NO_STORE = "public, max-age=0, must-revalidate";

export interface PeopleHubServerOptions {
  app: Hono;
  port: number;
  /** Absolute path to the built client (dist/client). Serving only happens when set. */
  staticRoot?: string;
  /** Development mode: pipe non-API requests through Vite middleware. */
  dev: boolean;
}

export interface PeopleHubServer {
  listen(): Server;
  close(): Promise<void>;
}

export function createPeopleHubServer(options: PeopleHubServerOptions): PeopleHubServer {
  const apiListener = getRequestListener(options.app.fetch);
  let viteMiddlewares: ViteMiddlewares | null = null;

  if (options.dev) {
    void import("vite").then(async (vite) => {
      const viteServer = await vite.createServer({
        server: { middlewareMode: true, hmr: { server: httpServer } },
        appType: "spa",
      });
      viteMiddlewares = viteServer.middlewares;
      console.log("Vite dev middleware attached on the same port");
    });
  }

  const httpServer = createHttpServer((req, res) => {
    handleRequest(req, res).catch((error) => {
      console.error(error);
      if (res.headersSent) {
        res.end();
        return;
      }
      const { body, status } = errorToBody(error);
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(body));
    });
  });

  async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const host = req.headers.host ?? "localhost";
    const url = new URL(req.url ?? "/", `http://${host}`);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      await apiListener(req, res);
      return;
    }
    if (options.dev) {
      const middlewares = viteMiddlewares;
      if (middlewares === null) {
        res.writeHead(503, { "content-type": "text/plain", "retry-after": "1" });
        res.end("People Hub is starting up (Vite is loading). Retry in a moment.");
        return;
      }
      await new Promise<void>((resolve) => {
        middlewares(req, res, () => {
          resolve();
        });
      });
      return;
    }
    serveStaticProduction(options.staticRoot, url.pathname, res);
  }

  return {
    listen() {
      httpServer.listen(options.port, () => {
        console.log(`People Hub running at http://localhost:${(httpServer.address() as AddressInfo).port}`);
      });
      return httpServer;
    },
    close() {
      return new Promise<void>((resolve, reject) => {
        httpServer.close((error) => {
          if (error === undefined) {
            resolve();
          } else {
            reject(error);
          }
        });
      });
    },
  };
}

function serveStaticProduction(staticRoot: string | undefined, pathname: string, res: ServerResponse): void {
  if (staticRoot === undefined) {
    sendJson(res, 404, notFoundBody());
    return;
  }
  const relative = safeRelativePath(pathname);
  if (relative === null) {
    sendJson(res, 400, notFoundBody());
    return;
  }
  if (relative === "") {
    sendIndex(res, staticRoot);
    return;
  }
  const filePath = `${staticRoot}/${relative}`;
  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    if (pathname.startsWith("/assets/")) {
      sendJson(res, 404, notFoundBody());
      return;
    }
    sendIndex(res, staticRoot);
    return;
  }
  const isHashedAsset = relative.startsWith("assets/") && /-[a-zA-Z0-9_-]{8,}\./.test(relative);
  sendFile(res, filePath, isHashedAsset ? HTTP_CACHE_ONE_YEAR : HTTP_CACHE_NO_STORE);
}

function sendIndex(res: ServerResponse, staticRoot: string): void {
  const indexPath = `${staticRoot}/index.html`;
  if (!existsSync(indexPath)) {
    sendJson(res, 404, notFoundBody());
    return;
  }
  sendFile(res, indexPath, HTTP_CACHE_NO_STORE);
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

function safeRelativePath(pathname: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const normalized = posix.normalize(decoded).replace(/^\/+/, "");
  if (normalized.startsWith("..") || normalized.includes("\0")) {
    return null;
  }
  return normalized;
}

function sendFile(res: ServerResponse, filePath: string, cacheControl: string): void {
  const extension = posix.extname(filePath);
  const contentType = MIME_TYPES[extension] ?? "application/octet-stream";
  res.writeHead(200, { "content-type": contentType, "cache-control": cacheControl });
  res.end(readFileSync(filePath));
}
