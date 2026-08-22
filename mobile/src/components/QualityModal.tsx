import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADII } from '../constants/theme';
import { ExtractedMedia, MediaFormat } from '../types';
import { truncateText, formatTime } from '../utils/formatters';
import { useDownloads } from '../context/DownloadContext';

interface QualityModalProps {
  visible: boolean;
  media: ExtractedMedia | null;
  onClose: () => void;
  onDownloadStarted?: () => void;
}

export const QualityModal: React.FC<QualityModalProps> = ({
  visible,
  media,
  onClose,
  onDownloadStarted,
}) => {
  const [activeTab, setActiveTab] = useState<'video' | 'audio'>('video');
  const { startDownload } = useDownloads();

  if (!media) return null;

  const handleSelectFormat = async (fmt: MediaFormat) => {
    onClose();
    await startDownload({
      title: media.title,
      sourceUrl: media.webpage_url,
      streamUrl: fmt.url,
      quality: fmt.quality,
      ext: fmt.ext,
      isAudioOnly: fmt.is_audio_only,
      platform: media.platform.name,
      platformColor: media.platform.color,
      thumbnail: media.thumbnail,
      duration: media.duration,
    });

    if (onDownloadStarted) {
      onDownloadStarted();
    }
  };

  const formats = activeTab === 'video' ? media.videos : media.audios;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header Bar */}
          <View style={styles.header}>
            <View style={styles.dragHandle} />
            <View style={styles.headerContent}>
              <Text style={styles.headerTitle}>Select Quality</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Media Info Card */}
          <View style={styles.mediaCard}>
            {media.thumbnail ? (
              <Image source={{ uri: media.thumbnail }} style={styles.thumbnail} />
            ) : (
              <View style={[styles.thumbnail, styles.thumbPlaceholder]}>
                <Ionicons name="videocam" size={24} color={COLORS.primary} />
              </View>
            )}
            <View style={styles.mediaDetails}>
              <Text style={styles.title} numberOfLines={2}>
                {truncateText(media.title, 60)}
              </Text>
              <View style={styles.metaRow}>
                <View
                  style={[
                    styles.platformPill,
                    { backgroundColor: `${media.platform.color}22` },
                  ]}
                >
                  <Text style={[styles.platformText, { color: media.platform.color }]}>
                    {media.platform.name}
                  </Text>
                </View>
                <Text style={styles.metaText}>•</Text>
                <Text style={styles.metaText}>{formatTime(media.duration)}</Text>
                <Text style={styles.metaText}>•</Text>
                <Text style={styles.metaText}>{media.uploader}</Text>
              </View>
            </View>
          </View>

          {/* Tabs */}
          <View style={styles.tabsContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'video' && styles.activeTab]}
              onPress={() => setActiveTab('video')}
            >
              <Ionicons
                name="videocam"
                size={16}
                color={activeTab === 'video' ? COLORS.primary : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'video' && styles.activeTabText,
                ]}
              >
                Video ({media.videos.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, activeTab === 'audio' && styles.activeTab]}
              onPress={() => setActiveTab('audio')}
            >
              <Ionicons
                name="musical-note"
                size={16}
                color={activeTab === 'audio' ? COLORS.primary : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'audio' && styles.activeTabText,
                ]}
              >
                Audio / MP3 ({media.audios.length})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Format List */}
          <ScrollView style={styles.formatsList} contentContainerStyle={{ paddingBottom: 24 }}>
            {formats.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No {activeTab} formats found for this link.</Text>
              </View>
            ) : (
              formats.map((fmt, idx) => (
                <TouchableOpacity
                  key={`${fmt.format_id}_${idx}`}
                  style={styles.formatItem}
                  activeOpacity={0.7}
                  onPress={() => handleSelectFormat(fmt)}
                >
                  <View style={styles.formatLeft}>
                    <View
                      style={[
                        styles.qualityBadge,
                        fmt.is_audio_only
                          ? { backgroundColor: 'rgba(236, 72, 153, 0.15)' }
                          : { backgroundColor: COLORS.primaryGlow },
                      ]}
                    >
                      <Text
                        style={[
                          styles.qualityBadgeText,
                          fmt.is_audio_only ? { color: COLORS.accentPink } : { color: COLORS.primaryLight },
                        ]}
                      >
                        {fmt.ext.toUpperCase()}
                      </Text>
                    </View>

                    <View>
                      <Text style={styles.formatQuality}>{fmt.quality}</Text>
                      <Text style={styles.formatSub}>
                        {fmt.filesize_formatted} {fmt.fps ? `• ${fmt.fps}fps` : ''}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.downloadBtn}>
                    <Ionicons name="download" size={16} color="#fff" />
                    <Text style={styles.downloadBtnText}>Download</Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.cardBg,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  header: {
    alignItems: 'center',
    paddingTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.surfaceBorder,
    marginBottom: SPACING.sm,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  closeButton: {
    padding: 6,
  },
  mediaCard: {
    flexDirection: 'row',
    padding: SPACING.md,
    backgroundColor: COLORS.background,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    gap: SPACING.sm,
  },
  thumbnail: {
    width: 70,
    height: 70,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surface,
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  platformPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  platformText: {
    fontSize: 10,
    fontWeight: '700',
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: RADII.sm,
  },
  activeTab: {
    backgroundColor: COLORS.surface,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  activeTabText: {
    color: COLORS.textPrimary,
  },
  formatsList: {
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
    maxHeight: 320,
  },
  formatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  formatLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  qualityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    minWidth: 44,
    alignItems: 'center',
  },
  qualityBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  formatQuality: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  formatSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.full,
  },
  downloadBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  emptyState: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
});
