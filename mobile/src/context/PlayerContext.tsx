import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { LocalMediaItem, DownloadItem, RepeatMode, EqualizerPreset } from '../types';

export type PlayableItem = LocalMediaItem | DownloadItem | {
  id: string;
  uri: string;
  title?: string;
  filename?: string;
  duration?: number;
  thumbnail?: string;
  mediaType?: 'video' | 'audio';
  isAudioOnly?: boolean;
};

interface PlayerContextType {
  currentTrack: PlayableItem | null;
  isPlaying: boolean;
  positionMillis: number;
  durationMillis: number;
  playbackSpeed: number;
  repeatMode: RepeatMode;
  isShuffle: boolean;
  equalizerPreset: EqualizerPreset;
  queue: PlayableItem[];
  queueIndex: number;
  sleepTimerRemaining: number | null; // seconds
  
  // Actions
  playTrack: (item: PlayableItem, newQueue?: PlayableItem[]) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  seekTo: (positionMillis: number) => Promise<void>;
  skipNext: () => Promise<void>;
  skipPrev: () => Promise<void>;
  setPlaybackSpeed: (speed: number) => Promise<void>;
  setRepeatMode: (mode: RepeatMode) => void;
  toggleShuffle: () => void;
  setEqualizerPreset: (preset: EqualizerPreset) => void;
  setSleepTimer: (minutes: number | null) => void;
  closeMiniPlayer: () => Promise<void>;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTrack, setCurrentTrack] = useState<PlayableItem | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [positionMillis, setPositionMillis] = useState<number>(0);
  const [durationMillis, setDurationMillis] = useState<number>(0);
  const [playbackSpeed, setSpeedState] = useState<number>(1.0);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [equalizerPreset, setEqualizerPreset] = useState<EqualizerPreset>('Flat');
  const [queue, setQueue] = useState<PlayableItem[]>([]);
  const [queueIndex, setQueueIndex] = useState<number>(0);
  const [sleepTimerRemaining, setSleepTimerRemaining] = useState<number | null>(null);

  const soundRef = useRef<Audio.Sound | null>(null);
  const sleepTimerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Configure audio mode for background playback
    Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    }).catch((e) => console.warn('Audio mode error:', e));

    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
      }
      if (sleepTimerIntervalRef.current) {
        clearInterval(sleepTimerIntervalRef.current);
      }
    };
  }, []);

  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) {
      if (status.error) {
        console.warn(`Playback error: ${status.error}`);
      }
      return;
    }

    setIsPlaying(status.isPlaying);
    setPositionMillis(status.positionMillis);
    setDurationMillis(status.durationMillis || 0);

    if (status.didJustFinish && !status.isLooping) {
      handleTrackEnd();
    }
  };

  const handleTrackEnd = () => {
    if (repeatMode === 'one') {
      seekTo(0);
      resume();
    } else if (repeatMode === 'all' || queueIndex < queue.length - 1) {
      skipNext();
    } else {
      setIsPlaying(false);
    }
  };

  const playTrack = async (item: PlayableItem, newQueue?: PlayableItem[]) => {
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      const mediaUri = ('localUri' in item && item.localUri) ? item.localUri : item.uri;
      if (!mediaUri) return;

      const { sound } = await Audio.Sound.createAsync(
        { uri: mediaUri },
        { shouldPlay: true, rate: playbackSpeed, shouldCorrectPitch: true },
        onPlaybackStatusUpdate
      );

      soundRef.current = sound;
      setCurrentTrack(item);
      setIsPlaying(true);

      if (newQueue && newQueue.length > 0) {
        setQueue(newQueue);
        const idx = newQueue.findIndex((q) => q.id === item.id);
        setQueueIndex(idx >= 0 ? idx : 0);
      } else if (queue.length === 0) {
        setQueue([item]);
        setQueueIndex(0);
      }
    } catch (error) {
      console.error('Error playing track:', error);
    }
  };

  const togglePlayPause = async () => {
    if (!soundRef.current) return;
    try {
      if (isPlaying) {
        await soundRef.current.pauseAsync();
      } else {
        await soundRef.current.playAsync();
      }
    } catch (e) {
      console.warn('Error toggling play/pause:', e);
    }
  };

  const pause = async () => {
    if (soundRef.current && isPlaying) {
      try {
        await soundRef.current.pauseAsync();
      } catch (e) {}
    }
  };

  const resume = async () => {
    if (soundRef.current && !isPlaying) {
      try {
        await soundRef.current.playAsync();
      } catch (e) {}
    }
  };

  const seekTo = async (position: number) => {
    if (soundRef.current) {
      try {
        await soundRef.current.setPositionAsync(position);
        setPositionMillis(position);
      } catch (e) {}
    }
  };

  const setPlaybackSpeed = async (speed: number) => {
    setSpeedState(speed);
    if (soundRef.current) {
      try {
        await soundRef.current.setRateAsync(speed, true);
      } catch (e) {}
    }
  };

  const skipNext = async () => {
    if (queue.length === 0) return;
    let nextIndex = queueIndex + 1;
    if (isShuffle) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else if (nextIndex >= queue.length) {
      nextIndex = 0;
    }

    setQueueIndex(nextIndex);
    const nextItem = queue[nextIndex];
    if (nextItem) {
      await playTrack(nextItem);
    }
  };

  const skipPrev = async () => {
    if (queue.length === 0) return;
    // If more than 3 seconds in, restart track
    if (positionMillis > 3000) {
      await seekTo(0);
      return;
    }

    let prevIndex = queueIndex - 1;
    if (prevIndex < 0) {
      prevIndex = queue.length - 1;
    }

    setQueueIndex(prevIndex);
    const prevItem = queue[prevIndex];
    if (prevItem) {
      await playTrack(prevItem);
    }
  };

  const toggleShuffle = () => {
    setIsShuffle(!isShuffle);
  };

  const setSleepTimer = (minutes: number | null) => {
    if (sleepTimerIntervalRef.current) {
      clearInterval(sleepTimerIntervalRef.current);
      sleepTimerIntervalRef.current = null;
    }

    if (!minutes || minutes <= 0) {
      setSleepTimerRemaining(null);
      return;
    }

    let remaining = minutes * 60;
    setSleepTimerRemaining(remaining);

    sleepTimerIntervalRef.current = setInterval(() => {
      remaining -= 1;
      setSleepTimerRemaining(remaining);
      if (remaining <= 0) {
        if (sleepTimerIntervalRef.current) clearInterval(sleepTimerIntervalRef.current);
        setSleepTimerRemaining(null);
        pause();
      }
    }, 1000);
  };

  const closeMiniPlayer = async () => {
    if (soundRef.current) {
      await soundRef.current.unloadAsync().catch(() => {});
      soundRef.current = null;
    }
    setCurrentTrack(null);
    setIsPlaying(false);
    setPositionMillis(0);
    setDurationMillis(0);
  };

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        isPlaying,
        positionMillis,
        durationMillis,
        playbackSpeed,
        repeatMode,
        isShuffle,
        equalizerPreset,
        queue,
        queueIndex,
        sleepTimerRemaining,
        playTrack,
        togglePlayPause,
        pause,
        resume,
        seekTo,
        skipNext,
        skipPrev,
        setPlaybackSpeed,
        setRepeatMode,
        toggleShuffle,
        setEqualizerPreset,
        setSleepTimer,
        closeMiniPlayer,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
};
