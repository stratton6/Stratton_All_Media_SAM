import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { DownloadItem, DownloadStatus } from '../types';
import { sanitizeFilename } from '../utils/formatters';
import { saveFileToGallery } from '../utils/mediaScanner';

interface StartDownloadParams {
  title: string;
  sourceUrl: string;
  streamUrl: string;
  quality: string;
  ext: string;
  isAudioOnly: boolean;
  platform: string;
  platformColor?: string;
  thumbnail: string;
  duration: number;
}

interface DownloadContextType {
  downloads: DownloadItem[];
  activeDownloads: DownloadItem[];
  completedDownloads: DownloadItem[];
  startDownload: (params: StartDownloadParams) => Promise<string>;
  pauseDownload: (id: string) => Promise<void>;
  resumeDownload: (id: string) => Promise<void>;
  cancelDownload: (id: string) => Promise<void>;
  deleteDownload: (id: string, removeFile?: boolean) => Promise<void>;
  clearCompleted: () => Promise<void>;
  saveToDeviceGallery: (id: string) => Promise<boolean>;
}

const DownloadContext = createContext<DownloadContextType | undefined>(undefined);

const STORAGE_KEY = '@sam_download_history_v2';

export const DownloadProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const downloadResumables = useRef<{ [key: string]: FileSystem.DownloadResumable }>({});
  const lastProgressRef = useRef<{ [key: string]: { bytes: number; time: number } }>({});

  useEffect(() => {
    loadHistory();
  }, []);

  const saveHistory = async (items: DownloadItem[]) => {
    try {
      const completed = items.filter((item) => item.status === 'completed');
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
    } catch (e) {
      console.warn('Error saving download history:', e);
    }
  };

  const loadHistory = async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed: DownloadItem[] = JSON.parse(data);
        setDownloads(parsed);
      }
    } catch (e) {
      console.warn('Error loading download history:', e);
    }
  };

  const startDownload = async (params: StartDownloadParams): Promise<string> => {
    const id = `dl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const safeTitle = sanitizeFilename(params.title);
    const filename = `${safeTitle}_${Date.now()}.${params.ext}`;
    const destinationUri = `${FileSystem.documentDirectory}${filename}`;

    const newItem: DownloadItem = {
      id,
      title: params.title,
      sourceUrl: params.sourceUrl,
      streamUrl: params.streamUrl,
      localUri: destinationUri,
      thumbnail: params.thumbnail,
      quality: params.quality,
      ext: params.ext,
      isAudioOnly: params.isAudioOnly,
      platform: params.platform,
      platformColor: params.platformColor,
      duration: params.duration,
      progress: 0,
      totalBytes: 0,
      downloadedBytes: 0,
      speed: '0 KB/s',
      status: 'downloading',
      createdAt: Date.now(),
    };

    setDownloads((prev) => [newItem, ...prev]);
    lastProgressRef.current[id] = { bytes: 0, time: Date.now() };

    const callback = (downloadProgress: FileSystem.DownloadProgressData) => {
      const { totalBytesWritten, totalBytesExpectedToWrite } = downloadProgress;
      const progress = totalBytesExpectedToWrite > 0 ? totalBytesWritten / totalBytesExpectedToWrite : 0;

      // Speed calculation
      const now = Date.now();
      const last = lastProgressRef.current[id] || { bytes: 0, time: now };
      const timeDiff = (now - last.time) / 1000;
      let speedText = '0 KB/s';

      if (timeDiff >= 0.5) {
        const bytesDiff = totalBytesWritten - last.bytes;
        const bytesPerSec = bytesDiff / timeDiff;
        if (bytesPerSec >= 1024 * 1024) {
          speedText = `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
        } else {
          speedText = `${Math.round(bytesPerSec / 1024)} KB/s`;
        }
        lastProgressRef.current[id] = { bytes: totalBytesWritten, time: now };
      }

      setDownloads((prev) =>
        prev.map((item) => {
          if (item.id === id) {
            return {
              ...item,
              progress,
              downloadedBytes: totalBytesWritten,
              totalBytes: totalBytesExpectedToWrite,
              speed: speedText || item.speed,
            };
          }
          return item;
        })
      );
    };

    try {
      const downloadResumable = FileSystem.createDownloadResumable(
        params.streamUrl,
        destinationUri,
        {},
        callback
      );

      downloadResumables.current[id] = downloadResumable;
      const result = await downloadResumable.downloadAsync();

      if (result && result.uri) {
        // Auto-save to photo gallery/library if it's a video
        try {
          await saveFileToGallery(result.uri);
        } catch (e) {
          console.log('Saved to app sandbox, gallery optional');
        }

        setDownloads((prev) => {
          const updated = prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'completed' as DownloadStatus,
                  progress: 1,
                  completedAt: Date.now(),
                  speed: 'Done',
                  localUri: result.uri,
                }
              : item
          );
          saveHistory(updated);
          return updated;
        });

        Alert.alert('Download Finished', `"${params.title}" has been downloaded successfully.`);
      }
    } catch (error: any) {
      console.error('Download error:', error);
      setDownloads((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: 'failed' as DownloadStatus,
                error: error.message || 'Download interrupted',
              }
            : item
        )
      );
    }

    return id;
  };

  const pauseDownload = async (id: string) => {
    const resumable = downloadResumables.current[id];
    if (resumable) {
      try {
        await resumable.pauseAsync();
        setDownloads((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: 'paused' as DownloadStatus } : item))
        );
      } catch (e) {
        console.warn('Error pausing download:', e);
      }
    }
  };

  const resumeDownload = async (id: string) => {
    const resumable = downloadResumables.current[id];
    if (resumable) {
      try {
        setDownloads((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: 'downloading' as DownloadStatus } : item))
        );
        await resumable.resumeAsync();
      } catch (e) {
        console.warn('Error resuming download:', e);
      }
    }
  };

  const cancelDownload = async (id: string) => {
    const resumable = downloadResumables.current[id];
    if (resumable) {
      try {
        await resumable.cancelAsync();
      } catch (e) {}
    }
    delete downloadResumables.current[id];

    setDownloads((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      saveHistory(updated);
      return updated;
    });
  };

  const deleteDownload = async (id: string, removeFile: boolean = true) => {
    const target = downloads.find((d) => d.id === id);
    if (target && removeFile && target.localUri) {
      try {
        await FileSystem.deleteAsync(target.localUri, { idempotent: true });
      } catch (e) {}
    }

    setDownloads((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      saveHistory(updated);
      return updated;
    });
  };

  const clearCompleted = async () => {
    setDownloads((prev) => {
      const remaining = prev.filter((item) => item.status !== 'completed');
      saveHistory(remaining);
      return remaining;
    });
  };

  const saveToDeviceGallery = async (id: string): Promise<boolean> => {
    const item = downloads.find((d) => d.id === id);
    if (!item || !item.localUri) return false;
    return await saveFileToGallery(item.localUri);
  };

  const activeDownloads = downloads.filter((d) => d.status === 'downloading' || d.status === 'paused');
  const completedDownloads = downloads.filter((d) => d.status === 'completed');

  return (
    <DownloadContext.Provider
      value={{
        downloads,
        activeDownloads,
        completedDownloads,
        startDownload,
        pauseDownload,
        resumeDownload,
        cancelDownload,
        deleteDownload,
        clearCompleted,
        saveToDeviceGallery,
      }}
    >
      {children}
    </DownloadContext.Provider>
  );
};

export const useDownloads = () => {
  const context = useContext(DownloadContext);
  if (!context) {
    throw new Error('useDownloads must be used within a DownloadProvider');
  }
  return context;
};
