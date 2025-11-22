import { config } from "dotenv";

config();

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