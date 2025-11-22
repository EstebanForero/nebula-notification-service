import { UserRepository } from "../ports.js";
import { RegisterWebPushSubscriptionCommand } from "../models.js";

export class RegisterWebPushSubscriptionUseCase {
  constructor(private readonly userRepo: UserRepository) {}

  async execute(cmd: RegisterWebPushSubscriptionCommand): Promise<void> {
    try {
      const user = await this.userRepo.findById(cmd.userId);
      if (!user) {
        throw new Error(`User not found: ${cmd.userId}`);
      }

      await this.userRepo.updateWebPushSubscription(
        cmd.userId,
        cmd.endpoint,
        cmd.p256dh,
        cmd.auth
      );

      console.log(`Updated web push subscription for user: ${cmd.userId}`);
    } catch (error) {
      console.error(
        `Failed to register web push subscription for user ${cmd.userId}:`,
        error
      );
      throw error;
    }
  }
}