import { NotificationModule } from "./app/NotificationModule.js";
import { closePool } from "./infra/db/postgresClient.js";

async function main() {
  const notificationModule = new NotificationModule();

  const handleShutdown = async (signal: string) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);

    try {
      await notificationModule.stop();
      await closePool();
      console.log("Graceful shutdown completed.");
      process.exit(0);
    } catch (error) {
      console.error("Error during shutdown:", error);
      process.exit(1);
    }
  };

  process.on("SIGINT", () => handleShutdown("SIGINT"));
  process.on("SIGTERM", () => handleShutdown("SIGTERM"));
  process.on("uncaughtException", (error) => {
    console.error("Uncaught Exception:", error);
    handleShutdown("uncaughtException");
  });

  process.on("unhandledRejection", (reason, promise) => {
    console.error("Unhandled Rejection at:", promise, "reason:", reason);
    handleShutdown("unhandledRejection");
  });

  try {
    await notificationModule.start();
  } catch (error) {
    console.error("Failed to start notification service:", error);
    await handleShutdown("startup-error");
  }
}
main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});