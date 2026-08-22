import axios from 'axios';
import { ExtractedMedia } from '../types';

export const createApiClient = (baseURL: string) => {
  const instance = axios.create({
    baseURL: baseURL.replace(/\/+$/, ''),
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  return {
    async checkHealth() {
      try {
        const response = await instance.get('/api/health/');
        return response.data;
      } catch (error: any) {
        throw new Error(error.response?.data?.error || error.message || 'Cannot reach SAM backend');
      }
    },

    async getPlatforms() {
      try {
        const response = await instance.get('/api/platforms/');
        return response.data;
      } catch (error: any) {
        throw new Error(error.response?.data?.error || error.message || 'Failed to fetch platforms');
      }
    },

    async extractMedia(url: string): Promise<ExtractedMedia> {
      try {
        const response = await instance.post<ExtractedMedia>('/api/extract/', { url });
        return response.data;
      } catch (error: any) {
        const errMsg = error.response?.data?.error || error.message || 'Failed to extract media';
        throw new Error(errMsg);
      }
    },

    async batchExtract(urls: string[]) {
      try {
        const response = await instance.post('/api/batch-extract/', { urls });
        return response.data;
      } catch (error: any) {
        throw new Error(error.response?.data?.error || error.message || 'Failed batch extraction');
      }
    },

    getProxyStreamUrl(mediaUrl: string, filename: string) {
      return `${instance.defaults.baseURL}/api/stream/?url=${encodeURIComponent(mediaUrl)}&filename=${encodeURIComponent(filename)}`;
    },
  };
};
