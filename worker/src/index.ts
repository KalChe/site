// neuralgraph cloudflare worker backend

export interface Env {
  NEURO_KV: KVNamespace;
  MODEL_BUCKET: R2Bucket;
  ENVIRONMENT: string;
  RESET_SECRET?: string;
  MAX_DOWNLOADS_PER_IP: string;
  MAX_FEEDBACK_PER_IP: string;
}

// api response types (stable contract)

interface StatsResponse {
  braingate: number;
  neuralgraph: number;
}

interface ModelStatsResponse {
  downloads: number;
}

interface DownloadRequest {
  model_id: string;
  email: string;
  use_case: string;
  user_info: Record<string, any>;
}

interface DownloadResponse {
  status: "success";
  download_url: string;
}

interface FeedbackRequest {
  email?: string;
  message: string;
  category: string;
}

interface ErrorResponse {
  error: string;
  details?: string;
}

// cors configuration
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

// the models this worker serves
const MODEL_IDS = ["braingate", "neuralgraph"];

// rate limiting (ip-based, one hour window)
// each endpoint passes its own limit, so feedback does not use the download budget
async function checkRateLimit(
  env: Env,
  ip: string,
  endpoint: string,
  maxRequests: number
): Promise<boolean> {
  const key = `rate:${endpoint}:${ip}`;
  const current = await env.NEURO_KV.get(key);

  if (current && parseInt(current) >= maxRequests) {
    return false;
  }

  const newCount = current ? parseInt(current) + 1 : 1;
  // TTL of 1 hour (3600 seconds)
  await env.NEURO_KV.put(key, newCount.toString(), { expirationTtl: 3600 });

  return true;
}

