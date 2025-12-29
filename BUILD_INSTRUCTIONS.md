# APK Build Instructions

## Prerequisites
- Node.js installed
- Expo account (free at https://expo.dev)

## Step 1: Login to EAS
Run this command in your terminal:
```bash
npx eas-cli login
```
You'll be prompted to:
- Enter your email/username
- Enter your password
- Or create a new account if you don't have one

## Step 2: Build APK (Cloud Build - Recommended)
After logging in, run:
```bash
npx eas-cli build --platform android --profile preview
```

This will:
- Build your APK in the cloud (takes 10-20 minutes)
- Provide a download link when complete
- No Android SDK required on your machine

## Step 3: Download APK
Once the build completes, you'll get a URL to download the APK file.

---

## Alternative: Local Build (Requires Android SDK)

If you have Android Studio installed with Android SDK:

```bash
npx eas-cli build --platform android --profile preview --local
```

**Note:** Local builds require:
- Android Studio installed
- Android SDK configured
- JAVA_HOME environment variable set
- More setup time

---

## Build Profiles

The `eas.json` file includes three build profiles:

1. **preview** - For testing (APK format)
2. **production** - For release (APK format)
3. **development** - For development builds

Use `--profile preview` for testing APKs.

---

## Troubleshooting

If you encounter issues:
1. Make sure you're logged in: `npx eas-cli whoami`
2. Check your app.json configuration
3. Ensure all assets (icon.png, splash-icon.png, etc.) exist in the assets folder

