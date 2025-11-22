import {
  RoomMemberNotification,
  RoomAction,
} from "../models.js";
import {
  UserRepository,
  RoomRepository,
  RoomMembersRepository,
  EmailNotifier,
  WebPushNotifier,
} from "../ports.js";

export class HandleRoomMemberNotificationUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly roomRepo: RoomRepository,
    private readonly roomMembersRepo: RoomMembersRepository,
    private readonly emailNotifier: EmailNotifier,
    private readonly webPushNotifier: WebPushNotifier
  ) {}

  async execute(notification: RoomMemberNotification): Promise<void> {
    const startTime = new Date();
    const timestamp = startTime.toISOString();

    try {
      console.log(`[${timestamp}] [🔔 NOTIFICATION] Processing room member notification:`);
      console.log(`  - User ID: ${notification.userId}`);
      console.log(`  - Room ID: ${notification.roomId}`);
      console.log(`  - Action: ${notification.action}`);

      console.log(`[${timestamp}] [👤 USER] Looking up actor user: ${notification.userId}...`);
      const actor = await this.userRepo.findById(notification.userId);
      if (!actor) {
        console.error(`[${timestamp}] [❌ ERROR] Actor user not found: ${notification.userId}`);
        return;
      }
      console.log(`[${timestamp}] [✅ SUCCESS] Found actor: ${actor.username} (${actor.email})`);

      console.log(`[${timestamp}] [🏠 ROOM] Looking up room: ${notification.roomId}...`);
      const room = await this.roomRepo.findById(notification.roomId);
      if (!room) {
        console.error(`[${timestamp}] [❌ ERROR] Room not found: ${notification.roomId}`);
        return;
      }
      console.log(`[${timestamp}] [✅ SUCCESS] Found room: ${room.name}`);

      console.log(`[${timestamp}] [👥 MEMBERS] Finding room members (excluding actor)...`);
      const recipients = await this.roomMembersRepo.findMembersExcept(
        notification.roomId,
        notification.userId
      );

      console.log(`[${timestamp}] [📊 SUMMARY] ${actor.username} ${notification.action} room "${room.name}" - ${recipients.length} recipients to notify`);

      if (recipients.length === 0) {
        console.log(`[${timestamp}] [ℹ️ INFO] No other members to notify in this room`);
        return;
      }

      console.log(`[${timestamp}] [📤 SENDING] Dispatching notifications to recipients...`);
      let emailCount = 0;
      let webPushCount = 0;

      const notificationPromises = recipients.map(async (recipient) => {
        const recipientStart = new Date();
        try {
          console.log(`[${recipientStart.toISOString()}] [🎯 TARGET] Notifying: ${recipient.username} (${recipient.email})`);

          let notificationTypes = [];

          if (recipient.email) {
            console.log(`  - Sending email...`);
            await this.emailNotifier.sendRoomActionEmail(
              recipient,
              room,
              actor,
              notification.action
            );
            emailCount++;
            notificationTypes.push("email");
          } else {
            console.log(`  - ⚠️ No email address for user`);
          }

          if (
            recipient.webpushEndpoint &&
            recipient.webpushP256dh &&
            recipient.webpushAuth
          ) {
            console.log(`  - Sending web push...`);
            await this.webPushNotifier.sendRoomActionPush(
              recipient,
              room,
              actor,
              notification.action
            );
            webPushCount++;
            notificationTypes.push("web push");
          } else {
            console.log(`  - ⚠️ No web push subscription for user`);
          }

          const recipientEnd = new Date();
          const processingTime = recipientEnd.getTime() - recipientStart.getTime();
          console.log(`  - ✅ Notifications sent (${notificationTypes.join(", ")}) in ${processingTime}ms`);
        } catch (error) {
          console.error(
            `[${new Date().toISOString()}] [❌ ERROR] Failed to send notifications to user ${recipient.username}:`,
            error
          );
        }
      });

      const results = await Promise.allSettled(notificationPromises);

      const endTime = new Date();
      const totalProcessingTime = endTime.getTime() - startTime.getTime();
      const successCount = results.filter(r => r.status === 'fulfilled').length;

      console.log(`[${endTime.toISOString()}] [📈 COMPLETE] Notification processing finished:`);
      console.log(`  - Total time: ${totalProcessingTime}ms`);
      console.log(`  - Recipients processed: ${successCount}/${recipients.length}`);
      console.log(`  - Email notifications: ${emailCount}`);
      console.log(`  - Web push notifications: ${webPushCount}`);
      console.log(`  - Action: ${actor.username} ${notification.action} "${room.name}"`);

    } catch (error) {
      const errorTime = new Date().toISOString();
      console.error(
        `[${errorTime}] [💥 CRITICAL] Error processing room member notification: ${notification.userId} - ${notification.roomId} - ${notification.action}`,
        error
      );
    }
  }
}