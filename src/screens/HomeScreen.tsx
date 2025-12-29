// Home Screen - Main navigation hub
// Allows user to navigate to Record or Search screens

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import type { HomeScreenProps } from '../types/navigation';
import { initDatabase, getAllOrders } from '../db';
import { ensureVideosDirectoryExists, getVideoDuration, formatDuration } from '../utils/videoStorage';

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const [totalOrders, setTotalOrders] = useState(0);
  const [recentOrders, setRecentOrders] = useState<Array<{ orderId: string; updatedAt: number; duration: number | null }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  // Reload stats when screen comes into focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadStats();
    });
    return unsubscribe;
  }, [navigation]);

  const loadStats = async () => {
    try {
      await initDatabase();
      await ensureVideosDirectoryExists();
      const orders = await getAllOrders();
      setTotalOrders(orders.length);
      
      // Get recent 3 orders with durations
      const recent = orders.slice(0, 3);
      const recentWithDurations = await Promise.all(
        recent.map(async (order) => {
          const duration = await getVideoDuration(order.videoPath);
          return {
            orderId: order.orderId,
            updatedAt: order.updatedAt,
            duration,
          };
        })
      );
      
      setRecentOrders(recentWithDurations);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>📦</Text>
            </View>
            <Text style={styles.title}>Order Video Recorder</Text>
            <Text style={styles.subtitle}>
              Record and manage packaging videos by Order ID
            </Text>
          </View>

          {/* Statistics Card */}
          <View style={styles.statsCard}>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{isLoading ? '...' : totalOrders}</Text>
                <Text style={styles.statLabel}>Total Videos</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{recentOrders.length}</Text>
                <Text style={styles.statLabel}>Recent</Text>
              </View>
            </View>
          </View>

          {/* Recent Orders */}
          {recentOrders.length > 0 && (
            <View style={styles.recentSection}>
              <Text style={styles.sectionTitle}>Recent Orders</Text>
              {recentOrders.map((order, index) => (
                <TouchableOpacity
                  key={order.orderId}
                  style={styles.recentOrderCard}
                  onPress={() => {
                    navigation.navigate('Search', { orderId: order.orderId });
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.recentOrderLeft}>
                    <View style={styles.recentOrderIcon}>
                      <Text style={styles.recentOrderIconText}>📹</Text>
                    </View>
                    <View style={styles.recentOrderInfo}>
                      <Text style={styles.recentOrderId}>{order.orderId}</Text>
                      <View style={styles.recentOrderMeta}>
                        <Text style={styles.recentOrderTime}>{formatDate(order.updatedAt)}</Text>
                        {order.duration !== null && (
                          <>
                            <Text style={styles.recentOrderSeparator}>•</Text>
                            <Text style={styles.recentOrderDuration}>{formatDuration(order.duration)}</Text>
                          </>
                        )}
                      </View>
                    </View>
                  </View>
                  <Text style={styles.recentOrderArrow}>→</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Main Action Cards */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.recordButton]}
              onPress={() => navigation.navigate('Record')}
              activeOpacity={0.8}
            >
              <View style={styles.buttonIconContainer}>
                <Text style={styles.buttonIcon}>🎥</Text>
              </View>
              <Text style={styles.buttonTitle}>Record Video</Text>
              <Text style={styles.buttonSubtitle}>
                Capture packaging video for an order
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.searchButton]}
              onPress={() => navigation.navigate('Search')}
              activeOpacity={0.8}
            >
              <View style={styles.buttonIconContainer}>
                <Text style={styles.buttonIcon}>🔍</Text>
              </View>
              <Text style={styles.buttonTitle}>Search & Play</Text>
              <Text style={styles.buttonSubtitle}>
                Find and view saved videos
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.listButton]}
              onPress={() => navigation.navigate('OrderList')}
              activeOpacity={0.8}
            >
              <View style={styles.buttonIconContainer}>
                <Text style={styles.buttonIcon}>📋</Text>
              </View>
              <Text style={styles.buttonTitle}>All Orders</Text>
              <Text style={styles.buttonSubtitle}>
                View all recorded orders
              </Text>
            </TouchableOpacity>
          </View>

          {/* Secondary Actions */}
          <View style={styles.secondaryActions}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => navigation.navigate('Statistics')}
              activeOpacity={0.7}
            >
              <Text style={styles.secondaryButtonIcon}>📊</Text>
              <Text style={styles.secondaryButtonText}>Statistics</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => navigation.navigate('Settings')}
              activeOpacity={0.7}
            >
              <Text style={styles.secondaryButtonIcon}>⚙️</Text>
              <Text style={styles.secondaryButtonText}>Settings</Text>
            </TouchableOpacity>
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
    flex: 1,
    padding: 24,
    paddingTop: 20,
  },
  header: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 30,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  icon: {
    fontSize: 40,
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
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  statsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: '700',
    color: '#007AFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#6c757d',
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#e9ecef',
  },
  recentSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  recentOrderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  recentOrderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  recentOrderIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f0f7ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  recentOrderIconText: {
    fontSize: 20,
  },
  recentOrderInfo: {
    flex: 1,
  },
  recentOrderId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  recentOrderMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recentOrderTime: {
    fontSize: 12,
    color: '#6c757d',
  },
  recentOrderSeparator: {
    fontSize: 12,
    color: '#adb5bd',
  },
  recentOrderDuration: {
    fontSize: 12,
    color: '#007AFF',
    fontWeight: '600',
  },
  recentOrderArrow: {
    fontSize: 20,
    color: '#6c757d',
    marginLeft: 12,
  },
  buttonContainer: {
    gap: 20,
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  recordButton: {
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  searchButton: {
    borderLeftWidth: 4,
    borderLeftColor: '#34C759',
  },
  buttonIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonIcon: {
    fontSize: 28,
  },
  buttonTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  buttonSubtitle: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
    lineHeight: 20,
  },
  listButton: {
    borderLeftWidth: 4,
    borderLeftColor: '#FF9500',
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    marginBottom: 20,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  secondaryButtonIcon: {
    fontSize: 20,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  footer: {
    marginTop: 30,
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
