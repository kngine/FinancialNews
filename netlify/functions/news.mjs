import { handleNews } from "../../server/handlers.mjs";

export const handler = async (event) => {
  try {
    const params = event.queryStringParameters || {};
    const { status, body } = await handleNews(params);
    return {
      statusCode: status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify(body),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: String(err?.message || err) }),
    };
  }
};
