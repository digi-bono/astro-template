import type { APIRoute } from "astro";
import { ALLOW_INDEX } from "../lib/site";

// 公開前はすべて拒否する。本番は PUBLIC_ALLOW_INDEX=true にする（src/lib/site.ts）
export const GET: APIRoute = () => {
  const body = ALLOW_INDEX ? "User-agent: *\nAllow: /\n" : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
