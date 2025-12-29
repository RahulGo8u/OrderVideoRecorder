// Permission handling utilities
// Request camera and microphone permissions for both Android and iOS

import { Camera } from 'expo-camera';
import type { PermissionStatus, CameraPermissions } from '../types';

/**
 * Check current camera permission status (without requesting)
 * Useful to check if we already have permissions before recording
 */
export async function checkCameraPermissions(): Promise<CameraPermissions> {
  try {
    // Check camera permission status
    const cameraStatus = await Camera.getCameraPermissionsAsync();
    
    // Check microphone permission status
    const microphoneStatus = await Camera.getMicrophonePermissionsAsync();

    const result: CameraPermissions = {
      camera: {
        granted: cameraStatus.granted,
        canAskAgain: cameraStatus.canAskAgain ?? true,
        status: cameraStatus.status,
      },
      microphone: {
        granted: microphoneStatus.granted,
        canAskAgain: microphoneStatus.canAskAgain ?? true,
        status: microphoneStatus.status,
      },
      allGranted: cameraStatus.granted && microphoneStatus.granted,
    };

    return result;
  } catch (error) {
    console.error('Error checking camera permissions:', error);
    // Return denied status on error
    return {
      camera: { granted: false, canAskAgain: true, status: 'denied' },
      microphone: { granted: false, canAskAgain: true, status: 'denied' },
      allGranted: false,
    };
  }
}

/**
 * Request camera permission
 * Shows the system permission dialog to the user
 */
export async function requestCameraPermission(): Promise<PermissionStatus> {
  try {
    const result = await Camera.requestCameraPermissionsAsync();
    
    return {
      granted: result.granted,
      canAskAgain: result.canAskAgain ?? true,
      status: result.status,
    };
  } catch (error) {
    console.error('Error requesting camera permission:', error);
    return {
      granted: false,
      canAskAgain: true,
      status: 'denied',
    };
  }
}

/**
 * Request microphone permission
 * Shows the system permission dialog to the user
 */
export async function requestMicrophonePermission(): Promise<PermissionStatus> {
  try {
    const result = await Camera.requestMicrophonePermissionsAsync();
    
    return {
      granted: result.granted,
      canAskAgain: result.canAskAgain ?? true,
      status: result.status,
    };
  } catch (error) {
    console.error('Error requesting microphone permission:', error);
    return {
      granted: false,
      canAskAgain: true,
      status: 'denied',
    };
  }
}

/**
 * Request both camera and microphone permissions
 * This is the main function to use before recording video
 * 
 * @returns Object with permission status for both camera and microphone
 */
export async function requestCameraAndMicrophonePermissions(): Promise<CameraPermissions> {
  try {
    // Request both permissions (they can be requested in parallel)
    const [cameraResult, microphoneResult] = await Promise.all([
      Camera.requestCameraPermissionsAsync(),
      Camera.requestMicrophonePermissionsAsync(),
    ]);

    const result: CameraPermissions = {
      camera: {
        granted: cameraResult.granted,
        canAskAgain: cameraResult.canAskAgain ?? true,
        status: cameraResult.status,
      },
      microphone: {
        granted: microphoneResult.granted,
        canAskAgain: microphoneResult.canAskAgain ?? true,
        status: microphoneResult.status,
      },
      allGranted: cameraResult.granted && microphoneResult.granted,
    };

    return result;
  } catch (error) {
    console.error('Error requesting camera and microphone permissions:', error);
    // Return denied status on error
    return {
      camera: { granted: false, canAskAgain: true, status: 'denied' },
      microphone: { granted: false, canAskAgain: true, status: 'denied' },
      allGranted: false,
    };
  }
}

/**
 * Get a user-friendly error message based on permission status
 * Useful for showing alerts to users when permissions are denied
 */
export function getPermissionErrorMessage(permissions: CameraPermissions): string | null {
  if (permissions.allGranted) {
    return null; // No error, all permissions granted
  }

  const missing: string[] = [];
  
  if (!permissions.camera.granted) {
    missing.push('camera');
  }
  
  if (!permissions.microphone.granted) {
    missing.push('microphone');
  }

  if (missing.length === 0) {
    return null;
  }

  const missingList = missing.join(' and ');
  const isPlural = missing.length > 1;
  
  return `Please grant ${missingList} permission${isPlural ? 's' : ''} to record videos. You can enable this in your device settings.`;
}
