const siteOrigin = "https://bagelcomics.com";
const upstream = "https://bagelcraft.net/";

export default {
  async fetch(request) {
    if (new URL(request.url).pathname !== "/minecraft") {
      return new Response("Not found.\n", { status: 404 });
    }
    if (request.method !== "GET") {
      return new Response("Method not allowed.\n", { status: 405, headers: { Allow: "GET" } });
    }
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket upgrade required.\n", { status: 426, headers: { Upgrade: "websocket" } });
    }

    const origin = request.headers.get("Origin");
    if (origin && origin !== siteOrigin) {
      return new Response("Forbidden.\n", { status: 403 });
    }

    const headers = new Headers({ Upgrade: "websocket" });
    if (origin) headers.set("Origin", origin);
    const protocol = request.headers.get("Sec-WebSocket-Protocol");
    if (protocol) headers.set("Sec-WebSocket-Protocol", protocol);

    try {
      // Cloudflare forwards the upgraded connection when the response is returned directly.
      const response = await fetch(upstream, { headers, redirect: "manual" });
      if (response.status === 101 && response.webSocket) return response;
      await response.body?.cancel();
      console.error(`BagelCraft rejected the upgrade with HTTP ${response.status}.`);
    } catch (error) {
      console.error("BagelCraft connection failed:", error.message);
    }
    return new Response("BagelCraft is unavailable.\n", { status: 502 });
  }
};
