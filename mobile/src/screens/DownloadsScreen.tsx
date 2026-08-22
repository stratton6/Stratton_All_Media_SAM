import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { COLORS, SPACING, RADII } from '../constants/theme';
import { Header } from '../components/Header';
import { useDownloads } from '../context/DownloadContext';
import { usePlayer } from '../context/PlayerContext';
import { DownloadItem } from '../types';
import { formatBytes, formatTime, formatDate, truncateText } from '../utils/formatters';

export const DownloadsScreen = ({ navigation }: any) => {
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('completed');
  const {
    activeDownloads,
    completedDownloads,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    deleteDownload,
    clearCompleted,
    saveToDeviceGallery,
  } = useDownloads();

  const { playTrack } = usePlayer();

  const handleShare = async (item: DownloadItem) => {
    if (!item.localUri) return;
    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(item.localUri);
      } else {
        Alert.alert('Sharing not available on this device');
      }
    } catch (e: any) {
      Alert.alert('Error sharing', e.message);
    }
  };

  const handlePlayMedia = (item: DownloadItem) => {
    if (item.isAudioOnly || item.ext === 'mp3' || item.ext === 'm4a') {
      playTrack(item);
      navigation.navigate('AudioPlayer');
    } else {
      navigation.navigate('VideoPlayer', {
        videoUri: item.localUri,
        title: item.title,
      });
    }
  };

  const handleSaveToGallery = async (item: DownloadItem) => {
    const success = await saveToDeviceGallery(item.id);
    if (success) {
      Alert.alert('Saved!', 'Media has been saved to your phone photo gallery album "Stratton Media".');
    } else {
      Alert.alert('Permission needed', 'Please allow media library permissions in device settings.');
    }
  };

  const renderActiveItem = ({ item }: { item: DownloadItem }) => {
    const isPaused = item.status === 'paused';
    const percent = Math.round(item.progress * 100);

    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Image
            source={{ uri: item.thumbnail || 'https://via.placeholder.com/80' }}
            style={styles.thumbnail}
          />
          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {truncateText(item.title, 40)}
            </Text>
            <View style={styles.tagRow}>
              <View style={styles.qualityTag}>
                <Text style={styles.qualityTagText}>{item.quality}</Text>
              </View>
              <Text style={styles.platformText}>{item.platform}</Text>
            </View>
          </View>
        </View>

        {/* Progress Section */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${item.progress * 100}%` }]} />
          </View>
          <View style={styles.progressMeta}>
            <Text style={styles.progressText}>
              {percent}% • {formatBytes(item.downloadedBytes)} /{' '}
              {item.totalBytes > 0 ? formatBytes(item.totalBytes) : 'Unknown'}
            </Text>
            <Text style={styles.speedText}>{isPaused ? 'Paused' : item.speed}</Text>
          </View>
        </View>

        {/* Action Controls */}
        <View style={styles.cardActions}>
          {isPaused ? (
            <TouchableOpacity
              style={[styles.actionBtn, styles.resumeBtn]}
              onPress={() => resumeDownload(item.id)}
            >
              <Ionicons name="play" size={16} color="#fff" />
              <Text style={styles.actionBtnText}>Resume</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionBtn, styles.pauseBtn]}
              onPress={() => pauseDownload(item.id)}
            >
              <Ionicons name="pause" size={16} color={COLORS.textPrimary} />
              <Text style={styles.actionBtnText}>Pause</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.actionBtn, styles.cancelBtn]}
            onPress={() => cancelDownload(item.id)}
          >
            <Ionicons name="close" size={16} color={COLORS.danger} />
            <Text style={[styles.actionBtnText, { color: COLORS.danger }]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderCompletedItem = ({ item }: { item: DownloadItem }) => {
    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.cardTop}
          activeOpacity={0.7}
          onPress={() => handlePlayMedia(item)}
        >
          <View style={styles.thumbnailWrapper}>
            <Image
              source={{ uri: item.thumbnail || 'https://via.placeholder.com/80' }}
              style={styles.thumbnail}
            />
            <View style={styles.playOverlay}>
              <Ionicons name="play" size={18} color="#fff" />
            </View>
          </View>

          <View style={styles.cardInfo}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {truncateText(item.title, 45)}
            </Text>
            <View style={styles.tagRow}>
              <View
                style={[
                  styles.qualityTag,
                  item.isAudioOnly ? { backgroundColor: 'rgba(236,72,153,0.15)' } : null,
                ]}
              >
                <Text
                  style={[
                    styles.qualityTagText,
                    item.isAudioOnly ? { color: COLORS.accentPink } : null,
                  ]}
                >
                  {item.quality}
                </Text>
              </View>
              {item.duration > 0 && (
                <Text style={styles.metaText}>{formatTime(item.duration)}</Text>
              )}
              <Text style={styles.metaText}>•</Text>
              <Text style={styles.metaText}>{formatDate(item.createdAt)}</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Action Row */}
        <View style={styles.completedActions}>
          <TouchableOpacity
            style={styles.circleBtn}
            onPress={() => handlePlayMedia(item)}
            activeOpacity={0.7}
          >
            <Ionicons name="play-circle" size={24} color={COLORS.primary} />
            <Text style={styles.circleBtnText}>Play</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.circleBtn}
            onPress={() => handleShare(item)}
            activeOpacity={0.7}
          >
            <Ionicons name="share-social-outline" size={20} color={COLORS.textSecondary} />
            <Text style={styles.circleBtnText}>Share</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.circleBtn}
            onPress={() => handleSaveToGallery(item)}
            activeOpacity={0.7}
          >
            <Ionicons name="save-outline" size={20} color={COLORS.accentEmerald} />
            <Text style={styles.circleBtnText}>Save</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.circleBtn}
            onPress={() =>
              Alert.alert('Delete Media', `Remove "${item.title}" from device?`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => deleteDownload(item.id, true) },
              ])
            }
            activeOpacity={0.7}
          >
            <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
            <Text style={[styles.circleBtnText, { color: COLORS.danger }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Downloads"
        subtitle="Manage saved videos & audios"
        rightAction={
          completedDownloads.length > 0
            ? () =>
                Alert.alert('Clear History', 'Remove completed download records?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Clear', style: 'destructive', onPress: clearCompleted },
                ])
            : undefined
        }
        rightIcon="trash-outline"
      />

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'active' && styles.tabActive]}
          onPress={() => setActiveTab('active')}
        >
          <Text style={[styles.tabText, activeTab === 'active' && styles.tabTextActive]}>
            Active ({activeDownloads.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'completed' && styles.tabActive]}
          onPress={() => setActiveTab('completed')}
        >
          <Text style={[styles.tabText, activeTab === 'completed' && styles.tabTextActive]}>
            Completed ({completedDownloads.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* List */}
      {activeTab === 'active' ? (
        activeDownloads.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="cloud-download-outline" size={54} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Active Downloads</Text>
            <Text style={styles.emptySub}>Paste a link in Downloader to start downloading</Text>
          </View>
        ) : (
          <FlatList
            data={activeDownloads}
            keyExtractor={(item) => item.id}
            renderItem={renderActiveItem}
            contentContainerStyle={styles.listContent}
          />
        )
      ) : completedDownloads.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="folder-open-outline" size={54} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No Downloaded Media</Text>
          <Text style={styles.emptySub}>Completed downloads will appear here for offline playback</Text>
        </View>
      ) : (
        <FlatList
          data={completedDownloads}
          keyExtractor={(item) => item.id}
          renderItem={renderCompletedItem}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.cardBg,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    borderRadius: RADII.md,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: RADII.sm,
  },
  tabActive: {
    backgroundColor: COLORS.surface,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tabTextActive: {
    color: COLORS.textPrimary,
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: 80,
  },
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  cardTop: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  thumbnailWrapper: {
    position: 'relative',
  },
  thumbnail: {
    width: 70,
    height: 70,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  qualityTag: {
    backgroundColor: COLORS.primaryGlow,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  qualityTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryLight,
  },
  platformText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  progressContainer: {
    marginTop: SPACING.md,
  },
  progressBar: {
    height: 6,
    backgroundColor: COLORS.surface,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  progressMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  speedText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.accentCyan,
  },
  cardActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: RADII.sm,
  },
  resumeBtn: {
    backgroundColor: COLORS.primary,
  },
  pauseBtn: {
    backgroundColor: COLORS.surface,
  },
  cancelBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  completedActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.glassBorder,
  },
  circleBtn: {
    alignItems: 'center',
    gap: 4,
  },
  circleBtnText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
});
