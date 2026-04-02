import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

import type { OverlayConfig } from "../config.js";
import { loadStateSnapshot } from "../game/storage.js";
import { buildOverlaySnapshot } from "./view-model.js";

const PUBLIC_ROOT = new URL("../../public/", import.meta.url);

export class OverlayServer {
  constructor(
    private readonly statePath: string,
    private readonly config: OverlayConfig,
  ) {}

  async start(): Promise<void> {
    const server = createServer(async (request, response) => {
      try {
        const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);

        if (url.pathname === "/") {
          response.statusCode = 302;
          response.setHeader("Location", "/overlay");
          response.end();
          return;
        }

        if (url.pathname === "/api/state") {
          const state = await loadStateSnapshot(this.statePath);
          const snapshot = buildOverlaySnapshot(state);
          this.writeJson(response, snapshot);
          return;
        }

        if (url.pathname === "/health") {
          this.writeJson(response, { ok: true });
          return;
        }

        if (url.pathname === "/overlay") {
          await this.serveStatic(response, "overlay.html", "text/html; charset=utf-8");
          return;
        }

        if (url.pathname === "/overlay.css") {
          await this.serveStatic(response, "overlay.css", "text/css; charset=utf-8");
          return;
        }

        if (url.pathname === "/overlay.js") {
          await this.serveStatic(response, "overlay.js", "text/javascript; charset=utf-8");
          return;
        }

        response.statusCode = 404;
        response.end("Not found");
      } catch (error) {
        response.statusCode = 500;
        response.end(`Internal server error: ${(error as Error).message}`);
      }
    });

    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(this.config.port, this.config.host, () => {
        server.off("error", reject);
        console.log(
          `Overlay server is listening on http://${this.config.host}:${this.config.port}/overlay`,
        );
        resolve();
      });
    });
  }

  private async serveStatic(
    response: import("node:http").ServerResponse,
    fileName: string,
    contentType: string,
  ): Promise<void> {
    const file = await readFile(new URL(fileName, PUBLIC_ROOT), "utf8");
    response.statusCode = 200;
    response.setHeader("Content-Type", contentType);
    response.end(file);
  }

  private writeJson(
    response: import("node:http").ServerResponse,
    payload: unknown,
  ): void {
    response.statusCode = 200;
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.end(`${JSON.stringify(payload)}\n`);
  }
}

