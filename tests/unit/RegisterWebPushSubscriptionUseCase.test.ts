import { describe, test, expect, mock, beforeEach } from "bun:test";
import { RegisterWebPushSubscriptionUseCase } from "../../src/domain/usecases/RegisterWebPushSubscription";
import { UserRepository } from "../../src/domain/ports";
import { User } from "../../src/domain/models";

describe("RegisterWebPushSubscriptionUseCase", () => {
  let mockUserRepository: UserRepository;
  let useCase: RegisterWebPushSubscriptionUseCase;

  beforeEach(() => {
    // Create mock repository with all required methods
    mockUserRepository = {
      findById: mock(),
      updateWebPushSubscription: mock(),
    } as UserRepository;

    useCase = new RegisterWebPushSubscriptionUseCase(mockUserRepository);
  });

  test("should successfully register web push subscription for existing user", async () => {
    // Arrange
    const userId = "550e8400-e29b-41d4-a716-446655440000";
    const mockUser: User = {
      id: userId,
      username: "testuser",
      email: "test@example.com",
    };

    const command = {
      userId,
      endpoint: "https://fcm.googleapis.com/fcm/send/test-endpoint",
      p256dh: "test-p256dh-key",
      auth: "test-auth-key",
    };

    // Mock the repository calls
    (mockUserRepository.findById as any).mockResolvedValue(mockUser);
    (mockUserRepository.updateWebPushSubscription as any).mockResolvedValue(undefined);

    // Act
    await useCase.execute(command);

    // Assert
    expect(mockUserRepository.findById).toHaveBeenCalledWith(userId);
    expect(mockUserRepository.updateWebPushSubscription).toHaveBeenCalledWith(
      userId,
      command.endpoint,
      command.p256dh,
      command.auth
    );
  });

  test("should throw error when user does not exist", async () => {
    // Arrange
    const userId = "550e8400-e29b-41d4-a716-446655440000";
    const command = {
      userId,
      endpoint: "https://fcm.googleapis.com/fcm/send/test-endpoint",
      p256dh: "test-p256dh-key",
      auth: "test-auth-key",
    };

    // Mock user not found
    (mockUserRepository.findById as any).mockResolvedValue(null);

    // Act & Assert
    await expect(useCase.execute(command)).rejects.toThrow("User not found");
    expect(mockUserRepository.findById).toHaveBeenCalledWith(userId);
    expect(mockUserRepository.updateWebPushSubscription).not.toHaveBeenCalled();
  });

  test("should propagate repository errors", async () => {
    // Arrange
    const userId = "550e8400-e29b-41d4-a716-446655440000";
    const mockUser: User = {
      id: userId,
      username: "testuser",
      email: "test@example.com",
    };

    const command = {
      userId,
      endpoint: "https://fcm.googleapis.com/fcm/send/test-endpoint",
      p256dh: "test-p256dh-key",
      auth: "test-auth-key",
    };

    const dbError = new Error("Database connection failed");

    (mockUserRepository.findById as any).mockResolvedValue(mockUser);
    (mockUserRepository.updateWebPushSubscription as any).mockRejectedValue(dbError);

    // Act & Assert
    await expect(useCase.execute(command)).rejects.toThrow("Database connection failed");
    expect(mockUserRepository.findById).toHaveBeenCalledWith(userId);
    expect(mockUserRepository.updateWebPushSubscription).toHaveBeenCalledWith(
      userId,
      command.endpoint,
      command.p256dh,
      command.auth
    );
  });
});