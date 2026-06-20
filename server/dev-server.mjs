// Local dev API server. Mirrors the Netlify functions using the SAME handler
// logic, so local behavior matches production. Vite proxies /api/* here.

import http from "node:http";
import { handleNews, handleArticle } from "./handlers.mjs";

const PORT = process.env.API_PORT ? Number(process.env.API_PORT) : 8787;

function send(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const params = Object.fromEntries(url.searchParams.entries());

    if (url.pathname === "/api/news") {
      const { status, body } = await handleNews(params);
      return send(res, status, body);
    }
    if (url.pathname === "/api/article") {
      const { status, body } = await handleArticle(params);
      return send(res, status, body);
    }
    if (url.pathname === "/api/health") {
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: "Not found" });
  } catch (err) {
    return send(res, 500, { error: String(err?.message || err) });
  }
});

server.listen(PORT, () => {
  console.log(`[dev-api] listening on http://localhost:${PORT}`);
});
