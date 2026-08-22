import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Animated,
  PanResponder,
  Alert,
} from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as Brightness from 'expo-brightness';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, RADII, SPACING } from '../constants/theme';
import { formatTimeMillis } from '../utils/formatters';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const VideoPlayerScreen = ({ route, navigation }: any) => {
  const { videoUri, title = 'Video Player' } = route.params || {};

  const videoRef = useRef<Video>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [positionMillis, setPositionMillis] = useState(0);
  const [durationMillis, setDurationMillis] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [resizeMode, setResizeMode] = useState<ResizeMode>(ResizeMode.CONTAIN);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [isLocked, setIsLocked] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const [backgroundAudioMode, setBackgroundAudioMode] = useState(false);

  // Gesture indicators
  const [gestureType, setGestureType] = useState<'brightness' | 'volume' | 'seek' | null>(null);
  const [gestureValue, setGestureValue] = useState<number>(0);
  const [seekDelta, setSeekDelta] = useState<number>(0);

  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    resetControlsTimeout();
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    };
  }, []);

  const resetControlsTimeout = () => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (!isLocked) {
        setShowControls(false);
      }
    }, 4000);
  };

  const toggleControls = () => {
    if (isLocked) {
      setIsLocked(false);
      setShowControls(true);
      resetControlsTimeout();
      return;
    }
    setShowControls(!showControls);
    if (!showControls) {
      resetControlsTimeout();
    }
  };

  const handleDoubleTap = (side: 'left' | 'right') => {
    if (side === 'left') {
      const newPos = Math.max(0, positionMillis - 10000);
      videoRef.current?.setPositionAsync(newPos);
      showTemporarySeekIndicator(-10);
    } else {
      const newPos = Math.min(durationMillis, positionMillis + 10000);
      videoRef.current?.setPositionAsync(newPos);
      showTemporarySeekIndicator(10);
    }
  };

  const showTemporarySeekIndicator = (seconds: number) => {
    setGestureType('seek');
    setSeekDelta(seconds);
    setTimeout(() => setGestureType(null), 800);
  };

  // Pan Responder for Swiping (Brightness left, Volume right, Seek horizontal)
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 10 || Math.abs(gesture.dy) > 10,
      onPanResponderGrant: (evt) => {
        const touchX = evt.nativeEvent.locationX;
        const now = Date.now();
        if (now - lastTapRef.current < 300) {
          if (touchX < SCREEN_WIDTH / 2) {
            handleDoubleTap('left');
          } else {
            handleDoubleTap('right');
          }
        }
        lastTapRef.current = now;
      },
      onPanResponderMove: (evt, gesture) => {
        if (isLocked) return;
        const touchX = evt.nativeEvent.locationX;

        // Horizontal Swipe: Seeking
        if (Math.abs(gesture.dx) > Math.abs(gesture.dy) && Math.abs(gesture.dx) > 20) {
          const seekSeconds = Math.round(gesture.dx / 10);
          setGestureType('seek');
          setSeekDelta(seekSeconds);
          return;
        }

        // Vertical Swipe Left: Brightness
        if (touchX < SCREEN_WIDTH / 2) {
          const delta = -gesture.dy / 200;
          const current = Math.min(1, Math.max(0, 0.5 + delta));
          setGestureType('brightness');
          setGestureValue(Math.round(current * 100));
          Brightness.setBrightnessAsync(current).catch(() => {});
        }
        // Vertical Swipe Right: Volume
        else {
          const delta = -gesture.dy / 200;
          const current = Math.min(1, Math.max(0, 0.5 + delta));
          setGestureType('volume');
          setGestureValue(Math.round(current * 100));
          videoRef.current?.setVolumeAsync(current).catch(() => {});
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (gestureType === 'seek' && seekDelta !== 0) {
          const target = Math.min(
            durationMillis,
            Math.max(0, positionMillis + seekDelta * 1000)
          );
          videoRef.current?.setPositionAsync(target);
        }
        setTimeout(() => setGestureType(null), 500);
      },
    })
  ).current;

  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    setIsPlaying(status.isPlaying);
    setPositionMillis(status.positionMillis);
    setDurationMillis(status.durationMillis || 0);
  };

  const toggleOrientation = async () => {
    if (isLandscape) {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
      setIsLandscape(false);
    } else {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT);
      setIsLandscape(true);
    }
  };

  const cycleResizeMode = () => {
    if (resizeMode === ResizeMode.CONTAIN) {
      setResizeMode(ResizeMode.COVER);
    } else if (resizeMode === ResizeMode.COVER) {
      setResizeMode(ResizeMode.STRETCH);
    } else {
      setResizeMode(ResizeMode.CONTAIN);
    }
  };

  const cycleSpeed = async () => {
    const speeds = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 3.0];
    const currentIndex = speeds.indexOf(playbackSpeed);
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
    setPlaybackSpeed(nextSpeed);
    await videoRef.current?.setRateAsync(nextSpeed, true);
  };

  const progressPercent = durationMillis > 0 ? (positionMillis / durationMillis) * 100 : 0;

  return (
    <View style={styles.container}>
      <StatusBar hidden={!showControls} />

      {/* Video Surface */}
      <View style={styles.videoContainer} {...panResponder.panHandlers}>
        <Video
          ref={videoRef}
          source={{ uri: videoUri }}
          style={styles.video}
          resizeMode={resizeMode}
          shouldPlay={isPlaying}
          rate={playbackSpeed}
          shouldCorrectPitch
          isLooping={false}
          onPlaybackStatusUpdate={onPlaybackStatusUpdate}
        />
      </View>

      {/* Gesture Feedback Overlays */}
      {gestureType && (
        <View style={styles.gestureOverlay}>
          {gestureType === 'brightness' && (
            <View style={styles.gestureBox}>
              <Ionicons name="sunny" size={32} color={COLORS.accentAmber} />
              <Text style={styles.gestureText}>{gestureValue}%</Text>
              <View style={styles.gestureBar}>
                <View style={[styles.gestureBarFill, { width: `${gestureValue}%` }]} />
              </View>
            </View>
          )}

          {gestureType === 'volume' && (
            <View style={styles.gestureBox}>
              <Ionicons name="volume-high" size={32} color={COLORS.accentCyan} />
              <Text style={styles.gestureText}>{gestureValue}%</Text>
              <View style={styles.gestureBar}>
                <View
                  style={[
                    styles.gestureBarFill,
                    { width: `${gestureValue}%`, backgroundColor: COLORS.accentCyan },
                  ]}
                />
              </View>
            </View>
          )}

          {gestureType === 'seek' && (
            <View style={styles.gestureBox}>
              <Ionicons
                name={seekDelta >= 0 ? 'play-forward' : 'play-back'}
                size={32}
                color={COLORS.primaryLight}
              />
              <Text style={styles.gestureText}>
                {seekDelta > 0 ? `+${seekDelta}s` : `${seekDelta}s`}
              </Text>
              <Text style={styles.gestureSubText}>
                {formatTimeMillis(Math.max(0, positionMillis + seekDelta * 1000))} /{' '}
                {formatTimeMillis(durationMillis)}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* On-Screen Touch Trigger (to show HUD) */}
      <TouchableOpacity
        style={styles.touchOverlay}
        activeOpacity={1}
        onPress={toggleControls}
      />

      {/* Screen Locked Indicator */}
      {isLocked && (
        <TouchableOpacity
          style={styles.lockedBadge}
          onPress={() => setIsLocked(false)}
          activeOpacity={0.8}
        >
          <Ionicons name="lock-closed" size={24} color={COLORS.accentRose} />
          <Text style={styles.lockedText}>Screen Locked • Tap to Unlock</Text>
        </TouchableOpacity>
      )}

      {/* Player HUD Controls */}
      {showControls && !isLocked && (
        <View style={styles.hudOverlay}>
          {/* Top Bar */}
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.topBtn}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>

            <Text style={styles.videoTitle} numberOfLines={1}>
              {title}
            </Text>

            <View style={styles.topRightActions}>
              <TouchableOpacity
                style={[
                  styles.topActionBtn,
                  backgroundAudioMode && { backgroundColor: COLORS.primary },
                ]}
                onPress={() => {
                  setBackgroundAudioMode(!backgroundAudioMode);
                  Alert.alert(
                    'Background Audio',
                    !backgroundAudioMode
                      ? 'Audio will continue playing when screen turns off.'
                      : 'Background audio mode turned off.'
                  );
                }}
              >
                <Ionicons name="headset-outline" size={20} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.topActionBtn} onPress={cycleResizeMode}>
                <MaterialCommunityIcons name="aspect-ratio" size={20} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.topActionBtn} onPress={toggleOrientation}>
                <Ionicons
                  name={isLandscape ? 'phone-portrait-outline' : 'phone-landscape-outline'}
                  size={20}
                  color="#fff"
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.topActionBtn}
                onPress={() => setIsLocked(true)}
              >
                <Ionicons name="lock-open-outline" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Center Playback Controls */}
          <View style={styles.centerControls}>
            <TouchableOpacity
              style={styles.skipButton}
              onPress={() => handleDoubleTap('left')}
            >
              <Ionicons name="play-back" size={28} color="#fff" />
              <Text style={styles.skipText}>-10s</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.mainPlayButton}
              onPress={() => {
                if (isPlaying) {
                  videoRef.current?.pauseAsync();
                } else {
                  videoRef.current?.playAsync();
                }
                resetControlsTimeout();
              }}
            >
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={38}
                color="#fff"
                style={!isPlaying ? { marginLeft: 4 } : undefined}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.skipButton}
              onPress={() => handleDoubleTap('right')}
            >
              <Ionicons name="play-forward" size={28} color="#fff" />
              <Text style={styles.skipText}>+10s</Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Bar */}
          <View style={styles.bottomBar}>
            {/* Scrubber / Progress Bar */}
            <View style={styles.scrubberContainer}>
              <View style={styles.scrubberTrack}>
                <View
                  style={[
                    styles.scrubberFill,
                    { width: `${Math.min(100, Math.max(0, progressPercent))}%` },
                  ]}
                />
              </View>
            </View>

            <View style={styles.bottomRow}>
              <Text style={styles.timeText}>
                {formatTimeMillis(positionMillis)} / {formatTimeMillis(durationMillis)}
              </Text>

              <View style={styles.bottomRight}>
                <TouchableOpacity style={styles.speedBtn} onPress={cycleSpeed}>
                  <Text style={styles.speedBtnText}>{playbackSpeed}x</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.bottomIconBtn} onPress={toggleOrientation}>
                  <Ionicons
                    name={isLandscape ? 'contract' : 'expand'}
                    size={20}
                    color="#fff"
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoContainer: {
    width: '100%',
    height: '100%',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  touchOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  gestureOverlay: {
    position: 'absolute',
    top: '40%',
    left: '50%',
    transform: [{ translateX: -60 }, { translateY: -40 }],
    zIndex: 100,
  },
  gestureBox: {
    width: 120,
    backgroundColor: 'rgba(0,0,0,0.85)',
    padding: SPACING.md,
    borderRadius: RADII.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  gestureText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
  },
  gestureSubText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  gestureBar: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    marginTop: 8,
    overflow: 'hidden',
  },
  gestureBarFill: {
    height: '100%',
    backgroundColor: COLORS.accentAmber,
  },
  lockedBadge: {
    position: 'absolute',
    top: 40,
    left: '50%',
    transform: [{ translateX: -100 }],
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.accentRose,
    zIndex: 200,
  },
  lockedText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  hudOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'space-between',
    padding: SPACING.md,
    zIndex: 50,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 8 : 24,
  },
  topBtn: {
    padding: 8,
  },
  videoTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
    marginHorizontal: SPACING.sm,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  topActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xl,
  },
  mainPlayButton: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.6,
    shadowRadius: 15,
  },
  skipButton: {
    alignItems: 'center',
    padding: SPACING.sm,
  },
  skipText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
  bottomBar: {
    paddingBottom: 16,
  },
  scrubberContainer: {
    paddingVertical: 10,
  },
  scrubberTrack: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  scrubberFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  bottomRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  speedBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.sm,
  },
  speedBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  bottomIconBtn: {
    padding: 6,
  },
});
