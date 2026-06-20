// Verifies pull-to-refresh by emulating touch and counting /api/news calls.
const PORT = process.argv[2] || "9223";
const BASE = `http://127.0.0.1:${PORT}`;

const targets = await (await fetch(`${BASE}/json`)).json();
const page = targets.find((t) => t.type === "page");
const sock = await new Promise((res, rej) => {
  const s = new WebSocket(page.webSocketDebuggerUrl);
  s.onopen = () => res(s);
  s.onerror = rej;
});

let id = 0;
function cmd(method, params = {}) {
  return new Promise((resolve) => {
    const myId = ++id;
    const on = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id === myId) {
        sock.removeEventListener("message", on);
        resolve(m.result);
      }
    };
    sock.addEventListener("message", on);
    sock.send(JSON.stringify({ id: myId, method, params }));
  });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const evalJs = async (expr) =>
  (await cmd("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }))
    ?.result?.value;

await cmd("Page.enable");
await cmd("Runtime.enable");
await cmd("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });

await cmd("Page.navigate", { url: "http://localhost:5173/" });
await sleep(4500);

// Instrument fetch to count news reloads.
await evalJs(
  `(() => { window.__n=0; const f=window.fetch; window.fetch=(...a)=>{ if(String(a[0]).includes('/api/news')) window.__n++; return f(...a); }; return 'ok'; })()`
);
const before = await evalJs(`window.__n`);
console.log("scrollY:", await evalJs(`window.scrollY`), "| news calls before:", before);

// Emulate a downward pull from the top of the screen.
const x = 200;
await cmd("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: 80 }] });
for (let y = 100; y <= 320; y += 40) {
  await cmd("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
  await sleep(60);
}
const label = await evalJs(`document.querySelector('.ptr-label')?.textContent || 'none'`);
const pulledTransform = await evalJs(
  `getComputedStyle(document.querySelector('.ptr-content')).transform`
);
console.log("during pull -> label:", label, "| transform:", pulledTransform);

await cmd("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
await sleep(3500);

const after = await evalJs(`window.__n`);
console.log("news calls after release:", after);
console.log(after > before ? "PASS: pull-to-refresh triggered a reload" : "FAIL: no reload");

sock.close();
process.exit(0);
