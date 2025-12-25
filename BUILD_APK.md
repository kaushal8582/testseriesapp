# How to Build APK for ExamZen App

## Prerequisites
1. Node.js installed
2. Expo account (free account works)
3. EAS CLI installed

## Step 1: Install EAS CLI
```bash
npm install -g eas-cli
```

## Step 2: Login to Expo
```bash
eas login
```
(If you don't have an account, create one at https://expo.dev)

## Step 3: Configure EAS (if not already done)
```bash
eas build:configure
```

## Step 4: Build APK

### Option A: Build Preview APK (Recommended for Testing)
```bash
eas build --platform android --profile preview
```

This will:
- Build an APK file
- Upload it to Expo servers
- Give you a download link

### Option B: Build Production APK
```bash
eas build --platform android --profile production
```

## Step 5: Download APK
After the build completes:
1. You'll get a URL in the terminal
2. Visit the URL or check your Expo dashboard: https://expo.dev/accounts/[your-username]/projects/examzen/builds
3. Download the APK file
4. Transfer to your Android phone
5. Enable "Install from Unknown Sources" in Android settings
6. Install the APK

## Alternative: Local Build (Advanced)
If you want to build locally (requires Android Studio):

```bash
eas build --platform android --profile preview --local
```

## Troubleshooting

### If build fails:
1. Check your `app.json` configuration
2. Ensure all dependencies are installed: `npm install`
3. Check Expo status: https://status.expo.dev

### If you get authentication errors:
```bash
eas logout
eas login
```

### To check build status:
```bash
eas build:list
```

## Notes
- First build may take 10-20 minutes
- Subsequent builds are faster
- APK file size: ~20-50 MB (depending on assets)
- Free Expo accounts have build limits, but enough for testing

