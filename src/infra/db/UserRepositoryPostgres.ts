import { UserRepository } from "../../domain/ports.js";
import { User } from "../../domain/models.js";
import { getPostgresPool } from "./postgresClient.js";

export class UserRepositoryPostgres implements UserRepository {
  async findById(userId: string): Promise<User | null> {
    const pool = getPostgresPool();

    try {
      const result = await pool.query(
        `SELECT
          id,
          username,
          email,
          webpush_endpoint,
          webpush_p256dh,
          webpush_auth
         FROM users
         WHERE id = $1`,
        [userId]
      );

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];
      return {
        id: row.id,
        username: row.username,
        email: row.email,
        webpushEndpoint: row.webpush_endpoint,
        webpushP256dh: row.webpush_p256dh,
        webpushAuth: row.webpush_auth,
      };
    } catch (error) {
      console.error(`Error finding user by ID ${userId}:`, error);
      throw error;
    }
  }

  async updateWebPushSubscription(
    userId: string,
    endpoint: string,
    p256dh: string,
    auth: string
  ): Promise<void> {
    const pool = getPostgresPool();

    try {
      await pool.query(
        `UPDATE users
         SET
           webpush_endpoint = $1,
           webpush_p256dh = $2,
           webpush_auth = $3,
           updated_at = NOW()
         WHERE id = $4`,
        [endpoint, p256dh, auth, userId]
      );
    } catch (error) {
      console.error(`Error updating web push subscription for user ${userId}:`, error);
      throw error;
    }
  }
}