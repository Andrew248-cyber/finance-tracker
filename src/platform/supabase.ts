// Polyfills Supabase needs in React Native (from Supabase's Expo guide):
//  - URL: React Native's built-in URL class is incomplete.
//  - localStorage: where the session (login tokens) is persisted between launches.
import 'react-native-url-polyfill/auto';
import 'expo-sqlite/localStorage/install';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * The ONLY module that creates the Supabase client.
 *
 * Values come from .env.local (see .env.example). Expo inlines EXPO_PUBLIC_*
 * variables at build time, which is why they must be written out in full
 * here (`process.env.EXPO_PUBLIC_X`), not looked up dynamically.
 *
 * `null` when not configured, so the app can show a clear setup message
 * instead of crashing on startup.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase: SupabaseClient | null =
  url && publishableKey
    ? createClient(url, publishableKey, {
        auth: {
          storage: localStorage,
          autoRefreshToken: true, // keep the session alive while the app is open
          persistSession: true, // stay logged in after restarting the app
          detectSessionInUrl: false, // only relevant for web redirects
        },
      })
    : null;
