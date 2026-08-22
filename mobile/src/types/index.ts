export interface PlatformInfo {
  name: string;
  key: string;
  color: string;
  icon: string;
}

export interface MediaFormat {
  format_id: string;
  quality: string;
  resolution?: string;
  height?: number;
  width?: number;
  fps?: number;
  bitrate?: string;
  bitrate_num?: number;
  ext: string;
  filesize: number | null;
  filesize_formatted: string;
  has_audio: boolean;
  has_video: boolean;
  is_audio_only: boolean;
  url: string;
  vcodec?: string;
  acodec?: string;
}

export interface ExtractedMedia {
  success: boolean;
  title: string;
  description: string;
  thumbnail: string;
  duration: number;
  duration_formatted: string;
  uploader: string;
  view_count: number;
  platform: PlatformInfo;
  webpage_url: string;
  best_direct_url: string | null;
  videos: MediaFormat[];
  audios: MediaFormat[];
  total_formats: number;
  error?: string;
}

export type DownloadStatus = 'queued' | 'downloading' | 'paused' | 'completed' | 'failed' | 'cancelled';

export interface DownloadItem {
  id: string;
  title: string;
  sourceUrl: string;
  streamUrl: string;
  localUri: string;
  thumbnail: string;
  quality: string;
  ext: string;
  isAudioOnly: boolean;
  platform: string;
  platformColor?: string;
  duration: number;
  progress: number; // 0 to 1
  totalBytes: number;
  downloadedBytes: number;
  speed: string; // e.g. "2.4 MB/s"
  status: DownloadStatus;
  createdAt: number;
  completedAt?: number;
  error?: string;
}

export interface LocalMediaItem {
  id: string;
  uri: string;
  filename: string;
  mediaType: 'video' | 'audio';
  duration: number; // in seconds
  size: number; // in bytes
  modificationTime: number;
  width?: number;
  height?: number;
  albumId?: string;
  artist?: string;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type EqualizerPreset = 
  | 'Flat' 
  | 'Bass Boost' 
  | 'Treble Boost' 
  | 'Vocal Boost' 
  | 'Electronic' 
  | 'Rock' 
  | 'Pop' 
  | 'Classical';

export interface VaultItem {
  id: string;
  title: string;
  uri: string;
  mediaType: 'video' | 'audio' | 'image';
  size: number;
  dateAdded: number;
  thumbnail?: string;
}
