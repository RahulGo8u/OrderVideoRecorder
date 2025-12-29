// Record Screen - Record packaging video for an Order ID
// User enters Order ID manually or scans barcode, records video, and saves it

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  Keyboard,
} from 'react-native';
import { CameraView, useCameraPermissions, CameraType } from 'expo-camera';
import type { RecordScreenProps } from '../types/navigation';
import { initDatabase, orderExists, saveOrderVideo } from '../db';
import { saveVideoFile, deleteOldVideoIfExists, ensureVideosDirectoryExists } from '../utils/videoStorage';
import { requestCameraAndMicrophonePermissions, getPermissionErrorMessage } from '../utils/permissions';
import { useSettings } from '../context/SettingsContext';
import BarcodeScanner from '../components/BarcodeScanner';

export default function RecordScreen({ navigation }: RecordScreenProps) {
  const { settings } = useSettings();
  const [orderId, setOrderId] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [recordingStartTime, setRecordingStartTime] = useState<number | null>(null);
  const [cameraFacing, setCameraFacing] = useState<CameraType>(settings.defaultCamera === 'front' ? 'front' : 'back');
  const [showQualitySelector, setShowQualitySelector] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState(settings.videoQuality);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraKey, setCameraKey] = useState(0); // Key to force remount camera
  const cameraRef = useRef<CameraView>(null);
  const recordingPromiseRef = useRef<Promise<{ uri: string } | undefined> | null>(null);

  // Initialize database and videos directory on mount
  useEffect(() => {
    const initialize = async () => {
      try {
        await initDatabase();
        await ensureVideosDirectoryExists();
      } catch (error) {
        console.error('Initialization error:', error);
        Alert.alert('Error', 'Failed to initialize app. Please restart.');
      }
    };
    initialize();
  }, []);

  // Request permissions when screen loads
  useEffect(() => {
    const requestPermissions = async () => {
      if (!permission?.granted) {
        const result = await requestCameraAndMicrophonePermissions();
        if (!result.allGranted) {
          const errorMsg = getPermissionErrorMessage(result);
          Alert.alert('Permission Required', errorMsg || 'Camera and microphone permissions are required.');
        }
      }
    };
    requestPermissions();
  }, []);

  const handleBarcodeScan = (data: string) => {
    setOrderId(data);
    setShowScanner(false);
  };

  const handleScannerClose = () => {
    setShowScanner(false);
    // Force camera remount to fix any conflicts
    // Increment key to force React to remount the CameraView
    setTimeout(() => {
      setCameraKey(prev => prev + 1);
    }, 100);
  };

  const handleScannerOpen = () => {
    // Stop any ongoing recording before opening scanner
    if (isRecording && cameraRef.current) {
      Alert.alert(
        'Recording in Progress',
        'Please stop recording before scanning a barcode.',
        [{ text: 'OK' }]
      );
      return;
    }
    setShowScanner(true);
  };

  const handleStartRecording = async () => {
    // Dismiss keyboard when starting recording
    Keyboard.dismiss();

    if (!orderId.trim()) {
      Alert.alert('Order ID Required', 'Please enter or scan an Order ID before recording.');
      return;
    }

    if (!permission?.granted) {
      Alert.alert('Permission Required', 'Camera permission is required to record videos.');
      return;
    }

    // Check if order already exists
    const exists = await orderExists(orderId.trim());
    if (exists) {
      Alert.alert(
        'Order Exists',
        'A video already exists for this Order ID. Recording will replace it.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: () => startRecording() },
        ]
      );
    } else {
      startRecording();
    }
  };

  const startRecording = () => {
    if (cameraRef.current) {
      setIsRecording(true);
      setRecordingStartTime(Date.now());
      
      // Start recording
      // Note: Video quality is determined by device capabilities
      // The quality selector is for UI reference only
      const recordingPromise = cameraRef.current.recordAsync({
        maxDuration: 300, // 5 minutes max
      });
      
      recordingPromiseRef.current = recordingPromise;
      
      recordingPromise
        .then((video) => {
          // Process video if it exists (whether manually stopped or auto-stopped)
          if (video?.uri) {
            handleStopRecording(video.uri);
          } else {
            throw new Error('Recording failed - no video URI returned');
          }
        })
        .catch((error) => {
          // Check if this is the "stopped before data" error
          const errorMessage = error?.message || String(error);
          if (errorMessage.includes('stopped before any data')) {
            // User stopped too quickly - show friendly message
            Alert.alert(
              'Recording Too Short',
              'Please record for at least 1 second. Try recording again.',
              [{ text: 'OK' }]
            );
          } else {
            console.error('Recording error:', error);
            Alert.alert(
              'Recording Error',
              'Failed to record video. Please try again.',
              [{ text: 'OK' }]
            );
          }
          setIsRecording(false);
          setRecordingStartTime(null);
          recordingPromiseRef.current = null;
        });
    }
  };

  const handleStopRecording = async (videoUri: string) => {
    setIsRecording(false);
    setIsSaving(true);

    try {
      // Check if old video exists and delete it
      const oldVideoPath = await orderExists(orderId.trim())
        ? await (await import('../db')).getVideoPath(orderId.trim())
        : null;
      
      if (oldVideoPath) {
        await deleteOldVideoIfExists(oldVideoPath);
      }

      // Save the new video file
      const saveResult = await saveVideoFile(videoUri, orderId.trim());
      
      if (!saveResult.success || !saveResult.filePath) {
        throw new Error(saveResult.error || 'Failed to save video');
      }

      // Save to database
      const dbResult = await saveOrderVideo(orderId.trim(), saveResult.filePath);
      
      if (!dbResult.success) {
        throw new Error(dbResult.error || 'Failed to save to database');
      }

      Alert.alert(
        'Success',
        'Video saved successfully!',
        [
          {
            text: 'OK',
            onPress: () => {
              setOrderId('');
              navigation.navigate('Home');
            },
          },
        ]
      );
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save video. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleStopRecordingManual = () => {
    if (cameraRef.current && isRecording && recordingStartTime) {
      // Check if at least 1 second has passed
      const recordingDuration = Date.now() - recordingStartTime;
      const minDuration = 1000; // 1 second minimum
      
      if (recordingDuration < minDuration) {
        Alert.alert(
          'Recording Too Short',
          `Please record for at least ${minDuration / 1000} second. Currently: ${(recordingDuration / 1000).toFixed(1)}s`,
          [{ text: 'OK' }]
        );
        return;
      }
      
      // Stop recording
      cameraRef.current.stopRecording();
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Requesting permissions...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.errorText}>Camera permission is required</Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={requestPermission}
          >
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.container}>
        <View style={styles.cameraContainer}>
          <CameraView
            key={cameraKey}
            ref={cameraRef}
            style={styles.camera}
            facing={cameraFacing}
            mode="video"
          />
          {/* Overlay with absolute positioning - CameraView doesn't support children */}
          <View style={styles.overlay}>
            <View style={styles.topSection}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
              >
                <Text style={styles.backButtonText}>← Back</Text>
              </TouchableOpacity>
              
              <View style={styles.topControls}>
                <TouchableOpacity
                  style={styles.controlButton}
                  onPress={() => setCameraFacing(cameraFacing === 'back' ? 'front' : 'back')}
                  disabled={isRecording}
                >
                  <Text style={styles.controlButtonIcon}>
                    {cameraFacing === 'back' ? '📷' : '📸'}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.controlButton}
                  onPress={() => setShowQualitySelector(!showQualitySelector)}
                  disabled={isRecording}
                >
                  <Text style={[styles.controlButtonIcon, styles.qualityButtonText]}>
                    {selectedQuality === '1080p' ? '1080' : selectedQuality}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            
            {showQualitySelector && !isRecording && (
              <View style={styles.qualitySelector}>
                {(['480p', '720p', '1080p'] as const).map((quality) => (
                  <TouchableOpacity
                    key={quality}
                    style={[
                      styles.qualityOption,
                      selectedQuality === quality && styles.qualityOptionActive,
                    ]}
                    onPress={() => {
                      setSelectedQuality(quality);
                      setShowQualitySelector(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.qualityOptionText,
                        selectedQuality === quality && styles.qualityOptionTextActive,
                      ]}
                    >
                      {quality}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <View style={styles.inputSection}>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter Order ID"
                  placeholderTextColor="#999"
                  value={orderId}
                  onChangeText={setOrderId}
                  editable={!isRecording && !isSaving}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={styles.scanButton}
                  onPress={handleScannerOpen}
                  disabled={isRecording || isSaving}
                >
                  <Text style={styles.scanButtonIcon}>📷</Text>
                </TouchableOpacity>
              </View>
              {orderId.trim() && (
                <View style={styles.orderIdBadge}>
                  <Text style={styles.orderIdText}>Order: {orderId.trim()}</Text>
                </View>
              )}
            </View>

            <View style={styles.controlsContainer}>
              {isRecording ? (
                <>
                  <View style={styles.recordingIndicator}>
                    <View style={styles.recordingDot} />
                    <Text style={styles.recordingText}>Recording...</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.recordButton, styles.stopButton]}
                    onPress={handleStopRecordingManual}
                  >
                    <View style={styles.stopButtonInner} />
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity
                  style={[styles.recordButton, styles.startButton]}
                  onPress={handleStartRecording}
                  disabled={isSaving || !orderId.trim()}
                >
                  <View style={styles.recordButtonInner} />
                </TouchableOpacity>
              )}
            </View>

            {isSaving && (
              <View style={styles.savingOverlay}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={styles.savingText}>Saving video...</Text>
              </View>
            )}
          </View>
        </View>

        <BarcodeScanner
          visible={showScanner}
          onClose={handleScannerClose}
          onScan={handleBarcodeScan}
          title="Scan Order ID Barcode"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 20,
    color: '#fff',
    fontSize: 16,
  },
  errorText: {
    color: '#fff',
    fontSize: 18,
    marginBottom: 20,
    textAlign: 'center',
  },
  permissionButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 12,
    minWidth: 150,
    alignItems: 'center',
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
  },
  topSection: {
    position: 'absolute',
    top: 10,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topControls: {
    flexDirection: 'row',
    gap: 12,
  },
  controlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlButtonIcon: {
    fontSize: 18,
    color: '#fff',
  },
  qualityButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  qualitySelector: {
    position: 'absolute',
    top: 60,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 12,
    padding: 8,
    minWidth: 100,
    zIndex: 1000,
  },
  qualityOption: {
    padding: 12,
    borderRadius: 8,
  },
  qualityOptionActive: {
    backgroundColor: '#007AFF',
  },
  qualityOptionText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  qualityOptionTextActive: {
    fontWeight: '700',
  },
  backButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  inputSection: {
    position: 'absolute',
    bottom: 180,
    left: 20,
    right: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    padding: 4,
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
    color: '#000',
  },
  scanButton: {
    backgroundColor: '#007AFF',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanButtonIcon: {
    fontSize: 24,
  },
  orderIdBadge: {
    marginTop: 12,
    backgroundColor: 'rgba(52, 199, 89, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  orderIdText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  controlsContainer: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 59, 48, 0.9)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 20,
  },
  recordingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#fff',
    marginRight: 8,
  },
  recordingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  startButton: {
    backgroundColor: 'transparent',
    borderColor: '#fff',
  },
  stopButton: {
    backgroundColor: '#FF3B30',
    borderColor: '#FF3B30',
  },
  recordButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF3B30',
  },
  stopButtonInner: {
    width: 30,
    height: 30,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  savingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  savingText: {
    color: '#fff',
    marginTop: 20,
    fontSize: 18,
    fontWeight: '600',
  },
});
