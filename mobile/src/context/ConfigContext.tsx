import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ConfigContextType {
  backendUrl: string;
  setBackendUrl: (url: string) => Promise<void>;
  autoClipboard: boolean;
  setAutoClipboard: (enabled: boolean) => Promise<void>;
  defaultQuality: string;
  setDefaultQuality: (quality: string) => Promise<void>;
  isCustomUrl: boolean;
  resetToDefaultUrl: () => Promise<void>;
}

// Default fallback Render API or Localhost
const DEFAULT_BACKEND_URL = 'https://stratton-all-media-api.onrender.com';
const LOCAL_DEV_URL = 'http://10.0.2.2:8000'; // Standard Android Emulator Localhost bridge

const ConfigContext = createContext<ConfigContextType | undefined>(undefined);

export const ConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [backendUrl, setBackendUrlState] = useState<string>(DEFAULT_BACKEND_URL);
  const [autoClipboard, setAutoClipboardState] = useState<boolean>(true);
  const [defaultQuality, setDefaultQualityState] = useState<string>('720p');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const savedUrl = await AsyncStorage.getItem('@sam_backend_url');
      if (savedUrl) setBackendUrlState(savedUrl);

      const savedAutoClip = await AsyncStorage.getItem('@sam_auto_clipboard');
      if (savedAutoClip !== null) setAutoClipboardState(savedAutoClip === 'true');

      const savedQuality = await AsyncStorage.getItem('@sam_default_quality');
      if (savedQuality) setDefaultQualityState(savedQuality);
    } catch (e) {
      console.warn('Failed to load settings from storage', e);
    }
  };

  const setBackendUrl = async (url: string) => {
    const cleanUrl = url.trim().replace(/\/+$/, '');
    setBackendUrlState(cleanUrl);
    await AsyncStorage.setItem('@sam_backend_url', cleanUrl);
  };

  const setAutoClipboard = async (enabled: boolean) => {
    setAutoClipboardState(enabled);
    await AsyncStorage.setItem('@sam_auto_clipboard', enabled ? 'true' : 'false');
  };

  const setDefaultQuality = async (quality: string) => {
    setDefaultQualityState(quality);
    await AsyncStorage.setItem('@sam_default_quality', quality);
  };

  const resetToDefaultUrl = async () => {
    setBackendUrlState(DEFAULT_BACKEND_URL);
    await AsyncStorage.removeItem('@sam_backend_url');
  };

  return (
    <ConfigContext.Provider
      value={{
        backendUrl,
        setBackendUrl,
        autoClipboard,
        setAutoClipboard,
        defaultQuality,
        setDefaultQuality,
        isCustomUrl: backendUrl !== DEFAULT_BACKEND_URL,
        resetToDefaultUrl,
      }}
    >
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useConfig must be used within a ConfigProvider');
  }
  return context;
};
