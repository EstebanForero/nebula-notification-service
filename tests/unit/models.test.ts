import { describe, test, expect } from "bun:test";
import {
  RoomAction,
  mapDtoToRoomMemberNotification,
  getActionDisplayText,
  RoomMemberNotificationDto,
} from "../../src/domain/models";

describe("Domain Models", () => {
  describe("mapDtoToRoomMemberNotification", () => {
    test("should map valid 'joinedroom' DTO to domain model", () => {
      const dto: RoomMemberNotificationDto = {
        user_id: "550e8400-e29b-41d4-a716-446655440000",
        room_id: "550e8400-e29b-41d4-a716-446655440001",
        action: "joinedroom",
      };

      const result = mapDtoToRoomMemberNotification(dto);

      expect(result).not.toBeNull();
      expect(result?.userId).toBe(dto.user_id);
      expect(result?.roomId).toBe(dto.room_id);
      expect(result?.action).toBe(RoomAction.JoinedRoom);
    });

    test("should map valid 'leftroom' DTO to domain model", () => {
      const dto: RoomMemberNotificationDto = {
        user_id: "550e8400-e29b-41d4-a716-446655440000",
        room_id: "550e8400-e29b-41d4-a716-446655440001",
        action: "leftroom",
      };

      const result = mapDtoToRoomMemberNotification(dto);

      expect(result).not.toBeNull();
      expect(result?.userId).toBe(dto.user_id);
      expect(result?.roomId).toBe(dto.room_id);
      expect(result?.action).toBe(RoomAction.LeftRoom);
    });

    test("should return null for invalid UUID format", () => {
      const dto: RoomMemberNotificationDto = {
        user_id: "invalid-uuid",
        room_id: "550e8400-e29b-41d4-a716-446655440001",
        action: "joinedroom",
      };

      const result = mapDtoToRoomMemberNotification(dto);

      expect(result).toBeNull();
    });

    test("should return null for invalid room UUID format", () => {
      const dto: RoomMemberNotificationDto = {
        user_id: "550e8400-e29b-41d4-a716-446655440000",
        room_id: "invalid-uuid",
        action: "joinedroom",
      };

      const result = mapDtoToRoomMemberNotification(dto);

      expect(result).toBeNull();
    });

    test("should return null for invalid action", () => {
      const dto: RoomMemberNotificationDto = {
        user_id: "550e8400-e29b-41d4-a716-446655440000",
        room_id: "550e8400-e29b-41d4-a716-446655440001",
        action: "invalidaction" as any,
      };

      const result = mapDtoToRoomMemberNotification(dto);

      expect(result).toBeNull();
    });

    test("should handle malformed DTO gracefully", () => {
      const malformedDto = {
        user_id: "550e8400-e29b-41d4-a716-446655440000",
        // missing room_id
        action: "joinedroom",
      } as any;

      const result = mapDtoToRoomMemberNotification(malformedDto);

      expect(result).toBeNull();
    });
  });

  describe("getActionDisplayText", () => {
    test("should return 'joined' for JoinedRoom action", () => {
      const result = getActionDisplayText(RoomAction.JoinedRoom);
      expect(result).toBe("joined");
    });

    test("should return 'left' for LeftRoom action", () => {
      const result = getActionDisplayText(RoomAction.LeftRoom);
      expect(result).toBe("left");
    });

    test("should return 'unknown action' for invalid action", () => {
      const result = getActionDisplayText("INVALID_ACTION" as RoomAction);
      expect(result).toBe("unknown action");
    });
  });
});