// Video file storage utilities
// Handle saving videos to device document directory (cross-platform)

import { Paths, File, Directory } from 'expo-file-system';
import { Video } from 'expo-av';

// Folder name where we'll store all videos
const VIDEOS_FOLDER = 'order_videos';

/**
 * Get the Directory object for the videos folder in the app's document directory
 * This works on both iOS and Android
 * 
 * iOS: /var/mobile/Containers/Data/Application/[APP_ID]/Documents/order_videos/
 * Android: /data/user/0/[PACKAGE_NAME]/files/order_videos/
 */
export function getVideosDirectory(): Directory {
  return new Directory(Paths.document, VIDEOS_FOLDER);
}

/**
 * Get the videos directory as a string URI
 */
export function getVideosDirectoryUri(): string {
  return getVideosDirectory().uri;
}

/**
 * Ensure the videos folder exists, create it if it doesn't
 * This should be called once when the app starts
 */
export async function ensureVideosDirectoryExists(): Promise<void> {
  try {
    const videosDir = getVideosDirectory();
    
    // Check if directory exists, create if it doesn't
    if (!videosDir.exists) {
      // Create the directory with intermediate directories
      videosDir.create({ intermediates: true, idempotent: true });
      console.log('Created videos directory:', videosDir.uri);
    }
  } catch (error) {
    console.error('Error ensuring videos directory exists:', error);
    throw error;
  }
}

/**
 * Generate a unique filename for a video based on order ID
 * Format: ORDER_ID_TIMESTAMP.mp4
 * Example: ORDER123_1704067200000.mp4
 */
export function generateVideoFileName(orderId: string): string {
  // Sanitize order ID (remove invalid filename characters)
  const sanitizedOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const timestamp = Date.now();
  return `${sanitizedOrderId}_${timestamp}.mp4`;
}

/**
 * Get the full file path for a video file
 */
export function getVideoFilePath(fileName: string): string {
  const videoFile = new File(getVideosDirectory(), fileName);
  return videoFile.uri;
}

/**
 * Save a video file from the camera recording location to our videos folder
 * 
 * @param sourceUri - The URI of the video file from camera recording
 * @param orderId - The order ID to associate with this video
 * @returns The saved file path, or null if failed
 */
export async function saveVideoFile(
  sourceUri: string,
  orderId: string
): Promise<{ success: boolean; filePath: string | null; error?: string }> {
  try {
    // Step 1: Ensure videos directory exists
    await ensureVideosDirectoryExists();
    
    // Step 2: Generate filename
    const fileName = generateVideoFileName(orderId);
    const destinationPath = getVideoFilePath(fileName);
    
    // Step 3: Check if we're replacing an existing video for this order
    // (We'll handle this in the calling code by checking the database first)
    
    // Step 4: Move the video file from camera location to our videos folder
    // Using move (not copy) because camera creates a temp file
    const sourceFile = new File(sourceUri);
    const destFile = new File(destinationPath);
    sourceFile.move(destFile);
    
    console.log(`Video saved: ${destinationPath}`);
    
    return {
      success: true,
      filePath: destinationPath,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error saving video file:', error);
    return {
      success: false,
      filePath: null,
      error: errorMessage,
    };
  }
}

/**
 * Check if a video file exists at the given path
 */
export async function videoFileExists(filePath: string): Promise<boolean> {
  try {
    const videoFile = new File(filePath);
    return videoFile.exists;
  } catch (error) {
    console.error('Error checking if video file exists:', error);
    return false;
  }
}

/**
 * Get video file size in bytes
 * @param filePath - Path to the video file
 * @returns File size in bytes, or 0 if unable to get
 */
export async function getVideoFileSize(filePath: string): Promise<number> {
  try {
    const videoFile = new File(filePath);
    if (videoFile.exists) {
      const fileInfo = videoFile.info();
      if (fileInfo.exists && fileInfo.size !== null && fileInfo.size !== undefined) {
        return fileInfo.size;
      }
    }
    return 0;
  } catch (error) {
    console.warn('Could not get file size for', filePath, error);
    return 0;
  }
}

/**
 * Format bytes to human-readable format
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(decimals)) + ' ' + sizes[i];
}

/**
 * Get video duration in milliseconds
 * Note: Getting video duration without rendering requires native APIs
 * For now, we'll return null and show "--:--" in UI
 * Duration can be calculated when video is played/loaded in SearchScreen
 * @param videoUri - URI of the video file
 * @returns Duration in milliseconds, or null if unable to get
 */
export async function getVideoDuration(videoUri: string): Promise<number | null> {
  // The Video constructor approach doesn't work reliably in expo-av
  // Video duration requires the Video component to be rendered or native APIs
  // For now, we'll return null - duration can be shown when video is actually played
  // This is a known limitation and duration will show as "--:--" in lists
  return null;
}

/**
 * Format duration in milliseconds to human-readable format (MM:SS)
 */
export function formatDuration(milliseconds: number | null): string {
  if (milliseconds === null || milliseconds === undefined || isNaN(milliseconds)) {
    return '--:--';
  }
  
  const totalSeconds = Math.floor(milliseconds / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Delete a video file from storage
 * 
 * @param filePath - Full path to the video file
 * @returns Success status
 */
export async function deleteVideoFile(
  filePath: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const videoFile = new File(filePath);
    
    if (videoFile.exists) {
      videoFile.delete();
      console.log(`Video file deleted: ${filePath}`);
      return { success: true };
    } else {
      // File doesn't exist, but that's okay (idempotent)
      return { success: true };
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error deleting video file:', error);
    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Delete old video file when replacing with a new one
 * This is a helper function that combines checking and deleting
 * 
 * @param oldVideoPath - Path to the old video file (from database)
 */
export async function deleteOldVideoIfExists(
  oldVideoPath: string | null
): Promise<void> {
  if (!oldVideoPath) {
    return; // No old video to delete
  }
  
  const exists = await videoFileExists(oldVideoPath);
  if (exists) {
    await deleteVideoFile(oldVideoPath);
  }
}

/**
 * Get the file URI format that expo-av can use for playback
 * On some platforms, we might need to convert the path
 * For now, the file path should work directly with expo-av
 */
export function getVideoUriForPlayback(filePath: string): string {
  // expo-av can use file:// URIs directly
  // If the path doesn't start with file://, add it
  if (filePath.startsWith('file://')) {
    return filePath;
  }
  return `file://${filePath}`;
}

/**
 * Get storage statistics (for debugging/monitoring)
 * Returns total size of videos folder
 */
export async function getStorageInfo(): Promise<{
  totalSize: number;
  fileCount: number;
}> {
  try {
    const videosDir = getVideosDirectory();
    
    if (!videosDir.exists) {
      return { totalSize: 0, fileCount: 0 };
    }
    
    // List all files in the directory
    const items = videosDir.list();
    const videoFiles = items.filter((item) => item instanceof File) as File[];
    
    // Calculate total size
    let totalSize = 0;
    for (const file of videoFiles) {
      try {
        const fileInfo = file.info();
        if (fileInfo.exists && fileInfo.size !== null && fileInfo.size !== undefined) {
          totalSize += fileInfo.size;
        }
      } catch (error) {
        // Skip files that can't be read
        console.warn('Could not get info for file:', file.uri);
      }
    }
    
    return {
      totalSize,
      fileCount: videoFiles.length,
    };
  } catch (error) {
    console.error('Error getting storage info:', error);
    return { totalSize: 0, fileCount: 0 };
  }
}
