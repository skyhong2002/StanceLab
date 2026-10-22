import type { RequestHandler } from "./$types";

const OPENCODE_GO_CHAT_ENDPOINT =
  "https://opencode.ai/zen/go/v1/chat/completions";

function bearerToken(value: string): string {
  return /^Bearer\s/i.test(value) ? value : `Bearer ${value}`;
}

function serverAuthorization(platform: App.Platform | undefined): string {
  const platformKey = (
    platform?.env as { OPENCODE_GO_API_KEY?: string } | undefined
  )?.OPENCODE_GO_API_KEY?.trim();
  if (platformKey) return bearerToken(platformKey);

  // Vite/SvelteKit local development exposes process.env. Cloudflare Workers
  // expose the same secret through platform.env above.
  const processKey =
    typeof process !== "undefined"
      ? process.env.OPENCODE_GO_API_KEY?.trim()
      : undefined;
  return processKey ? bearerToken(processKey) : "";
}

export const GET: RequestHandler = async ({ platform }) => {
  const configured = Boolean(serverAuthorization(platform));
  return new Response(JSON.stringify({ configured }), {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
    },
  });
};

export const POST: RequestHandler = async ({ request, platform }) => {
  const authorization =
    request.headers.get("authorization") ?? serverAuthorization(platform);
  if (!authorization) {
    return new Response(
      JSON.stringify({
        error: { message: "OpenCode Go access is not configured" },
      }),
      {
        status: 503,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  const bodyText = await request.text();
  let isStream = false;
  try {
    isStream = JSON.parse(bodyText).stream === true;
  } catch {
    // ignore parse errors, treat as non-streaming
  }

  const upstream = await fetch(OPENCODE_GO_CHAT_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: authorization,
      "Content-Type": "application/json",
    },
    body: bodyText,
  });

  if (isStream && upstream.body) {
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  }

  return new Response(await upstream.text(), {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: {
      "Content-Type":
        upstream.headers.get("content-type") ?? "application/json",
    },
  });
};
