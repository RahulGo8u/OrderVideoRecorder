// Search Screen - Search for Order ID and play saved video
// User can enter Order ID manually or scan barcode

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import * as Sharing from 'expo-sharing';
import type { SearchScreenProps } from '../types/navigation';
import { initDatabase, getVideoPath } from '../db';
import { getVideoUriForPlayback, videoFileExists } from '../utils/videoStorage';
import { ensureVideosDirectoryExists } from '../utils/videoStorage';
import BarcodeScanner from '../components/BarcodeScanner';
import BarcodeGenerator from '../components/BarcodeGenerator';

export default function SearchScreen({ navigation, route }: SearchScreenProps) {
  const [orderId, setOrderId] = useState('');
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [videoPath, setVideoPath] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [showBarcode, setShowBarcode] = useState(false);
  const videoRef = React.useRef<Video>(null);
  const [playbackStatus, setPlaybackStatus] = useState<AVPlaybackStatus | null>(null);

  // Initialize database on mount
  useEffect(() => {
    const initialize = async () => {
      try {
        await initDatabase();
        await ensureVideosDirectoryExists();
      } catch (error) {
        console.error('Initialization error:', error);
      }
    };
    initialize();
  }, []);

  // Auto-search if orderId is passed via navigation
  useEffect(() => {
    const orderIdParam = route.params?.orderId;
    if (orderIdParam) {
      setOrderId(orderIdParam);
      // Small delay to ensure state is set
      setTimeout(() => {
        handleSearch(orderIdParam);
      }, 100);
    }
  }, [route.params?.orderId]);

  // Auto-play video when it loads (if opened from recent orders)
  useEffect(() => {
    if (videoUri && route.params?.orderId && videoRef.current) {
      const timer = setTimeout(async () => {
        try {
          await videoRef.current?.playAsync();
        } catch (error) {
          console.error('Auto-play error:', error);
        }
      }, 1000); // Wait for video to load
      
      return () => clearTimeout(timer);
    }
  }, [videoUri, route.params?.orderId]);

  const handleBarcodeScan = (data: string) => {
    setOrderId(data);
    setShowScanner(false);
    // Auto-search after scanning
    setTimeout(() => {
      handleSearch(data);
    }, 300);
  };

  const handleSearch = async (searchId?: string) => {
    const idToSearch = searchId || orderId.trim();
    
    if (!idToSearch) {
      Alert.alert('Order ID Required', 'Please enter or scan an Order ID to search.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setVideoUri(null);
    setVideoPath(null);

    try {
      // Get video path from database
      const path = await getVideoPath(idToSearch);

      if (!path) {
        setError(`No video found for Order ID: ${idToSearch}`);
        setIsLoading(false);
        return;
      }

      // Check if video file exists
      const exists = await videoFileExists(path);
      if (!exists) {
        setError(`Video file not found for Order ID: ${idToSearch}`);
        setIsLoading(false);
        return;
      }

      // Store path for sharing
      setVideoPath(path);

      // Get playback URI and set it
      const playbackUri = getVideoUriForPlayback(path);
      setVideoUri(playbackUri);
    } catch (error) {
      console.error('Search error:', error);
      setError(error instanceof Error ? error.message : 'Failed to search for video.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    if (!videoPath) {
      Alert.alert('Error', 'No video to share.');
      return;
    }

    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('Error', 'Sharing is not available on this device.');
        return;
      }

      await Sharing.shareAsync(videoPath, {
        mimeType: 'video/mp4',
        dialogTitle: `Share video for Order: ${orderId.trim()}`,
      });
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Error', 'Failed to share video. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={styles.title}>Search & Play Video</Text>
              <Text style={styles.subtitle}>
                Enter Order ID or scan barcode to find video
              </Text>
            </View>

            <View style={styles.searchSection}>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter Order ID"
                  placeholderTextColor="#999"
                  value={orderId}
                  onChangeText={(text) => {
                    setOrderId(text);
                    setError(null);
                    setVideoUri(null);
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="search"
                  onSubmitEditing={() => handleSearch()}
                />
                <TouchableOpacity
                  style={styles.scanButton}
                  onPress={() => setShowScanner(true)}
                >
                  <Text style={styles.scanButtonIcon}>📷</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.searchButton, isLoading && styles.searchButtonDisabled]}
                onPress={() => handleSearch()}
                disabled={isLoading || !orderId.trim()}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.searchButtonText}>Search</Text>
                )}
              </TouchableOpacity>
            </View>

            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorIcon}>⚠️</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {videoUri && (
              <View style={styles.videoSection}>
                <View style={styles.videoContainer}>
                  <Video
                    ref={videoRef}
                    style={styles.video}
                    source={{ uri: videoUri }}
                    resizeMode={ResizeMode.CONTAIN}
                    useNativeControls
                    onPlaybackStatusUpdate={setPlaybackStatus}
                    shouldPlay={false}
                  />
                </View>

                <View style={styles.videoControls}>
                  <TouchableOpacity
                    style={[styles.controlButton, styles.playButton]}
                    onPress={async () => {
                      const status = playbackStatus;
                      if (status && 'isPlaying' in status && status.isPlaying) {
                        await videoRef.current?.pauseAsync();
                      } else {
                        await videoRef.current?.playAsync();
                      }
                    }}
                  >
                    <Text style={styles.controlButtonIcon}>
                      {playbackStatus && 'isPlaying' in playbackStatus && playbackStatus.isPlaying ? '⏸' : '▶'}
                    </Text>
                    <Text style={styles.controlButtonText}>
                      {playbackStatus && 'isPlaying' in playbackStatus && playbackStatus.isPlaying ? 'Pause' : 'Play'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.controlButton, styles.restartButton]}
                    onPress={async () => {
                      await videoRef.current?.setPositionAsync(0);
                      await videoRef.current?.playAsync();
                    }}
                  >
                    <Text style={styles.controlButtonIcon}>↻</Text>
                    <Text style={styles.controlButtonText}>Restart</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.controlButton, styles.shareButton]}
                    onPress={handleShare}
                  >
                    <Text style={styles.controlButtonIcon}>↑</Text>
                    <Text style={styles.controlButtonText}>Share</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {!videoUri && !error && !isLoading && (
              <View style={styles.placeholderContainer}>
                <Text style={styles.placeholderIcon}>🔍</Text>
                <Text style={styles.placeholderText}>
                  Enter an Order ID and tap Search{'\n'}or scan a barcode to find a video
                </Text>
              </View>
            )}
          </View>
        </ScrollView>

        <BarcodeScanner
          visible={showScanner}
          onClose={() => setShowScanner(false)}
          onScan={handleBarcodeScan}
          title="Scan Order ID Barcode"
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  header: {
    marginBottom: 32,
    marginTop: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#6c757d',
    lineHeight: 22,
  },
  searchSection: {
    marginBottom: 24,
  },
  inputContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e9ecef',
    gap: 8,
  },
  input: {
    flex: 1,
    padding: 16,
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
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  scanButtonIcon: {
    fontSize: 24,
  },
  searchButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  searchButtonDisabled: {
    opacity: 0.6,
  },
  searchButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  errorContainer: {
    backgroundColor: '#fff5f5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
    borderWidth: 1,
    borderColor: '#fee2e2',
  },
  errorIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  errorText: {
    flex: 1,
    color: '#dc2626',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  videoSection: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#e9ecef',
    marginBottom: 24,
  },
  videoContainer: {
    backgroundColor: '#000',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    width: '100%',
    aspectRatio: 4 / 3,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  videoControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 8,
  },
  controlButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  playButton: {
    backgroundColor: '#007AFF',
  },
  restartButton: {
    backgroundColor: '#6c757d',
  },
  shareButton: {
    backgroundColor: '#007AFF',
  },
  controlButtonIcon: {
    fontSize: 16,
    color: '#fff',
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 40,
    marginTop: 20,
  },
  placeholderIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  placeholderText: {
    color: '#6c757d',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
});
