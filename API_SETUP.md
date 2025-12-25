# API Setup Guide

## Current Configuration

Your computer's IP address: **192.168.31.34**

## Quick Setup

### For Android Emulator (Current Setting)
The API URL is set to: `http://10.0.2.2:3000/api`
This should work automatically.

### For Physical Device Testing

1. Open `src/constants/index.ts`
2. Find the `getApiBaseUrl()` function
3. Update the return value to use your IP:

**For Android Physical Device:**
```typescript
if (Platform.OS === 'android') {
  return 'http://192.168.31.34:3000/api';  // Use your computer's IP
}
```

**For iOS Physical Device:**
```typescript
// iOS simulator or web - use localhost
return 'http://192.168.31.34:3000/api';  // Use your computer's IP
```

4. Make sure:
   - Backend server is running on port 3000
   - Your phone and computer are on the same WiFi network
   - Firewall allows connections on port 3000

## Test Backend Connection

1. Make sure backend is running:
   ```bash
   cd Backend
   npm start
   ```

2. Test in browser:
   - Open: http://localhost:3000/health
   - Should see: {"success":true,"message":"Server is running"}

3. Test from phone:
   - Open: http://192.168.31.34:3000/health
   - Should see the same response

## Troubleshooting

If you still get network errors:

1. **Check backend is running**: `curl http://localhost:3000/health`
2. **Check CORS settings** in Backend/src/app.js
3. **Restart Expo**: Stop and run `npm start` again
4. **Clear cache**: `npm start -- --clear`
5. **Check firewall**: Make sure port 3000 is not blocked

