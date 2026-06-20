import { handleArticle } from "../../server/handlers.mjs";

export const handler = async (event) => {
  try {
    const params = event.queryStringParameters || {};
    const { status, body } = await handleArticle(params);
    return {
      statusCode: status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify(body),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ok: false, reason: String(err?.message || err) }),
    };
  }
};
