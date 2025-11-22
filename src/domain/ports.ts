import { User, Room, RoomAction, RoomMemberNotification } from "./models.js";

export interface UserRepository {
  findById(userId: string): Promise<User | null>;
  updateWebPushSubscription(
    userId: string,
    endpoint: string,
    p256dh: string,
    auth: string
  ): Promise<void>;
}

export interface RoomRepository {
  findById(roomId: string): Promise<Room | null>;
}

export interface RoomMembersRepository {
  findMembersExcept(
    roomId: string,
    excludeUserId: string
  ): Promise<User[]>;
}

export interface EmailNotifier {
  sendRoomActionEmail(
    recipient: User,
    room: Room,
    actor: User,
    action: RoomAction
  ): Promise<void>;
}

export interface WebPushNotifier {
  sendRoomActionPush(
    recipient: User,
    room: Room,
    actor: User,
    action: RoomAction
  ): Promise<void>;
}

export interface RoomMemberNotificationConsumer {
  onNotification(
    handler: (notificationJson: unknown) => Promise<void>
  ): Promise<void>;
}