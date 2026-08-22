import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  Image,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADII } from '../constants/theme';
import { Header } from '../components/Header';
import { scanDeviceVideos, scanDeviceAudios, requestMediaPermissions } from '../utils/mediaScanner';
import { LocalMediaItem } from '../types';
import { formatTime, formatDate, truncateText } from '../utils/formatters';
import { usePlayer } from '../context/PlayerContext';

export const LocalMediaScreen = ({ navigation }: any) => {
  const [activeTab, setActiveTab] = useState<'videos' | 'audios'>('videos');
  const [videos, setVideos] = useState<LocalMediaItem[]>([]);
  const [audios, setAudios] = useState<LocalMediaItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hasPermission, setHasPermission] = useState<boolean>(true);

  const { playTrack } = usePlayer();

  useEffect(() => {
    loadLocalMedia();
  }, []);

  const loadLocalMedia = async () => {
    setIsLoading(true);
    const granted = await requestMediaPermissions();
    setHasPermission(granted);

    if (granted) {
      const scannedVideos = await scanDeviceVideos(150);
      const scannedAudios = await scanDeviceAudios(150);
      setVideos(scannedVideos);
      setAudios(scannedAudios);
    }
    setIsLoading(false);
  };

  const handlePlayVideo = (video: LocalMediaItem) => {
    navigation.navigate('VideoPlayer', {
      videoUri: video.uri,
      title: video.filename,
    });
  };

  const handlePlayAudio = (audio: LocalMediaItem) => {
    playTrack(audio, audios);
    navigation.navigate('AudioPlayer');
  };

  const filteredVideos = videos.filter((v) =>
    v.filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAudios = audios.filter((a) =>
    a.filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderVideoItem = ({ item }: { item: LocalMediaItem }) => {
    return (
      <TouchableOpacity
        style={styles.videoCard}
        activeOpacity={0.7}
        onPress={() => handlePlayVideo(item)}
      >
        <View style={styles.videoThumbContainer}>
          <Image source={{ uri: item.uri }} style={styles.videoThumb} />
          <View style={styles.videoDurationBadge}>
            <Text style={styles.videoDurationText}>{formatTime(item.duration)}</Text>
          </View>
          <View style={styles.videoPlayOverlay}>
            <Ionicons name="play" size={24} color="#fff" />
          </View>
        </View>

        <View style={styles.videoInfo}>
          <Text style={styles.videoTitle} numberOfLines={1}>
            {item.filename}
          </Text>
          <View style={styles.metaRow}>
            {item.width && item.height ? (
              <Text style={styles.resText}>
                {item.width}x{item.height}
              </Text>
            ) : null}
            <Text style={styles.metaText}>{formatDate(item.modificationTime)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderAudioItem = ({ item, index }: { item: LocalMediaItem; index: number }) => {
    return (
      <TouchableOpacity
        style={styles.audioRow}
        activeOpacity={0.7}
        onPress={() => handlePlayAudio(item)}
      >
        <View style={styles.audioLeft}>
          <View style={styles.audioIndexBadge}>
            <Text style={styles.audioIndexText}>{index + 1}</Text>
          </View>
          <View style={styles.audioIconWrapper}>
            <Ionicons name="musical-note" size={18} color={COLORS.accentPink} />
          </View>
          <View style={styles.audioTextInfo}>
            <Text style={styles.audioTitle} numberOfLines={1}>
              {item.filename}
            </Text>
            <Text style={styles.audioArtist} numberOfLines={1}>
              Phone Audio • {formatDate(item.modificationTime)}
            </Text>
          </View>
        </View>

        <View style={styles.audioRight}>
          <Text style={styles.audioDuration}>{formatTime(item.duration)}</Text>
          <TouchableOpacity
            style={styles.playIconButton}
            onPress={() => handlePlayAudio(item)}
          >
            <Ionicons name="play-circle" size={26} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Local Media"
        subtitle="Open files from your phone"
        rightAction={loadLocalMedia}
        rightIcon="refresh"
      />

      {/* Permission Alert Banner */}
      {!hasPermission && (
        <View style={styles.permBanner}>
          <Ionicons name="shield-outline" size={24} color={COLORS.accentAmber} />
          <View style={{ flex: 1 }}>
            <Text style={styles.permTitle}>Storage Permission Required</Text>
            <Text style={styles.permSub}>
              Grant permission to scan and open videos and music on your device.
            </Text>
          </View>
          <TouchableOpacity style={styles.grantBtn} onPress={loadLocalMedia}>
            <Text style={styles.grantBtnText}>Grant</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Search Input */}
      <View style={styles.searchWrapper}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search phone files..."
          placeholderTextColor={COLORS.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Media Type Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'videos' && styles.tabActive]}
          onPress={() => setActiveTab('videos')}
        >
          <Ionicons
            name="videocam"
            size={16}
            color={activeTab === 'videos' ? COLORS.primary : COLORS.textMuted}
          />
          <Text style={[styles.tabText, activeTab === 'videos' && styles.tabTextActive]}>
            Videos ({filteredVideos.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'audios' && styles.tabActive]}
          onPress={() => setActiveTab('audios')}
        >
          <Ionicons
            name="musical-notes"
            size={16}
            color={activeTab === 'audios' ? COLORS.primary : COLORS.textMuted}
          />
          <Text style={[styles.tabText, activeTab === 'audios' && styles.tabTextActive]}>
            Music & Audio ({filteredAudios.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Media Content */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Scanning device media...</Text>
        </View>
      ) : activeTab === 'videos' ? (
        filteredVideos.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="videocam-outline" size={54} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Videos Found</Text>
            <Text style={styles.emptySub}>No local videos detected on this device.</Text>
          </View>
        ) : (
          <FlatList
            data={filteredVideos}
            keyExtractor={(item) => item.id}
            renderItem={renderVideoItem}
            numColumns={2}
            contentContainerStyle={styles.videoGrid}
            refreshControl={
              <RefreshControl refreshing={isLoading} onRefresh={loadLocalMedia} />
            }
          />
        )
      ) : filteredAudios.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="musical-notes-outline" size={54} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No Music Found</Text>
          <Text style={styles.emptySub}>No local audio files detected on this device.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredAudios}
          keyExtractor={(item) => item.id}
          renderItem={renderAudioItem}
          contentContainerStyle={styles.audioList}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={loadLocalMedia} />
          }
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
  permBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    margin: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    gap: SPACING.sm,
  },
  permTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.accentAmber,
  },
  permSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  grantBtn: {
    backgroundColor: COLORS.accentAmber,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.sm,
  },
  grantBtnText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 12,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.sm,
    height: 42,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    marginLeft: SPACING.xs,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.cardBg,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    borderRadius: RADII.md,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: SPACING.sm,
  },
  videoGrid: {
    padding: SPACING.md,
    paddingBottom: 80,
    gap: SPACING.md,
  },
  videoCard: {
    flex: 1,
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    margin: 4,
  },
  videoThumbContainer: {
    height: 110,
    position: 'relative',
    backgroundColor: COLORS.surface,
  },
  videoThumb: {
    width: '100%',
    height: '100%',
  },
  videoDurationBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  videoDurationText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  videoPlayOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -12 }, { translateY: -12 }],
  },
  videoInfo: {
    padding: SPACING.sm,
  },
  videoTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  resText: {
    fontSize: 10,
    color: COLORS.accentCyan,
    fontWeight: '700',
  },
  metaText: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  audioList: {
    padding: SPACING.md,
    paddingBottom: 80,
  },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  audioLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  audioIndexBadge: {
    width: 20,
    alignItems: 'center',
  },
  audioIndexText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  audioIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: RADII.sm,
    backgroundColor: 'rgba(236, 72, 153, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioTextInfo: {
    flex: 1,
  },
  audioTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  audioArtist: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  audioRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  audioDuration: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  playIconButton: {
    padding: 2,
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
