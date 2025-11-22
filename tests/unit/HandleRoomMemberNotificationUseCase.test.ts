import { describe, test, expect, mock, beforeEach } from "bun:test";
import { HandleRoomMemberNotificationUseCase } from "../../src/domain/usecases/HandleRoomMemberNotification";
import {
  UserRepository,
  RoomRepository,
  RoomMembersRepository,
  EmailNotifier,
  WebPushNotifier,
} from "../../src/domain/ports";
import { RoomMemberNotification, User, Room, RoomAction } from "../../src/domain/models";

describe("HandleRoomMemberNotificationUseCase", () => {
  let mockUserRepo: UserRepository;
  let mockRoomRepo: RoomRepository;
  let mockRoomMembersRepo: RoomMembersRepository;
  let mockEmailNotifier: EmailNotifier;
  let mockWebPushNotifier: WebPushNotifier;
  let useCase: HandleRoomMemberNotificationUseCase;

  beforeEach(() => {
    // Create mock dependencies
    mockUserRepo = {
      findById: mock(),
      updateWebPushSubscription: mock(),
    } as UserRepository;

    mockRoomRepo = {
      findById: mock(),
    } as RoomRepository;

    mockRoomMembersRepo = {
      findMembersExcept: mock(),
    } as RoomMembersRepository;

    mockEmailNotifier = {
      sendRoomActionEmail: mock(),
    } as EmailNotifier;

    mockWebPushNotifier = {
      sendRoomActionPush: mock(),
    } as WebPushNotifier;

    useCase = new HandleRoomMemberNotificationUseCase(
      mockUserRepo,
      mockRoomRepo,
      mockRoomMembersRepo,
      mockEmailNotifier,
      mockWebPushNotifier
    );
  });

  test("should send notifications to all room members when actor joins room", async () => {
    // Arrange
    const actorId = "550e8400-e29b-41d4-a716-446655440000";
    const roomId = "550e8400-e29b-41d4-a716-446655440001";
    const recipient1Id = "550e8400-e29b-41d4-a716-446655440002";
    const recipient2Id = "550e8400-e29b-41d4-a716-446655440003";

    const notification: RoomMemberNotification = {
      userId: actorId,
      roomId,
      action: RoomAction.JoinedRoom,
    };

    const actor: User = {
      id: actorId,
      username: "actorUser",
      email: "actor@example.com",
    };

    const room: Room = {
      id: roomId,
      name: "Test Room",
    };

    const recipient1: User = {
      id: recipient1Id,
      username: "recipient1",
      email: "recipient1@example.com",
      webpushEndpoint: "https://push1.example.com",
      webpushP256dh: "p256dh1",
      webpushAuth: "auth1",
    };

    const recipient2: User = {
      id: recipient2Id,
      username: "recipient2",
      email: "recipient2@example.com",
      // No web push subscription for recipient2
    };

    const recipients = [recipient1, recipient2];

    // Mock repository calls
    (mockUserRepo.findById as any).mockResolvedValue(actor);
    (mockRoomRepo.findById as any).mockResolvedValue(room);
    (mockRoomMembersRepo.findMembersExcept as any).mockResolvedValue(recipients);

    // Mock notifier calls (return resolved promises)
    (mockEmailNotifier.sendRoomActionEmail as any).mockResolvedValue(undefined);
    (mockWebPushNotifier.sendRoomActionPush as any).mockResolvedValue(undefined);

    // Act
    await useCase.execute(notification);

    // Assert
    expect(mockUserRepo.findById).toHaveBeenCalledWith(actorId);
    expect(mockRoomRepo.findById).toHaveBeenCalledWith(roomId);
    expect(mockRoomMembersRepo.findMembersExcept).toHaveBeenCalledWith(roomId, actorId);

    // Both recipients should receive email notifications
    expect(mockEmailNotifier.sendRoomActionEmail).toHaveBeenCalledTimes(2);
    expect(mockEmailNotifier.sendRoomActionEmail).toHaveBeenCalledWith(
      recipient1,
      room,
      actor,
      RoomAction.JoinedRoom
    );
    expect(mockEmailNotifier.sendRoomActionEmail).toHaveBeenCalledWith(
      recipient2,
      room,
      actor,
      RoomAction.JoinedRoom
    );

    // Only recipient1 should receive web push (has subscription)
    expect(mockWebPushNotifier.sendRoomActionPush).toHaveBeenCalledTimes(1);
    expect(mockWebPushNotifier.sendRoomActionPush).toHaveBeenCalledWith(
      recipient1,
      room,
      actor,
      RoomAction.JoinedRoom
    );
  });

  test("should handle notification when actor leaves room", async () => {
    // Arrange
    const actorId = "550e8400-e29b-41d4-a716-446655440000";
    const roomId = "550e8400-e29b-41d4-a716-446655440001";
    const recipientId = "550e8400-e29b-41d4-a716-446655440002";

    const notification: RoomMemberNotification = {
      userId: actorId,
      roomId,
      action: RoomAction.LeftRoom,
    };

    const actor: User = {
      id: actorId,
      username: "actorUser",
      email: "actor@example.com",
    };

    const room: Room = {
      id: roomId,
      name: "Test Room",
    };

    const recipient: User = {
      id: recipientId,
      username: "recipient",
      email: "recipient@example.com",
    };

    // Mock repository calls
    (mockUserRepo.findById as any).mockResolvedValue(actor);
    (mockRoomRepo.findById as any).mockResolvedValue(room);
    (mockRoomMembersRepo.findMembersExcept as any).mockResolvedValue([recipient]);

    // Mock notifier calls
    (mockEmailNotifier.sendRoomActionEmail as any).mockResolvedValue(undefined);
    (mockWebPushNotifier.sendRoomActionPush as any).mockResolvedValue(undefined);

    // Act
    await useCase.execute(notification);

    // Assert
    expect(mockEmailNotifier.sendRoomActionEmail).toHaveBeenCalledWith(
      recipient,
      room,
      actor,
      RoomAction.LeftRoom
    );
  });

  test("should handle missing actor gracefully", async () => {
    // Arrange
    const actorId = "550e8400-e29b-41d4-a716-446655440000";
    const roomId = "550e8400-e29b-41d4-a716-446655440001";

    const notification: RoomMemberNotification = {
      userId: actorId,
      roomId,
      action: RoomAction.JoinedRoom,
    };

    // Mock actor not found
    (mockUserRepo.findById as any).mockResolvedValue(null);

    // Act
    await useCase.execute(notification);

    // Assert
    expect(mockUserRepo.findById).toHaveBeenCalledWith(actorId);
    expect(mockRoomRepo.findById).not.toHaveBeenCalled();
    expect(mockRoomMembersRepo.findMembersExcept).not.toHaveBeenCalled();
    expect(mockEmailNotifier.sendRoomActionEmail).not.toHaveBeenCalled();
    expect(mockWebPushNotifier.sendRoomActionPush).not.toHaveBeenCalled();
  });

  test("should handle missing room gracefully", async () => {
    // Arrange
    const actorId = "550e8400-e29b-41d4-a716-446655440000";
    const roomId = "550e8400-e29b-41d4-a716-446655440001";

    const notification: RoomMemberNotification = {
      userId: actorId,
      roomId,
      action: RoomAction.JoinedRoom,
    };

    const actor: User = {
      id: actorId,
      username: "actorUser",
      email: "actor@example.com",
    };

    // Mock actor found but room not found
    (mockUserRepo.findById as any).mockResolvedValue(actor);
    (mockRoomRepo.findById as any).mockResolvedValue(null);

    // Act
    await useCase.execute(notification);

    // Assert
    expect(mockUserRepo.findById).toHaveBeenCalledWith(actorId);
    expect(mockRoomRepo.findById).toHaveBeenCalledWith(roomId);
    expect(mockRoomMembersRepo.findMembersExcept).not.toHaveBeenCalled();
    expect(mockEmailNotifier.sendRoomActionEmail).not.toHaveBeenCalled();
    expect(mockWebPushNotifier.sendRoomActionPush).not.toHaveBeenCalled();
  });

  test("should continue processing other recipients when one notification fails", async () => {
    // Arrange
    const actorId = "550e8400-e29b-41d4-a716-446655440000";
    const roomId = "550e8400-e29b-41d4-a716-446655440001";
    const recipient1Id = "550e8400-e29b-41d4-a716-446655440002";
    const recipient2Id = "550e8400-e29b-41d4-a716-446655440003";

    const notification: RoomMemberNotification = {
      userId: actorId,
      roomId,
      action: RoomAction.JoinedRoom,
    };

    const actor: User = {
      id: actorId,
      username: "actorUser",
      email: "actor@example.com",
    };

    const room: Room = {
      id: roomId,
      name: "Test Room",
    };

    const recipient1: User = {
      id: recipient1Id,
      username: "recipient1",
      email: "recipient1@example.com",
    };

    const recipient2: User = {
      id: recipient2Id,
      username: "recipient2",
      email: "recipient2@example.com",
    };

    const recipients = [recipient1, recipient2];

    // Mock repository calls
    (mockUserRepo.findById as any).mockResolvedValue(actor);
    (mockRoomRepo.findById as any).mockResolvedValue(room);
    (mockRoomMembersRepo.findMembersExcept as any).mockResolvedValue(recipients);

    // Mock email failure for first recipient, success for second
    (mockEmailNotifier.sendRoomActionEmail as any)
      .mockRejectedValueOnce(new Error("Email service down"))
      .mockResolvedValueOnce(undefined);

    // Act
    await useCase.execute(notification);

    // Assert - both should be attempted even though first fails
    expect(mockEmailNotifier.sendRoomActionEmail).toHaveBeenCalledTimes(2);
  });

  test("should handle empty recipients list", async () => {
    // Arrange
    const actorId = "550e8400-e29b-41d4-a716-446655440000";
    const roomId = "550e8400-e29b-41d4-a716-446655440001";

    const notification: RoomMemberNotification = {
      userId: actorId,
      roomId,
      action: RoomAction.JoinedRoom,
    };

    const actor: User = {
      id: actorId,
      username: "actorUser",
      email: "actor@example.com",
    };

    const room: Room = {
      id: roomId,
      name: "Test Room",
    };

    // Mock repository calls
    (mockUserRepo.findById as any).mockResolvedValue(actor);
    (mockRoomRepo.findById as any).mockResolvedValue(room);
    (mockRoomMembersRepo.findMembersExcept as any).mockResolvedValue([]); // Empty recipients

    // Act
    await useCase.execute(notification);

    // Assert
    expect(mockRoomMembersRepo.findMembersExcept).toHaveBeenCalledWith(roomId, actorId);
    expect(mockEmailNotifier.sendRoomActionEmail).not.toHaveBeenCalled();
    expect(mockWebPushNotifier.sendRoomActionPush).not.toHaveBeenCalled();
  });
});