import { RoomRepository } from "../../domain/ports.js";
import { Room } from "../../domain/models.js";
import { getPostgresPool } from "./postgresClient.js";

export class RoomRepositoryPostgres implements RoomRepository {
  async findById(roomId: string): Promise<Room | null> {
    const pool = getPostgresPool();

    try {
      const result = await pool.query(
        `SELECT id, name
         FROM rooms
         WHERE id = $1`,
        [roomId]
      );

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];
      return {
        id: row.id,
        name: row.name,
      };
    } catch (error) {
      console.error(`Error finding room by ID ${roomId}:`, error);
      throw error;
    }
  }
}