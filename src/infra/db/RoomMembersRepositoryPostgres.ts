import { RoomMembersRepository } from "../../domain/ports.js";
import { User } from "../../domain/models.js";
import { getPostgresPool } from "./postgresClient.js";

export class RoomMembersRepositoryPostgres implements RoomMembersRepository {
  async findMembersExcept(
    roomId: string,
    excludeUserId: string
  ): Promise<User[]> {
    const pool = getPostgresPool();

    try {
      const result = await pool.query(
        `SELECT
          u.id,
          u.username,
          u.email,
          u.webpush_endpoint,
          u.webpush_p256dh,
          u.webpush_auth
         FROM room_members rm
         JOIN users u ON u.id = rm.user_id
         WHERE rm.room_id = $1
           AND rm.user_id <> $2`,
        [roomId, excludeUserId]
      );

      return result.rows.map((row) => ({
        id: row.id,
        username: row.username,
        email: row.email,
        webpushEndpoint: row.webpush_endpoint,
        webpushP256dh: row.webpush_p256dh,
        webpushAuth: row.webpush_auth,
      }));
    } catch (error) {
      console.error(
        `Error finding members for room ${roomId} excluding user ${excludeUserId}:`,
        error
      );
      throw error;
    }
  }
}