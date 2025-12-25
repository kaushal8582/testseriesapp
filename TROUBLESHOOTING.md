# Troubleshooting Network Errors

## Registration/Login Network Error

If you're getting "Network error. Please check your connection" when trying to register or login, follow these steps:

### 1. Check Backend Server is Running

Make sure your backend server is running:
```bash
cd Backend  # or wherever your backend is
npm start
# Server should be running on http://localhost:3000
```

### 2. Update API URL Based on Your Device

The API URL is configured in `src/constants/index.ts`. Update it based on your setup:

#### For Android Emulator:
```typescript
export const API_BASE_URL = 'http://10.0.2.2:3000/api';
```

#### For iOS Simulator:
```typescript
export const API_BASE_URL = 'http://localhost:3000/api';
```

#### For Physical Device (Phone/Tablet):
1. Find your computer's IP address:
   - **macOS/Linux**: Run `ifconfig | grep "inet " | grep -v 127.0.0.1`
   - **Windows**: Run `ipconfig` and look for IPv4 Address
   - Example IP: `192.168.1.100`

2. Update the API URL:
   ```typescript
   export const API_BASE_URL = 'http://192.168.1.100:3000/api';
   ```

3. **Important**: Make sure your phone and computer are on the same WiFi network!

### 3. Check Backend CORS Settings

In `Backend/src/app.js`, make sure CORS allows your frontend:
```javascript
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*', // Should allow all in dev
    credentials: true,
  })
);
```

### 4. Test Backend Connection

Test if backend is accessible:
- Open browser and go to: `http://localhost:3000/health`
- Should see: `{"success":true,"message":"Server is running",...}`

### 5. Check Firewall

Make sure your firewall isn't blocking port 3000.

### Quick Fix Steps:

1. **Stop the Expo app** (Ctrl+C in terminal)
2. **Update API URL** in `src/constants/index.ts` based on your device
3. **Restart Expo**: `npm start`
4. **Clear cache**: `npm start -- --clear`

### Common Issues:

- **Android Emulator**: Must use `10.0.2.2` instead of `localhost`
- **Physical Device**: Must use your computer's IP address, not `localhost`
- **Different Networks**: Phone and computer must be on same WiFi
- **Backend Not Running**: Start backend server first
- **Port Blocked**: Check if port 3000 is available

