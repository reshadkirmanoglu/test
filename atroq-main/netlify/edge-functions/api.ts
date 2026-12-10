import type { Config, Context } from "@netlify/edge-functions";

export default async (request: Request, context: Context) => {
  // CORS Preflight request
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  const url = new URL(request.url);
  let requestBody: any = null;

  if (request.method === "POST" || request.method === "PUT") {
    try {
      requestBody = await request.json();
    } catch {
      requestBody = null;
    }
  }

  const responseData = {
    success: true,
    platform: "EDUNEX Education Platform",
    environment: "Netlify Edge Functions (Deno Runtime)",
    status: "active",
    timestamp: new Date().toISOString(),
    route: url.pathname,
    method: request.method,
    queryParams: Object.fromEntries(url.searchParams.entries()),
    clientInfo: {
      ip: context.ip || "unknown",
      city: context.geo?.city ?? "Naxçıvan",
      country: context.geo?.country?.name ?? "Azərbaycan",
      countryCode: context.geo?.country?.code ?? "AZ",
      timezone: context.geo?.timezone ?? "Asia/Baku",
    },
    receivedData: requestBody,
    message: "Netlify Edge Function vasitəsilə JSON API uğurla cavab verdi.",
  };

  return new Response(JSON.stringify(responseData, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
};

export const config: Config = {
  path: ["/api/hello", "/api/status", "/api/data"],
};
