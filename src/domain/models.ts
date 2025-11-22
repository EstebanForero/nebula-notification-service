export enum RoomAction {
  JoinedRoom = "JOINED_ROOM",
  LeftRoom = "LEFT_ROOM",
}

export interface RoomMemberNotification {
  userId: string;
  roomId: string;
  action: RoomAction;
}

export interface User {
  id: string;
  username: string;
  email: string;
  webpushEndpoint?: string | null;
  webpushP256dh?: string | null;
  webpushAuth?: string | null;
}

export interface Room {
  id: string;
  name: string;
}

export interface RoomMemberNotificationDto {
  user_id: string;
  room_id: string;
  action: "joinedroom" | "leftroom";
}

export interface WebPushSubscriptionDto {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface RegisterWebPushSubscriptionCommand {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export function mapDtoToRoomMemberNotification(
  dto: RoomMemberNotificationDto
): RoomMemberNotification | null {
  try {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(dto.user_id) || !uuidRegex.test(dto.room_id)) {
      return null;
    }

    let action: RoomAction;
    switch (dto.action) {
      case "joinedroom":
        action = RoomAction.JoinedRoom;
        break;
      case "leftroom":
        action = RoomAction.LeftRoom;
        break;
      default:
        return null;
    }

    return {
      userId: dto.user_id,
      roomId: dto.room_id,
      action,
    };
  } catch (error) {
    return null;
  }
}

export function getActionDisplayText(action: RoomAction): string {
  switch (action) {
    case RoomAction.JoinedRoom:
      return "joined";
    case RoomAction.LeftRoom:
      return "left";
    default:
      return "unknown action";
  }
}