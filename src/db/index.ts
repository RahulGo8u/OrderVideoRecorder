// Database setup and operations
// SQLite database for storing Order ID → video file path mappings

import * as SQLite from 'expo-sqlite';

const DB_NAME = 'ordervideorecorder.db';
const TABLE_NAME = 'order_videos';

// Database instance (singleton pattern)
let db: SQLite.SQLiteDatabase | null = null;

/**
 * Initialize the database connection and create tables if they don't exist
 */
export async function initDatabase(): Promise<void> {
  try {
    if (db) {
      // Database already initialized
      return;
    }
    
    db = await SQLite.openDatabaseAsync(DB_NAME);
    
    if (!db) {
      throw new Error('Failed to open database');
    }
    
    // Create the order_videos table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
        order_id TEXT PRIMARY KEY NOT NULL,
        video_path TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    db = null; // Reset on error
    throw error;
  }
}

/**
 * Get the database instance (initializes if needed)
 */
async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    await initDatabase();
  }
  if (!db) {
    throw new Error('Failed to initialize database');
  }
  return db;
}

/**
 * Check if an order exists in the database
 */
export async function orderExists(orderId: string): Promise<boolean> {
  try {
    const database = await getDatabase();
    const result = await database.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM ${TABLE_NAME} WHERE order_id = ?`,
      [orderId]
    );
    return (result?.count ?? 0) > 0;
  } catch (error) {
    console.error('Error checking if order exists:', error);
    return false;
  }
}

/**
 * Get video path for a specific order ID
 * Returns null if order doesn't exist
 */
export async function getVideoPath(orderId: string): Promise<string | null> {
  try {
    const database = await getDatabase();
    const result = await database.getFirstAsync<{ video_path: string }>(
      `SELECT video_path FROM ${TABLE_NAME} WHERE order_id = ?`,
      [orderId]
    );
    return result?.video_path ?? null;
  } catch (error) {
    console.error('Error getting video path:', error);
    return null;
  }
}

/**
 * Save or update an order video mapping
 * If order exists, it will be updated (replaced)
 * If order doesn't exist, it will be inserted
 */
export async function saveOrderVideo(
  orderId: string,
  videoPath: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const database = await getDatabase();
    const now = Date.now();
    const exists = await orderExists(orderId);

    if (exists) {
      // Update existing order
      await database.runAsync(
        `UPDATE ${TABLE_NAME} 
         SET video_path = ?, updated_at = ? 
         WHERE order_id = ?`,
        [videoPath, now, orderId]
      );
      console.log(`Updated video for order: ${orderId}`);
    } else {
      // Insert new order
      await database.runAsync(
        `INSERT INTO ${TABLE_NAME} (order_id, video_path, created_at, updated_at)
         VALUES (?, ?, ?, ?)`,
        [orderId, videoPath, now, now]
      );
      console.log(`Saved new video for order: ${orderId}`);
    }

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error saving order video:', error);
    return { success: false, error: errorMessage };
  }
}

/**
 * Get all orders (for future use, like listing all orders)
 */
export async function getAllOrders(): Promise<Array<{ orderId: string; videoPath: string; createdAt: number; updatedAt: number }>> {
  try {
    const database = await getDatabase();
    const result = await database.getAllAsync<{
      order_id: string;
      video_path: string;
      created_at: number;
      updated_at: number;
    }>(
      `SELECT order_id, video_path, created_at, updated_at 
       FROM ${TABLE_NAME} 
       ORDER BY updated_at DESC`
    );

    return result.map((row) => ({
      orderId: row.order_id,
      videoPath: row.video_path,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  } catch (error) {
    console.error('Error getting all orders:', error);
    return [];
  }
}

/**
 * Delete an order and its video mapping
 * Note: This only deletes the database record, not the actual video file
 */
export async function deleteOrder(orderId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const database = await getDatabase();
    await database.runAsync(
      `DELETE FROM ${TABLE_NAME} WHERE order_id = ?`,
      [orderId]
    );
    console.log(`Deleted order: ${orderId}`);
    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error deleting order:', error);
    return { success: false, error: errorMessage };
  }
}
