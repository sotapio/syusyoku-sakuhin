import Constants from 'expo-constants';
import { Platform } from 'react-native';

const getApiUrl = () => {
    // 1. If explicitly set in environment (e.g. production build)
    if (process.env.EXPO_PUBLIC_API_URL) {
        return process.env.EXPO_PUBLIC_API_URL;
    }

    // 2. If running in browser, assume localhost
    if (Platform.OS === 'web') {
        return 'http://localhost:3000';
    }

    // 3. If running in Expo Go (Development), try to derive IP from packager host
    // Constants.expoConfig.hostUri contains "IP:PORT" of the Metro bundler
    const hostUri = Constants.expoConfig?.hostUri;
    if (hostUri) {
        const ip = hostUri.split(':')[0];
        // Only valid if backend is running on same machine on port 3000
        return `http://${ip}:3000`; 
    }

    // 4. Fallback for Simulators (Android Emulator uses 10.0.2.2 usually, iOS uses localhost)
    if (Platform.OS === 'android') {
        return 'http://10.0.2.2:3000';
    }
    
    return 'http://localhost:3000';
};

export const API_URL = getApiUrl();
