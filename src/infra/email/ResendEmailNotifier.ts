import { EmailNotifier } from "../../domain/ports.js";
import { User, Room, RoomAction } from "../../domain/models.js";
import { getActionDisplayText } from "../../domain/models.js";
import { Resend } from "resend";
import { appConfig } from "../../config/index.js";

export class ResendEmailNotifier implements EmailNotifier {
  private resend: Resend;

  constructor() {
    this.resend = new Resend(appConfig.email.resendApiKey);
  }

  async sendRoomActionEmail(
    recipient: User,
    room: Room,
    actor: User,
    action: RoomAction
  ): Promise<void> {
    try {
      const actionText = getActionDisplayText(action);
      const subject = `[Room] ${actor.username} ${actionText} ${room.name}`;

      const htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Room Update</h2>
          <p>Hello <strong>${recipient.username}</strong>,</p>
          <p>
            <strong>${actor.username}</strong> has ${actionText} the room
            <strong>${room.name}</strong>.
          </p>
          <div style="margin: 20px 0; padding: 15px; background-color: #f5f5f5; border-radius: 5px;">
            <p style="margin: 0; color: #666;">
              <em>This is an automated notification from the Nebula chat system.</em>
            </p>
          </div>
          <a href="https://app.example.com/rooms/${room.id}"
             style="display: inline-block; padding: 10px 20px; background-color: #007bff;
                    color: white; text-decoration: none; border-radius: 5px; margin-top: 10px;">
            View Room
          </a>
        </div>
      `;

      await this.resend.emails.send({
        from: appConfig.email.fromEmail,
        to: [recipient.email],
        subject,
        html: htmlBody,
      });

      console.log(`Email sent successfully to ${recipient.email} for ${action} in room ${room.name}`);
    } catch (error) {
      console.error(`Failed to send email to ${recipient.email}:`, error);
      throw error;
    }
  }
}