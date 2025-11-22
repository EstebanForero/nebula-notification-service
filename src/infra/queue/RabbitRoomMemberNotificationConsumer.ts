import { RoomMemberNotificationConsumer } from "../../domain/ports.js";
import { RoomMemberNotificationDto } from "../../domain/models.js";
import * as amqp from "amqplib";
import { appConfig } from "../../config/index.js";

export class RabbitRoomMemberNotificationConsumer
  implements RoomMemberNotificationConsumer
{
  private connection: any = null;
  private channel: any = null;

  async onNotification(
    handler: (notificationJson: unknown) => Promise<void>
  ): Promise<void> {
    try {
      const connection = await amqp.connect(appConfig.rabbitmq.url);
      this.connection = connection;
      const channel = await connection.createChannel();
      this.channel = channel;

      if (!this.connection || !this.channel) {
        throw new Error("Failed to create RabbitMQ connection or channel");
      }

      await this.channel.assertQueue(appConfig.rabbitmq.queue, { durable: true });

      console.log(
        `[*] Waiting for messages in queue: ${appConfig.rabbitmq.queue}`
      );
      await this.channel.consume(appConfig.rabbitmq.queue, async (msg: any) => {
        if (msg) {
          const timestamp = new Date().toISOString();
          try {
            const content = msg.content.toString();
            console.log(`[${timestamp}] [📬 RABBITMQ] Received new notification from queue '${appConfig.rabbitmq.queue}':`);
            console.log(`  Message: ${content}`);

            let notificationJson: unknown;
            try {
              notificationJson = JSON.parse(content);

              const notification = notificationJson as any;
              console.log(`[${timestamp}] [🔍 PARSING] Successfully parsed notification:`);
              console.log(`  - User ID: ${notification.user_id || 'MISSING'}`);
              console.log(`  - Room ID: ${notification.room_id || 'MISSING'}`);
              console.log(`  - Action: ${notification.action || 'MISSING'}`);
            } catch (parseError) {
              console.error(
                `[${timestamp}] [❌ ERROR] Failed to parse JSON message: ${parseError}`
              );
              console.error(`  Raw content: ${content}`);
              this.channel!.ack(msg);
              return;
            }

            console.log(`[${timestamp}] [⚙️ PROCESSING] Forwarding to notification handler...`);
            await handler(notificationJson);
            console.log(`[${timestamp}] [✅ SUCCESS] Notification processed successfully`);

            this.channel!.ack(msg);
          } catch (processingError) {
            console.error(
              `[${timestamp}] [❌ ERROR] Error processing message: ${processingError}`
            );
            console.error(`  Stack trace: ${(processingError as Error).stack}`);
            this.channel!.ack(msg);
          }
        }
      });

      this.connection.on("close", () => {
        console.error("RabbitMQ connection closed");
      });

      this.connection.on("error", (err: any) => {
        console.error("RabbitMQ connection error:", err);
      });

    } catch (error) {
      console.error("Error setting up RabbitMQ consumer:", error);
      throw error;
    }
  }

  async close(): Promise<void> {
    try {
      if (this.channel) {
        await this.channel.close();
        this.channel = null;
      }
      if (this.connection) {
        await this.connection.close();
        this.connection = null;
      }
    } catch (error) {
      console.error("Error closing RabbitMQ connection:", error);
      throw error;
    }
  }
}