// deletes every key that starts with the prefix, one page at a time
async function deleteByPrefix(env: Env, prefix: string): Promise<void> {
  let cursor: string | undefined = undefined;
  do {
    const page: KVNamespaceListResult<unknown, string> = await env.NEURO_KV.list({
      prefix,
      cursor,
    });
    await Promise.all(page.keys.map((key) => env.NEURO_KV.delete(key.name)));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
}

// helper: standard json response
function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

// helper: error response
function errorResponse(message: string, status = 400, details?: string): Response {
  return jsonResponse({ error: message, details }, status);
}

// main fetch handler
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";

    // cors preflight
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: CORS_HEADERS, status: 204 });
    }

    try {
      // GET /stats
      // Returns aggregated download counts
      if (request.method === "GET" && url.pathname === "/stats") {
        const [bg, neuro] = await Promise.all([
          env.NEURO_KV.get("count:braingate"),
          env.NEURO_KV.get("count:neuralgraph"),
        ]);

        const response: StatsResponse = {
          braingate: parseInt(bg || "0"),
          neuralgraph: parseInt(neuro || "0"),
        };

        return jsonResponse(response);
      }

      // GET /stats/:model_id
      // Returns download count for specific model
      if (request.method === "GET" && url.pathname.startsWith("/stats/")) {
        const modelId = url.pathname.split("/")[2];

        if (!MODEL_IDS.includes(modelId)) {
          return errorResponse("Invalid model_id", 400);
        }

        const count = await env.NEURO_KV.get(`count:${modelId}`);
        const response: ModelStatsResponse = {
          downloads: parseInt(count || "0"),
        };

        return jsonResponse(response);
      }

      // POST /download
      // Records download intent and returns URL
      if (request.method === "POST" && url.pathname === "/download") {
        const allowed = await checkRateLimit(
          env,
          ip,
          "download",
          parseInt(env.MAX_DOWNLOADS_PER_IP || "3")
        );
        if (!allowed) {
          return errorResponse(
            "Rate limit exceeded",
            429,
            "Too many download requests. Try again later."
          );
        }

        // Parse and validate request
        let body: DownloadRequest;
        try {
          body = await request.json();
        } catch {
          return errorResponse("Invalid JSON body", 400);
        }

        if (!body.model_id || !body.email) {
          return errorResponse("Missing required fields: model_id, email", 400);
        }

        if (!MODEL_IDS.includes(body.model_id)) {
          return errorResponse("Invalid model_id", 400);
        }

        // Check download count for this email
        const downloadCountKey = `downloads:${body.email}`;
        const currentDownloads = await env.NEURO_KV.get(downloadCountKey);
        const downloadCount = parseInt(currentDownloads || "0");

        if (downloadCount >= 5) {
          return errorResponse(
            "Download limit reached for this email.",
            400,
            "You have reached the maximum of 5 downloads."
          );
        }

        // Increment download count
        await env.NEURO_KV.put(downloadCountKey, (downloadCount + 1).toString(), {
          expirationTtl: 86400 * 90, // Reset TTL on activity
        });

        // Record user metadata (minimize writes to stay in free tier)
        const userKey = `user:${body.email}:${body.model_id}:${Date.now()}`; // Unique key per download to allow multiples
        const userMeta = {
          email: body.email,
          model_id: body.model_id,
          use_case: body.use_case,
          timestamp: new Date().toISOString(),
          ip,
        };

        await env.NEURO_KV.put(userKey, JSON.stringify(userMeta), {
          expirationTtl: 86400 * 90, // Expire after 90 days
        });

        // Increment global counter
        const countKey = `count:${body.model_id}`;
        const current = await env.NEURO_KV.get(countKey);
        const newCount = (parseInt(current || "0") + 1).toString();
        await env.NEURO_KV.put(countKey, newCount);

        // Return download URL
        const response: DownloadResponse = {
          status: "success",
          download_url: `/static/${body.model_id}_weights_v1.0.pt`,
        };

        return jsonResponse(response);
      }

      // GET /static/:filename
      // Streams file from R2
      if (request.method === "GET" && url.pathname.startsWith("/static/")) {
        const filename = url.pathname.replace("/static/", "");

        // Security: validate filename
        if (!filename || filename.includes("..") || filename.includes("/")) {
          return errorResponse("Invalid filename", 400);
        }

        // Validate it's a known model file
        const validFiles = [
          "braingate_weights_v1.0.pt",
          "neuralgraph_weights_v1.0.pt",
        ];

        if (!validFiles.includes(filename)) {
          return errorResponse("File not found", 404);
        }

        // Fetch from R2
        const object = await env.MODEL_BUCKET.get(filename);

        if (object === null) {
          return errorResponse("File not found in storage", 404);
        }

        // Stream response with proper headers
        const headers = new Headers(CORS_HEADERS);
        headers.set("Content-Type", "application/octet-stream");
        headers.set("Content-Disposition", `attachment; filename="${filename}"`);
        headers.set("Cache-Control", "public, max-age=31536000"); // Cache for 1 year

        // Add R2 metadata
        object.writeHttpMetadata(headers);
        headers.set("ETag", object.httpEtag);

        return new Response(object.body, { headers });
      }

      // POST /feedback
      // Stores user feedback in KV
      if (request.method === "POST" && url.pathname === "/feedback") {
        // feedback has its own limit (MAX_FEEDBACK_PER_IP, 5 an hour), separate from downloads
        const allowed = await checkRateLimit(
          env,
          ip,
          "feedback",
          parseInt(env.MAX_FEEDBACK_PER_IP || "5")
        );
        if (!allowed) {
          return errorResponse(
            "Rate limit exceeded",
            429,
            "Too many feedback messages. Try again later."
          );
        }

        let body: FeedbackRequest;
        try {
          body = await request.json();
        } catch {
          return errorResponse("Invalid JSON body", 400);
        }

        if (!body.message || !body.category) {
          return errorResponse("Missing required fields: message, category", 400);
        }

        // Generate unique feedback ID
        const feedbackId = crypto.randomUUID();
        const timestamp = Date.now();
        const feedbackKey = `feedback:${timestamp}:${feedbackId}`;

        const feedbackData = {
          email: body.email || null,
          message: body.message,
          category: body.category,
          ip,
          timestamp: new Date().toISOString(),
        };

        await env.NEURO_KV.put(feedbackKey, JSON.stringify(feedbackData), {
          expirationTtl: 86400 * 365, // Keep for 1 year
        });

        return jsonResponse({ status: "received" });
      }

      // POST /reset
      // Clears stats, download records (which hold emails), user metadata and feedback.
      // Export any feedback you want to keep before calling this.
      if (request.method === "POST" && url.pathname === "/reset") {
        // always require the secret, and refuse if none is configured
        const authHeader = request.headers.get("X-Reset-Secret");
        if (!env.RESET_SECRET || authHeader !== env.RESET_SECRET) {
          return errorResponse("Unauthorized", 401);
        }

        for (const prefix of ["count:", "user:", "downloads:", "feedback:"]) {
          await deleteByPrefix(env, prefix);
        }

        return jsonResponse({
          status: "database reset",
          message: "Stats, download records, emails and feedback cleared.",
        });
      }

      // 404: route not found
      return errorResponse("Endpoint not found", 404);

    } catch (err: any) {
      console.error("Worker error:", err);
      return errorResponse(
        "Internal server error",
        500,
        err?.message || "Unknown error"
      );
    }
  },
};
