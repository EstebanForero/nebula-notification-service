import { config } from "dotenv";

config();

const isTestEnv = () => process.env.NODE_ENV === "test";

export interface AppConfig {
  database: {
    url: string;
  };
  jwt: {
    secret: string;
  };
  rabbitmq: {
    url: string;
    queue: string;
  };
  email: {
    resendApiKey: string;
    fromEmail: string;
  };
  webpush: {
    vapidPublicKey: string;
    vapidPrivateKey: string;
    vapidSubject: string;
  };
  http: {
    port: number;
  };
  devMode: boolean;
}

function getRequiredEnv(key: string): string {
  const value = process.env[key];

  // In test mode, fall back to safe defaults so unit tests don't require a full .env file.
  if (!value && isTestEnv()) {
    const testDefaults: Record<string, string> = {
      DATABASE_URL: "postgres://test:test@localhost:5432/test-db",
      JWT_SECRET: "test-jwt-secret",
      RABBIT_URL: "amqp://guest:guest@localhost:5672",
      RABBIT_QUEUE: "room_member_notifications",
      RESEND_API_KEY: "test-resend-api-key",
      FROM_EMAIL: "noreply@example.com",
      WEBPUSH_VAPID_PUBLIC_KEY: "test-vapid-public-key",
      WEBPUSH_VAPID_PRIVATE_KEY: "test-vapid-private-key",
      WEBPUSH_VAPID_SUBJECT: "mailto:test@example.com",
      HTTP_PORT: "3000",
    };

    if (key in testDefaults) {
      return testDefaults[key];
    }
  }

  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
}

function getOptionalEnv(key: string, defaultValue: string = ""): string {
  return process.env[key] || defaultValue;
}

export const appConfig: AppConfig = {
  database: {
    url: getRequiredEnv("DATABASE_URL"),
  },
  jwt: {
    secret: getRequiredEnv("JWT_SECRET"),
  },
  rabbitmq: {
    url: getRequiredEnv("RABBIT_URL"),
    queue: getOptionalEnv("RABBIT_QUEUE", "room_member_notifications"),
  },
  email: {
    resendApiKey: getRequiredEnv("RESEND_API_KEY"),
    fromEmail: getRequiredEnv("FROM_EMAIL"),
  },
  webpush: {
    vapidPublicKey: getRequiredEnv("WEBPUSH_VAPID_PUBLIC_KEY"),
    vapidPrivateKey: getRequiredEnv("WEBPUSH_VAPID_PRIVATE_KEY"),
    vapidSubject: getRequiredEnv("WEBPUSH_VAPID_SUBJECT"),
  },
  http: {
    port: parseInt(getOptionalEnv("HTTP_PORT", "3000"), 10),
  },
  devMode: getOptionalEnv("DEV_MODE", "false") === "true",
};
