# Test Series Mobile App

A complete React Native mobile application for a Test Series platform, similar to Testbook, built with Expo, TypeScript, and React Navigation.

## Features

### Authentication
- User registration and login
- JWT token-based authentication
- Persistent login with AsyncStorage
- Secure token management

### Home Screen
- Exam categories navigation
- Featured test series display
- Free tests highlighting
- Pull-to-refresh functionality

### Exam & Test Management
- Browse exams by category
- Search and filter exams
- Language filtering
- Test list with detailed information
- Free/Locked test indicators

### Test Taking Experience
- Comprehensive test instructions
- Real-time test player with timer
- Question navigation
- Answer selection and saving
- Auto-submit on time completion
- Submit confirmation modal

### Results & Analytics
- Detailed test results
- Score breakdown (Correct/Wrong/Skipped)
- Accuracy percentage
- Performance metrics
- Answer distribution chart
- Rank display

### Profile & Performance
- User profile management
- Performance summary
- Test attempt history
- Recent attempts tracking
- Statistics visualization

## Tech Stack

- **React Native** (Expo)
- **TypeScript** - Type safety throughout
- **React Navigation** - Stack and Tab navigation
- **Axios** - HTTP client with interceptors
- **Context API** - State management
- **AsyncStorage** - Local data persistence
- **React Native Chart Kit** - Data visualization

## Project Structure

```
frontend/
├── src/
│   ├── api/              # API service layer
│   │   ├── client.ts     # Axios instance with interceptors
│   │   ├── auth.ts       # Authentication APIs
│   │   ├── exam.ts       # Exam APIs
│   │   ├── test.ts       # Test APIs
│   │   ├── question.ts   # Question APIs
│   │   ├── testAttempt.ts # Test attempt APIs
│   │   └── user.ts       # User APIs
│   ├── components/       # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Card.tsx
│   │   ├── Badge.tsx
│   │   └── Loading.tsx
│   ├── constants/        # App constants
│   │   └── index.ts
│   ├── context/          # Context providers
│   │   └── AuthContext.tsx
│   ├── navigation/       # Navigation setup
│   │   └── AppNavigator.tsx
│   ├── screens/          # Screen components
│   │   ├── LoginScreen.tsx
│   │   ├── RegisterScreen.tsx
│   │   ├── HomeScreen.tsx
│   │   ├── ExamListScreen.tsx
│   │   ├── TestListScreen.tsx
│   │   ├── TestInstructionScreen.tsx
│   │   ├── TestPlayerScreen.tsx
│   │   ├── ResultScreen.tsx
│   │   ├── ProfileScreen.tsx
│   │   └── TestAttemptHistoryScreen.tsx
│   ├── types/           # TypeScript types
│   │   └── index.ts
│   ├── utils/           # Utility functions
│   │   └── storage.ts
│   └── App.tsx          # App entry point
├── App.tsx
├── package.json
├── tsconfig.json
└── README.md
```

## Installation

1. **Navigate to frontend directory**
   ```bash
   cd frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure API URL**
   Edit `src/constants/index.ts` and update `API_BASE_URL`:
   ```typescript
   export const API_BASE_URL = 'http://your-backend-url/api';
   ```

4. **Start the development server**
   ```bash
   npm start
   ```

5. **Run on device/emulator**
   - Press `i` for iOS simulator
   - Press `a` for Android emulator
   - Scan QR code with Expo Go app on your phone

## Configuration

### API Configuration

Update the API base URL in `src/constants/index.ts`:

```typescript
export const API_BASE_URL = __DEV__
  ? 'http://localhost:3000/api'  // Development
  : 'https://your-production-api.com/api';  // Production
```

For Android emulator, use `http://10.0.2.2:3000/api` instead of `localhost`.

For iOS simulator, `localhost` works fine.

For physical devices, use your computer's IP address: `http://YOUR_IP:3000/api`

## Features Implementation

### Authentication Flow
- Login/Register screens with validation
- JWT token storage in AsyncStorage
- Automatic token refresh
- Persistent login on app restart

### Test Taking Flow
1. Browse exams and tests
2. View test instructions
3. Start test (creates attempt)
4. Answer questions with timer
5. Submit test
6. View detailed results

### State Management
- Context API for authentication state
- Local state for screen-specific data
- AsyncStorage for persistence

## API Integration

The app integrates with the backend API through:
- Centralized API client with interceptors
- Automatic token injection
- Error handling
- Network error management

## Dummy Data Fallback

The app includes dummy data fallback for:
- Exams list
- Tests list
- Offline development

## Future Enhancements

- Subscription integration UI
- Push notifications
- Offline mode
- Test scheduling
- Advanced analytics
- Social features
- Dark mode

## Development

### Running on Different Platforms

```bash
# iOS
npm run ios

# Android
npm run android

# Web
npm run web
```

### Building for Production

```bash
# Build for iOS
expo build:ios

# Build for Android
expo build:android
```

## Troubleshooting

### API Connection Issues

1. **Android Emulator**: Use `10.0.2.2` instead of `localhost`
2. **Physical Device**: Use your computer's IP address
3. **CORS Issues**: Ensure backend CORS is configured correctly

### Common Issues

- **Module not found**: Run `npm install` again
- **Metro bundler issues**: Clear cache with `expo start -c`
- **TypeScript errors**: Check `tsconfig.json` configuration

## License

ISC

## Support

For issues and questions, please contact the development team.

