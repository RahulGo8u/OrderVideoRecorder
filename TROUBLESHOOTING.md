# Troubleshooting Guide

## Issue: Seeing Old Screen / "Open up App.tsx to start working"

This is usually a Metro bundler cache issue. Try these solutions:

### Solution 1: Clear Cache and Restart
```bash
# Stop the current server (Ctrl+C), then:
npx expo start --clear
```

### Solution 2: Full Reset
```bash
# Clear all caches
rm -rf node_modules/.cache
rm -rf .expo
npx expo start --clear
```

### Solution 3: Reload in Expo Go
- Shake your device (or press `Cmd+D` on iOS simulator / `Cmd+M` on Android emulator)
- Tap "Reload" or press `r` in the terminal

### Solution 4: Restart Expo Go App
- Close Expo Go completely
- Reopen it and scan the QR code again

## Web Support

⚠️ **Important**: This app uses native features that don't work on web:
- `expo-camera` - Camera access (web has limited support)
- `expo-sqlite` - SQLite database (doesn't work on web)
- `expo-file-system` - File system (web has different API)

**To run on web**, you would need to:
1. Add web-specific implementations
2. Use browser APIs instead of native modules
3. Handle platform-specific code

**Recommendation**: Test on iOS/Android devices or simulators for full functionality.

