// Serves docs/ on a local port and runs the E2E specs against it (mobile viewport 390x844).
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { defineConfig } = require("cypress");

const ROOT = path.join(__dirname, "docs");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".wasm": "application/wasm", ".onnx": "application/octet-stream", ".csv": "text/csv" };
let server;

module.exports = defineConfig({
  video: true,
  screenshotsFolder: "screens",
  videoCompression: 20,
  viewportWidth: 390,
  viewportHeight: 844,
  defaultCommandTimeout: 8000,
  e2e: {
    baseUrl: "http://127.0.0.1:8791",
    specPattern: "e2e/cypress/e2e/*.cy.js",
    supportFile: false,
    setupNodeEvents(on) {
      server = http.createServer((req, res) => {
        let p = decodeURIComponent(req.url.split("?")[0]);
        if (p === "/") p = "/index.html";
        const file = path.join(ROOT, path.normalize(p));
        if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end("not found"); }
        res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
        fs.createReadStream(file).pipe(res);
      }).listen(8791, "127.0.0.1");
      on("after:run", () => server.close());
    },
  },
});
