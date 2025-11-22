import { RegisterWebPushSubscriptionUseCase } from "../../domain/usecases/RegisterWebPushSubscription.js";
import { JwtAuth } from "../auth/JwtAuth.js";
import { appConfig } from "../../config/index.js";
import { WebPushSubscriptionDto } from "../../domain/models.js";

interface WebPushSubscriptionRequest {
  subscription: WebPushSubscriptionDto;
}

export class HttpServer {
  private server: any;
  private port: number;

  constructor(
    private readonly registerWebPushSubscriptionUseCase: RegisterWebPushSubscriptionUseCase,
    port?: number
  ) {
    this.port = port || appConfig.http.port;
  }

  async start(): Promise<void> {
    const self = this;

    this.server = Bun.serve({
      port: this.port,
      async fetch(req: Request): Promise<Response> {
        const url = new URL(req.url);

        const corsHeaders = {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
        };
        if (req.method === "OPTIONS") {
          return new Response(null, { headers: corsHeaders });
        }
        if (req.method === "POST" && url.pathname === "/webpush/subscribe") {
          return self.handleWebPushSubscribe(req, corsHeaders);
        }

        if (req.method === "GET" && url.pathname === "/health") {
          return new Response(
            JSON.stringify({ status: "ok", timestamp: new Date().toISOString() }),
            {
              status: 200,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            }
          );
        }
        return new Response(
          JSON.stringify({ error: "Not found" }),
          {
            status: 404,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          }
        );
      },
    });

    console.log(`HTTP server listening on port ${this.port}`);
  }

  private async handleWebPushSubscribe(
    req: Request,
    corsHeaders: Record<string, string>
  ): Promise<Response> {
    try {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader) {
        return this.createErrorResponse(
          401,
          "Missing Authorization header",
          corsHeaders
        );
      }

      let userId: string;
      try {
        userId = JwtAuth.extractUserIdFromAuthHeader(authHeader);
      } catch (jwtError) {
        return this.createErrorResponse(
          401,
          "Invalid or expired token",
          corsHeaders
        );
      }
      let body: WebPushSubscriptionRequest;
      try {
        const rawBody = await req.text();
        if (!rawBody) {
          return this.createErrorResponse(
            400,
            "Missing request body",
            corsHeaders
          );
        }
        body = JSON.parse(rawBody);
      } catch (parseError) {
        return this.createErrorResponse(
          400,
          "Invalid JSON in request body",
          corsHeaders
        );
      }
      const { subscription } = body;
      if (!subscription) {
        return this.createErrorResponse(
          400,
          "Missing 'subscription' field in request body",
          corsHeaders
        );
      }

      const { endpoint, keys } = subscription;
      if (!endpoint || !keys || !keys.p256dh || !keys.auth) {
        return this.createErrorResponse(
          400,
          "Missing required subscription fields: endpoint, keys.p256dh, keys.auth",
          corsHeaders
        );
      }
      await this.registerWebPushSubscriptionUseCase.execute({
        userId,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
      });
      return new Response(
        JSON.stringify({ status: "ok" }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            ...corsHeaders,
          },
        }
      );
    } catch (error) {
      console.error("Error handling web push subscription:", error);
      return this.createErrorResponse(
        500,
        "Internal server error",
        corsHeaders
      );
    }
  }

  private createErrorResponse(
    status: number,
    message: string,
    headers: Record<string, string>
  ): Response {
    return new Response(
      JSON.stringify({ error: message }),
      {
        status,
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
      }
    );
  }

  async stop(): Promise<void> {
    if (this.server) {
      this.server.stop();
      console.log("HTTP server stopped");
    }
  }
}