// Settings Screen - Configure app preferences

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Switch,
} from 'react-native';
import type { SettingsScreenProps } from '../types/navigation';
import { useSettings, VideoQuality, CameraType } from '../context/SettingsContext';

export default function SettingsScreen({ navigation }: SettingsScreenProps) {
  const { settings, updateSettings } = useSettings();

  const qualityOptions: VideoQuality[] = ['480p', '720p', '1080p'];
  const cameraOptions: CameraType[] = ['back', 'front'];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          {/* Video Quality */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Video Quality</Text>
            <Text style={styles.sectionDescription}>
              Select the recording quality for videos
            </Text>
            <View style={styles.optionsContainer}>
              {qualityOptions.map((quality) => (
                <TouchableOpacity
                  key={quality}
                  style={[
                    styles.optionButton,
                    settings.videoQuality === quality && styles.optionButtonActive,
                  ]}
                  onPress={() => updateSettings({ videoQuality: quality })}
                >
                  <Text
                    style={[
                      styles.optionText,
                      settings.videoQuality === quality && styles.optionTextActive,
                    ]}
                  >
                    {quality}
                  </Text>
                  {settings.videoQuality === quality && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Default Camera */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Default Camera</Text>
            <Text style={styles.sectionDescription}>
              Choose the default camera for recording
            </Text>
            <View style={styles.optionsContainer}>
              {cameraOptions.map((camera) => (
                <TouchableOpacity
                  key={camera}
                  style={[
                    styles.optionButton,
                    settings.defaultCamera === camera && styles.optionButtonActive,
                  ]}
                  onPress={() => updateSettings({ defaultCamera: camera })}
                >
                  <Text
                    style={[
                      styles.optionText,
                      settings.defaultCamera === camera && styles.optionTextActive,
                    ]}
                  >
                    {camera === 'back' ? '📷 Back Camera' : '🤳 Front Camera'}
                  </Text>
                  {settings.defaultCamera === camera && (
                    <Text style={styles.checkmark}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Copyright Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Build with ❤️ by Rahul Anand</Text>
            <Text style={styles.copyrightText}>Copyright © Rahul Anand</Text>
          </View>
        </View>
      </ScrollView>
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
    padding: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 16,
    lineHeight: 20,
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  optionButtonActive: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f7ff',
  },
  optionText: {
    fontSize: 16,
    color: '#1a1a1a',
    fontWeight: '500',
  },
  optionTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  checkmark: {
    fontSize: 20,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  switchLabelContainer: {
    flex: 1,
    marginRight: 16,
  },
  footer: {
    marginTop: 40,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 8,
  },
  copyrightText: {
    fontSize: 12,
    color: '#adb5bd',
  },
});

