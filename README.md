<<<<<<< HEAD
# 💬 Wee - Real-Time Chat Platform

A modern, production-ready real-time chat application with notifications, built with React, Node.js, MongoDB, and Socket.IO.

Wee blends premium messaging polish with real-time performance. Ultra-low latency, waveform voice notes, and presence cues make updates feel human yet precise. Media sharing is instant, group controls stay intuitive, and enterprise security keeps every exchange confident. Teams align faster, share richer context, and feel supported end to end more.

![Wee Logo](https://via.placeholder.com/200x200?text=Wee)

## ✨ Features

### 🔐 Authentication
- User registration and login
- JWT Access & Refresh token flow
- Secure password hashing with bcrypt
- Token refresh mechanism
- Protected routes

### 👤 User Management
- Profile management (username, bio, avatar)
- Online/Offline presence tracking
- Last seen timestamps
- User search functionality

### 💬 Chat Features
- **One-to-One Chat**: Private messaging between users
- **Group Chat**: Create and manage group conversations
- **Real-Time Messaging**: Instant message delivery via Socket.IO
- **Typing Indicators**: See when someone is typing
- **Read Receipts**: Message status (sent, delivered, seen)
- **File Sharing**: Support for images, videos, and PDFs
- **Message Pagination**: Efficient message loading

### 🔔 Notifications
- Firebase Cloud Messaging (FCM) integration
- Push notifications for new messages
- Background notification handling

### 🎨 Modern UI/UX
- Beautiful, responsive design
- Dark & Light theme support
- Smooth animations (Framer Motion)
- Mobile-friendly interface
- Real-time presence indicators

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** - Build tool
- **TailwindCSS** - Styling
- **Zustand** - State management
- **Socket.IO Client** - Real-time communication
- **Framer Motion** - Animations
- **React Router** - Routing
- **Axios** - HTTP client

### Backend
- **Node.js** with Express
- **TypeScript** - Type safety
- **MongoDB** with Mongoose
- **Socket.IO** - WebSocket server
- **JWT** - Authentication
- **Firebase Admin SDK** - Push notifications
- **Multer** - File uploads

## 📋 Prerequisites

- Node.js 18+ and npm/yarn
- MongoDB (local or MongoDB Atlas)
- Firebase project (for push notifications - optional)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd wee
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` directory:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/wee
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY=your-firebase-private-key
FIREBASE_CLIENT_EMAIL=your-firebase-client-email
UPLOAD_DIR=./uploads
FRONTEND_URL=http://localhost:5173
```

**Note**: For Firebase (optional):
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Go to Project Settings > Service Accounts
4. Generate a new private key
5. Copy the values to your `.env` file

### 3. Frontend Setup

```bash
cd ../frontend
npm install
```

Create a `.env` file in the `frontend` directory:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 4. Start MongoDB

Make sure MongoDB is running:

```bash
# If using local MongoDB
mongod

# Or use MongoDB Atlas connection string in .env
```

### 5. Run the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api

## 📁 Project Structure

```
wee/
├── backend/
│   ├── src/
│   │   ├── config/          # Database, Firebase config
│   │   ├── controllers/      # Route controllers
│   │   ├── middleware/       # Auth, upload middleware
│   │   ├── models/          # MongoDB models
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic (notifications)
│   │   ├── sockets/         # Socket.IO handlers
│   │   ├── utils/          # JWT utilities
│   │   └── server.ts       # Express server
│   ├── uploads/            # Uploaded files
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── ui/        # Reusable UI components
│   │   │   └── chat/      # Chat-specific components
│   │   ├── hooks/         # Custom React hooks
│   │   ├── lib/           # API, Socket clients
│   │   ├── pages/         # Page components
│   │   ├── services/      # API service functions
│   │   ├── store/         # Zustand stores
│   │   └── App.tsx        # Main app component
│   └── package.json
│
└── README.md
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users/:userId` - Get user by ID
- `PUT /api/users/profile` - Update profile
- `GET /api/users/search?query=...` - Search users
- `POST /api/users/device-token` - Add device token for notifications

### Chat
- `GET /api/chat/conversations` - Get all conversations
- `POST /api/chat/conversations` - Create conversation
- `GET /api/chat/conversations/:id` - Get conversation
- `PUT /api/chat/conversations/:id` - Update conversation
- `GET /api/chat/conversations/:id/messages` - Get messages
- `POST /api/chat/conversations/:id/messages` - Send message
- `POST /api/chat/messages/:id/read` - Mark message as read
- `POST /api/chat/upload` - Upload file

## 🔌 Socket.IO Events

### Client → Server
- `typing_start` - User started typing
- `typing_stop` - User stopped typing
- `message_send` - Send message (real-time)
- `message_read` - Mark message as read
- `group_created` - New group created

### Server → Client
- `user_online` - User came online
- `user_offline` - User went offline
- `message_receive` - New message received
- `message_read` - Message read receipt
- `typing_start` - Someone is typing
- `typing_stop` - Someone stopped typing
- `group_created` - Group created notification

## 🎨 UI Components

- **Button** - Customizable button with loading states
- **Input** - Form input with validation
- **Avatar** - User avatar with online indicator
- **Modal** - Reusable modal component
- **ConversationList** - List of conversations
- **MessageList** - Chat messages display
- **MessageInput** - Message input with file upload
- **ChatHeader** - Conversation header

## 🔒 Security Features

- JWT token-based authentication
- Password hashing with bcrypt
- CORS configuration
- Input validation
- File upload restrictions
- Protected API routes

## 📱 Mobile Support

The application is fully responsive and works on:
- Desktop browsers
- Tablets
- Mobile devices
- Progressive Web App (PWA) ready

## 🚀 Deployment

### Backend Deployment

1. Set environment variables on your hosting platform
2. Build the project: `npm run build`
3. Start the server: `npm start`

### Frontend Deployment

1. Set environment variables
2. Build the project: `npm run build`
3. Deploy the `dist` folder to your hosting service (Vercel, Netlify, etc.)

### Environment Variables for Production

Update `.env` files with production values:
- Use strong JWT secrets
- Use production MongoDB URI
- Configure Firebase for production
- Set proper CORS origins

## 🧪 Development

### Code Quality

```bash
# Backend
cd backend
npm run lint
npm run format

# Frontend
cd frontend
npm run lint
npm run format
```

### Database Models

- **User**: User accounts and profiles
- **Conversation**: Chat conversations (1-on-1 or group)
- **Message**: Individual messages

## 📝 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For support, email support@example.com or create an issue in the repository.

---

Built with ❤️ using React, Node.js, and Socket.IO
