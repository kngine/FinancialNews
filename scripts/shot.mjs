// Drives headless Chrome over the DevTools Protocol to exercise the UI:
// opens the reader view and the ticker filter, capturing screenshots.
// Usage: node scripts/shot.mjs <debugPort>

const PORT = process.argv[2] || "9222";
const BASE = `http://127.0.0.1:${PORT}`;

async function rpcTargets() {
  const r = await fetch(`${BASE}/json`);
  return r.json();
}

function ws(url) {
  return new Promise((resolve, reject) => {
    const sock = new WebSocket(url);
    sock.onopen = () => resolve(sock);
    sock.onerror = (e) => reject(e);
  });
}

let id = 0;
function cmd(sock, method, params = {}) {
  return new Promise((resolve) => {
    const myId = ++id;
    const onMsg = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id === myId) {
        sock.removeEventListener("message", onMsg);
        resolve(msg.result);
      }
    };
    sock.addEventListener("message", onMsg);
    sock.send(JSON.stringify({ id: myId, method, params }));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function evalJs(sock, expr) {
  const res = await cmd(sock, "Runtime.evaluate", {
    expression: expr,
    awaitPromise: true,
    returnByValue: true,
  });
  return res?.result?.value;
}

async function shoot(sock, path) {
  const { data } = await cmd(sock, "Page.captureScreenshot", { format: "png" });
  const fs = await import("node:fs");
  fs.writeFileSync(path, Buffer.from(data, "base64"));
  console.log("saved", path);
}

const targets = await rpcTargets();
const page = targets.find((t) => t.type === "page");
const sock = await ws(page.webSocketDebuggerUrl);
await cmd(sock, "Page.enable");
await cmd(sock, "Runtime.enable");

await cmd(sock, "Page.navigate", { url: "http://localhost:5173/" });
await sleep(4000);

// Open the first article into the reader view.
const opened = await evalJs(
  sock,
  `(() => { const c = document.querySelector('.news-card'); if(!c) return 'no-card'; c.click(); return 'clicked'; })()`
);
console.log("open reader:", opened);
await sleep(6000);
const readerInfo = await evalJs(
  sock,
  `(() => { const r = document.querySelector('.reader-content'); const t=document.querySelector('.reader-title'); const ps=document.querySelectorAll('.reader-content p'); return JSON.stringify({hasReader: !!r, title: t&&t.textContent, paras: ps.length}); })()`
);
console.log("reader:", readerInfo);
await shoot(sock, "/tmp/finlight-reader.png");

// Close reader, then click a ticker tag to test filtering.
await evalJs(sock, `document.querySelector('.reader-bar .btn-ghost')?.click()`);
await sleep(800);
const tick = await evalJs(
  sock,
  `(() => { const t = document.querySelector('.ticker-tag'); if(!t) return 'no-ticker'; const label=t.textContent; t.click(); return label; })()`
);
console.log("clicked ticker:", tick);
await sleep(5000);
const banner = await evalJs(
  sock,
  `document.querySelector('.ticker-banner-symbol')?.textContent || 'no-banner'`
);
console.log("ticker banner:", banner);
await shoot(sock, "/tmp/finlight-ticker.png");

sock.close();
process.exit(0);
