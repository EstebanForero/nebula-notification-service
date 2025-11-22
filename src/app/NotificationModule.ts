import { HandleRoomMemberNotificationUseCase } from "../domain/usecases/HandleRoomMemberNotification.js";
import { RegisterWebPushSubscriptionUseCase } from "../domain/usecases/RegisterWebPushSubscription.js";
import { UserRepositoryPostgres } from "../infra/db/UserRepositoryPostgres.js";
import { RoomRepositoryPostgres } from "../infra/db/RoomRepositoryPostgres.js";
import { RoomMembersRepositoryPostgres } from "../infra/db/RoomMembersRepositoryPostgres.js";
import { ResendEmailNotifier } from "../infra/email/ResendEmailNotifier.js";
import { WebPushNotifierImpl } from "../infra/webpush/WebPushNotifierImpl.js";
import { RabbitRoomMemberNotificationConsumer } from "../infra/queue/RabbitRoomMemberNotificationConsumer.js";
import { HttpServer } from "../infra/http/HttpServer.js";
import { mapDtoToRoomMemberNotification } from "../domain/models.js";
import { appConfig } from "../config/index.js";

export class NotificationModule {
  // Repositories
  private readonly userRepository: UserRepositoryPostgres;
  private readonly roomRepository: RoomRepositoryPostgres;
  private readonly roomMembersRepository: RoomMembersRepositoryPostgres;

  // Notifiers
  private readonly emailNotifier: ResendEmailNotifier;
  private readonly webPushNotifier: WebPushNotifierImpl;

  // Use Cases
  private readonly handleRoomMemberNotificationUseCase: HandleRoomMemberNotificationUseCase;
  private readonly registerWebPushSubscriptionUseCase: RegisterWebPushSubscriptionUseCase;

  // Adapters
  private readonly queueConsumer: RabbitRoomMemberNotificationConsumer;
  private readonly httpServer: HttpServer;

  constructor() {
    // Initialize repositories
    this.userRepository = new UserRepositoryPostgres();
    this.roomRepository = new RoomRepositoryPostgres();
    this.roomMembersRepository = new RoomMembersRepositoryPostgres();

    // Initialize notifiers
    this.emailNotifier = new ResendEmailNotifier();
    this.webPushNotifier = new WebPushNotifierImpl();

    // Initialize use cases with dependencies
    this.handleRoomMemberNotificationUseCase = new HandleRoomMemberNotificationUseCase(
      this.userRepository,
      this.roomRepository,
      this.roomMembersRepository,
      this.emailNotifier,
      this.webPushNotifier
    );

    this.registerWebPushSubscriptionUseCase = new RegisterWebPushSubscriptionUseCase(
      this.userRepository
    );

    // Initialize adapters
    this.queueConsumer = new RabbitRoomMemberNotificationConsumer();
    this.httpServer = new HttpServer(this.registerWebPushSubscriptionUseCase, appConfig.http.port);
  }

  async start(): Promise<void> {
    const startTime = new Date();
    const timestamp = startTime.toISOString();

    console.log(`[${timestamp}] [🚀 STARTING] Nebula Notification Service...`);
    console.log(`[${timestamp}] [📡 HTTP] Starting HTTP server on port ${appConfig.http.port}...`);
    console.log(`[${timestamp}] [🏗️ CONFIG] Configuration loaded:`);
    console.log(`  - Database: ${appConfig.database.url.replace(/\/\/.*@/, '//***:***@')}`);
    console.log(`  - RabbitMQ: ${appConfig.rabbitmq.url.replace(/\/\/.*@/, '//***:***@')}`);
    console.log(`  - RabbitMQ Queue: ${appConfig.rabbitmq.queue}`);
    console.log(`  - Email From: ${appConfig.email.fromEmail}`);

    // Start HTTP server
    await this.httpServer.start();

    console.log(`[${new Date().toISOString()}] [📡 HTTP] Server listening on port ${appConfig.http.port}`);

    // Start queue consumer
    console.log(`[${new Date().toISOString()}] [📬 RABBITMQ] Setting up message consumer...`);
    await this.startQueueConsumer();

    const endTime = new Date();
    const startupTime = endTime.getTime() - startTime.getTime();
    console.log(`[${endTime.toISOString()}] [✅ READY] Nebula Notification Service started successfully!`);
    console.log(`[${endTime.toISOString()}] [⚡ PERFORMANCE] Startup completed in ${startupTime}ms`);
    console.log(`[${endTime.toISOString()}] [🎯 ENDPOINTS]`);
    console.log(`  - HTTP: http://localhost:${appConfig.http.port}/webpush/subscribe (POST)`);
    console.log(`  - Health: http://localhost:${appConfig.http.port}/health (GET)`);
    console.log(`[${endTime.toISOString()}] [📬 LISTENING] Waiting for room member notifications from RabbitMQ queue: ${appConfig.rabbitmq.queue}`);
  }

  private async startQueueConsumer(): Promise<void> {
    await this.queueConsumer.onNotification(async (notificationJson) => {
      try {
        // Map JSON to domain model
        const notification = mapDtoToRoomMemberNotification(
          notificationJson as any
        );

        if (!notification) {
          console.error(
            "Invalid notification format:",
            JSON.stringify(notificationJson)
          );
          return;
        }

        // Handle the notification using the use case
        await this.handleRoomMemberNotificationUseCase.execute(notification);
      } catch (error) {
        console.error("Error processing notification from queue:", error);
      }
    });
  }

  async stop(): Promise<void> {
    console.log("Stopping Nebula Notification Service...");

    // Stop HTTP server
    await this.httpServer.stop();

    // Close queue consumer
    await this.queueConsumer.close();

    console.log("Nebula Notification Service stopped.");
  }
}