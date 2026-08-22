import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SPACING, RADII } from '../constants/theme';
import { usePlayer } from '../context/PlayerContext';
import { formatTimeMillis, truncateText } from '../utils/formatters';
import { EqualizerPreset, RepeatMode } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const AudioPlayerScreen = ({ navigation }: any) => {
  const {
    currentTrack,
    isPlaying,
    positionMillis,
    durationMillis,
    togglePlayPause,
    skipNext,
    skipPrev,
    seekTo,
    repeatMode,
    setRepeatMode,
    isShuffle,
    toggleShuffle,
    equalizerPreset,
    setEqualizerPreset,
    sleepTimerRemaining,
    setSleepTimer,
    queue,
    queueIndex,
    playTrack,
  } = usePlayer();

  const [isEqModalOpen, setIsEqModalOpen] = useState(false);
  const [isTimerModalOpen, setIsTimerModalOpen] = useState(false);
  const [isQueueModalOpen, setIsQueueModalOpen] = useState(false);

  if (!currentTrack) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No audio track is currently loaded.</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const title =
    ('title' in currentTrack && currentTrack.title) ||
    ('filename' in currentTrack && currentTrack.filename) ||
    'Audio Track';

  const thumbnail = 'thumbnail' in currentTrack ? currentTrack.thumbnail : null;
  const progressPercent = durationMillis > 0 ? (positionMillis / durationMillis) * 100 : 0;

  const cycleRepeat = () => {
    if (repeatMode === 'off') setRepeatMode('all');
    else if (repeatMode === 'all') setRepeatMode('one');
    else setRepeatMode('off');
  };

  const eqPresets: EqualizerPreset[] = [
    'Flat',
    'Bass Boost',
    'Treble Boost',
    'Vocal Boost',
    'Electronic',
    'Rock',
    'Pop',
    'Classical',
  ];

  const sleepTimerOptions = [
    { label: 'Off', minutes: null },
    { label: '15 Minutes', minutes: 15 },
    { label: '30 Minutes', minutes: 30 },
    { label: '45 Minutes', minutes: 45 },
    { label: '60 Minutes', minutes: 60 },
  ];

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-down" size={28} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <View style={styles.topTitleContainer}>
          <Text style={styles.topSub}>PLAYING FROM STORAGE</Text>
          <Text style={styles.topTitle} numberOfLines={1}>
            Stratton Audio Engine
          </Text>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity
            style={styles.topBtn}
            onPress={() => setIsEqModalOpen(true)}
          >
            <MaterialCommunityIcons name="tune" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.topBtn}
            onPress={() => setIsTimerModalOpen(true)}
          >
            <Ionicons
              name={sleepTimerRemaining ? 'timer' : 'timer-outline'}
              size={22}
              color={sleepTimerRemaining ? COLORS.accentCyan : COLORS.textPrimary}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Sleep timer banner if active */}
      {sleepTimerRemaining && (
        <View style={styles.timerBanner}>
          <Ionicons name="moon" size={14} color={COLORS.accentCyan} />
          <Text style={styles.timerBannerText}>
            Sleep Timer: {Math.floor(sleepTimerRemaining / 60)}m {sleepTimerRemaining % 60}s
          </Text>
        </View>
      )}

      {/* Album Artwork with Glow */}
      <View style={styles.artworkSection}>
        <View style={styles.artworkGlow} />
        <View style={styles.artworkContainer}>
          {thumbnail ? (
            <Image source={{ uri: thumbnail }} style={styles.artworkImage} />
          ) : (
            <View style={styles.artworkPlaceholder}>
              <Ionicons name="musical-notes" size={90} color={COLORS.primaryLight} />
            </View>
          )}
        </View>
      </View>

      {/* Track Info */}
      <View style={styles.trackInfoSection}>
        <Text style={styles.trackTitle} numberOfLines={2}>
          {title}
        </Text>
        <View style={styles.trackMetaRow}>
          <View style={styles.presetPill}>
            <Text style={styles.presetPillText}>EQ: {equalizerPreset}</Text>
          </View>
          <TouchableOpacity
            style={styles.queueBtn}
            onPress={() => setIsQueueModalOpen(true)}
          >
            <Ionicons name="list" size={16} color={COLORS.textSecondary} />
            <Text style={styles.queueBtnText}>Queue ({queue.length})</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Scrubber / Progress Bar */}
      <View style={styles.scrubberSection}>
        <TouchableOpacity
          style={styles.scrubberTouch}
          activeOpacity={1}
          onPress={(e) => {
            const touchX = e.nativeEvent.locationX;
            const barWidth = SCREEN_WIDTH - SPACING.md * 2;
            const pct = Math.max(0, Math.min(1, touchX / barWidth));
            seekTo(pct * durationMillis);
          }}
        >
          <View style={styles.scrubberTrack}>
            <View style={[styles.scrubberFill, { width: `${progressPercent}%` }]} />
            <View style={[styles.scrubberThumb, { left: `${progressPercent}%` }]} />
          </View>
        </TouchableOpacity>

        <View style={styles.timeRow}>
          <Text style={styles.timeLabel}>{formatTimeMillis(positionMillis)}</Text>
          <Text style={styles.timeLabel}>{formatTimeMillis(durationMillis)}</Text>
        </View>
      </View>

      {/* Playback Controls */}
      <View style={styles.controlsSection}>
        <TouchableOpacity style={styles.controlIconBtn} onPress={toggleShuffle}>
          <Ionicons
            name="shuffle"
            size={24}
            color={isShuffle ? COLORS.accentCyan : COLORS.textMuted}
          />
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipBtn} onPress={skipPrev}>
          <Ionicons name="play-skip-back" size={28} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.playBtn} onPress={togglePlayPause}>
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={36}
            color="#fff"
            style={!isPlaying ? { marginLeft: 4 } : undefined}
          />
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipBtn} onPress={skipNext}>
          <Ionicons name="play-skip-forward" size={28} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlIconBtn} onPress={cycleRepeat}>
          <Ionicons
            name={repeatMode === 'one' ? 'repeat' : 'repeat'}
            size={24}
            color={repeatMode !== 'off' ? COLORS.primaryLight : COLORS.textMuted}
          />
          {repeatMode === 'one' && <Text style={styles.repeatBadge}>1</Text>}
        </TouchableOpacity>
      </View>

      {/* Equalizer Modal */}
      <Modal visible={isEqModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Audio Sound Profiles</Text>
              <TouchableOpacity onPress={() => setIsEqModalOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 280 }}>
              {eqPresets.map((preset) => (
                <TouchableOpacity
                  key={preset}
                  style={[
                    styles.eqOption,
                    equalizerPreset === preset && styles.eqOptionActive,
                  ]}
                  onPress={() => {
                    setEqualizerPreset(preset);
                    setIsEqModalOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.eqOptionText,
                      equalizerPreset === preset && styles.eqOptionTextActive,
                    ]}
                  >
                    {preset}
                  </Text>
                  {equalizerPreset === preset && (
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Sleep Timer Modal */}
      <Modal visible={isTimerModalOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sleep Timer</Text>
              <TouchableOpacity onPress={() => setIsTimerModalOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            {sleepTimerOptions.map((opt) => (
              <TouchableOpacity
                key={opt.label}
                style={styles.eqOption}
                onPress={() => {
                  setSleepTimer(opt.minutes);
                  setIsTimerModalOpen(false);
                }}
              >
                <Text style={styles.eqOptionText}>{opt.label}</Text>
                <Ionicons name="time-outline" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Queue Modal */}
      <Modal visible={isQueueModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '70%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Playback Queue</Text>
              <TouchableOpacity onPress={() => setIsQueueModalOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {queue.map((item, idx) => {
                const itemTitle =
                  ('title' in item && item.title) ||
                  ('filename' in item && item.filename) ||
                  `Track ${idx + 1}`;
                const isCurrent = idx === queueIndex;

                return (
                  <TouchableOpacity
                    key={`${item.id}_${idx}`}
                    style={[styles.queueRow, isCurrent && styles.queueRowActive]}
                    onPress={() => {
                      playTrack(item);
                      setIsQueueModalOpen(false);
                    }}
                  >
                    <Ionicons
                      name={isCurrent ? 'volume-high' : 'musical-note'}
                      size={18}
                      color={isCurrent ? COLORS.primary : COLORS.textMuted}
                    />
                    <Text
                      style={[styles.queueTitle, isCurrent && styles.queueTitleActive]}
                      numberOfLines={1}
                    >
                      {truncateText(itemTitle, 32)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'space-between',
    paddingBottom: SPACING.xl,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 15,
  },
  backBtn: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  backBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: 36,
  },
  topBtn: {
    padding: 8,
  },
  topTitleContainer: {
    alignItems: 'center',
  },
  topSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 1,
  },
  topTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    marginHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
  },
  timerBannerText: {
    color: COLORS.accentCyan,
    fontSize: 11,
    fontWeight: '700',
  },
  artworkSection: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginVertical: SPACING.lg,
  },
  artworkGlow: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: COLORS.primaryGlow,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 50,
  },
  artworkContainer: {
    width: 260,
    height: 260,
    borderRadius: RADII.xl,
    overflow: 'hidden',
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    elevation: 12,
  },
  artworkImage: {
    width: '100%',
    height: '100%',
  },
  artworkPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  trackInfoSection: {
    paddingHorizontal: SPACING.lg,
  },
  trackTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 24,
  },
  trackMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  presetPill: {
    backgroundColor: COLORS.cardBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  presetPillText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  queueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.cardBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  queueBtnText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  scrubberSection: {
    paddingHorizontal: SPACING.lg,
  },
  scrubberTouch: {
    paddingVertical: 10,
  },
  scrubberTrack: {
    height: 6,
    backgroundColor: COLORS.surface,
    borderRadius: 3,
    position: 'relative',
  },
  scrubberFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  scrubberThumb: {
    position: 'absolute',
    top: -4,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#fff',
    marginLeft: -7,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  timeLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  controlsSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.md,
  },
  controlIconBtn: {
    padding: 8,
    position: 'relative',
  },
  repeatBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.primaryLight,
  },
  skipBtn: {
    padding: 8,
  },
  playBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: SPACING.md,
  },
  modalContent: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  eqOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADII.sm,
  },
  eqOptionActive: {
    backgroundColor: COLORS.surface,
  },
  eqOptionText: {
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  eqOptionTextActive: {
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: 10,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADII.sm,
  },
  queueRowActive: {
    backgroundColor: COLORS.surface,
  },
  queueTitle: {
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  queueTitleActive: {
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
});
