import { WebPushNotifier } from "../../domain/ports.js";
import { User, Room, RoomAction } from "../../domain/models.js";
import { getActionDisplayText } from "../../domain/models.js";
import webpush from "web-push";
import { appConfig } from "../../config/index.js";

export class WebPushNotifierImpl implements WebPushNotifier {
  constructor() {
    webpush.setVapidDetails(
      appConfig.webpush.vapidSubject,
      appConfig.webpush.vapidPublicKey,
      appConfig.webpush.vapidPrivateKey
    );
  }

  async sendRoomActionPush(
    recipient: User,
    room: Room,
    actor: User,
    action: RoomAction
  ): Promise<void> {
    try {
      if (!recipient.webpushEndpoint || !recipient.webpushP256dh || !recipient.webpushAuth) {
        console.log(`User ${recipient.id} does not have web push subscription, skipping`);
        return;
      }

      const actionText = getActionDisplayText(action);

      const payload = {
        title: "Room Update",
        body: `${actor.username} ${actionText} ${room.name}`,
        roomId: room.id,
        actorUsername: actor.username,
        action: actionText,
        icon: "/icon-192x192.png",
        badge: "/badge-72x72.png",
        data: {
          url: `https://app.example.com/rooms/${room.id}`,
        },
      };

      const subscription = {
        endpoint: recipient.webpushEndpoint,
        keys: {
          p256dh: recipient.webpushP256dh,
          auth: recipient.webpushAuth,
        },
      };

      await webpush.sendNotification(
        subscription,
        JSON.stringify(payload)
      );

      console.log(`Web push sent successfully to user ${recipient.id} for ${action} in room ${room.name}`);
    } catch (error: any) {
      if (error.statusCode === 410) {
        console.log(`Web push subscription for user ${recipient.id} is no longer valid (410 Gone)`);
      } else {
        console.error(`Failed to send web push to user ${recipient.id}:`, error);
      }
    }
  }
}