// TypeScript type definitions

export interface OrderVideo {
  orderId: string;
  videoPath: string;
  createdAt: number; // Unix timestamp
  updatedAt: number; // Unix timestamp
}

export interface DatabaseResult {
  success: boolean;
  error?: string;
}

export interface PermissionStatus {
  granted: boolean;
  canAskAgain: boolean;
  status: 'granted' | 'denied' | 'undetermined';
}

export interface CameraPermissions {
  camera: PermissionStatus;
  microphone: PermissionStatus;
  allGranted: boolean;
}
