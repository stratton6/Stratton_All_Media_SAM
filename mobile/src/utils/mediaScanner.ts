import * as MediaLibrary from 'expo-media-library';
import { LocalMediaItem } from '../types';

export async function requestMediaPermissions(): Promise<boolean> {
  try {
    const { status } = await MediaLibrary.requestPermissionsAsync(true);
    return status === 'granted';
  } catch (e) {
    console.warn('Error requesting media permissions:', e);
    return false;
  }
}

export async function checkMediaPermissions(): Promise<boolean> {
  try {
    const { status } = await MediaLibrary.getPermissionsAsync();
    return status === 'granted';
  } catch (e) {
    return false;
  }
}

export async function scanDeviceVideos(limit: number = 100): Promise<LocalMediaItem[]> {
  const hasPerm = await checkMediaPermissions();
  if (!hasPerm) {
    const granted = await requestMediaPermissions();
    if (!granted) return [];
  }

  try {
    const assets = await MediaLibrary.getAssetsAsync({
      mediaType: MediaLibrary.MediaType.video,
      sortBy: [MediaLibrary.SortBy.creationTime],
      first: limit,
    });

    return assets.assets.map((asset) => ({
      id: asset.id,
      uri: asset.uri,
      filename: asset.filename,
      mediaType: 'video',
      duration: Math.round(asset.duration || 0),
      size: 0, // Asset size may be queried via FileSystem if required
      modificationTime: asset.modificationTime || Date.now(),
      width: asset.width,
      height: asset.height,
      albumId: asset.albumId,
    }));
  } catch (error) {
    console.error('Failed to scan videos:', error);
    return [];
  }
}

export async function scanDeviceAudios(limit: number = 100): Promise<LocalMediaItem[]> {
  const hasPerm = await checkMediaPermissions();
  if (!hasPerm) {
    const granted = await requestMediaPermissions();
    if (!granted) return [];
  }

  try {
    const assets = await MediaLibrary.getAssetsAsync({
      mediaType: MediaLibrary.MediaType.audio,
      sortBy: [MediaLibrary.SortBy.creationTime],
      first: limit,
    });

    return assets.assets.map((asset) => ({
      id: asset.id,
      uri: asset.uri,
      filename: asset.filename,
      mediaType: 'audio',
      duration: Math.round(asset.duration || 0),
      size: 0,
      modificationTime: asset.modificationTime || Date.now(),
      albumId: asset.albumId,
      artist: 'Local Music',
    }));
  } catch (error) {
    console.error('Failed to scan audio files:', error);
    return [];
  }
}

export async function saveFileToGallery(fileUri: string): Promise<boolean> {
  try {
    const hasPerm = await checkMediaPermissions();
    if (!hasPerm) {
      const granted = await requestMediaPermissions();
      if (!granted) return false;
    }
    const asset = await MediaLibrary.createAssetAsync(fileUri);
    await MediaLibrary.createAlbumAsync('Stratton Media', asset, false);
    return true;
  } catch (e) {
    console.warn('Failed to save to gallery:', e);
    return false;
  }
}
