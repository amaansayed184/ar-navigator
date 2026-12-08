import 'react-native-url-polyfill/auto';
import { authTransport } from '@/utils/authTransport';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

// Create a custom storage adapter for Supabase to use Expo's SecureStore
// This ensures that our JWTs are stored securely in the device keychain instead of plain text AsyncStorage
const ExpoSecureStoreAdapter = {
  getItem: async (key: string) => {
    try {
      const chunkCountStr = await SecureStore.getItemAsync(`${key}_count`);
      if (!chunkCountStr) {
        // Fallback for legacy un-chunked storage
        return await SecureStore.getItemAsync(key);
      }
      const count = parseInt(chunkCountStr, 10);
      let value = '';
      for (let i = 0; i < count; i++) {
        const chunk = await SecureStore.getItemAsync(`${key}_${i}`);
        if (chunk) value += chunk;
      }
      return value;
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string) => {
    try {
      const CHUNK_SIZE = 2000;
      const chunkCount = Math.ceil(value.length / CHUNK_SIZE);
      await SecureStore.setItemAsync(`${key}_count`, chunkCount.toString());
      for (let i = 0; i < chunkCount; i++) {
        const chunk = value.substring(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        await SecureStore.setItemAsync(`${key}_${i}`, chunk);
      }
    } catch (e) {
      console.error('Failed to set SecureStore chunks', e);
    }
  },
  removeItem: async (key: string) => {
    try {
      const chunkCountStr = await SecureStore.getItemAsync(`${key}_count`);
      if (chunkCountStr) {
        const count = parseInt(chunkCountStr, 10);
        for (let i = 0; i < count; i++) {
          await SecureStore.deleteItemAsync(`${key}_${i}`);
        }
        await SecureStore.deleteItemAsync(`${key}_count`);
      }
      // Also delete the legacy key just in case
      await SecureStore.deleteItemAsync(key);
    } catch (e) {
      console.error('Failed to remove SecureStore chunks', e);
    }
  },
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY in environment variables.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: { fetch: authTransport.fetch },
  auth: {
    storage: ExpoSecureStoreAdapter as any,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
