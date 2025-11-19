# PostgreSQL Migration Guide

This project has been migrated from MongoDB to PostgreSQL (Supabase).

## Setup Instructions

### 1. Create `.env` file

Create a `.env` file in the `backend` directory with the following content:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:wee1234@db.uzcyoddgpujyhliplgwc.supabase.co:5432/postgres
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

### 2. Run Database Migration

Run the migration script to create all necessary tables:

```bash
cd backend
npm run migrate
```

This will create the following tables:
- `users` - User accounts
- `conversations` - Chat conversations
- `conversation_members` - Junction table for conversation members
- `messages` - Chat messages
- `message_read_by` - Junction table for message read receipts

### 3. Start the Server

```bash
npm run dev
```

## Key Changes

### Database Connection
- Changed from MongoDB (Mongoose) to PostgreSQL (pg)
- Connection string format: `postgresql://user:password@host:port/database`

### Models
- All models now use PostgreSQL instead of Mongoose
- `_id` fields changed to `id` (UUID)
- Models use static methods instead of instance methods
- Manual population instead of Mongoose `.populate()`

### Controllers
- Updated to use new PostgreSQL models
- Changed `_id` references to `id`
- Updated error handling for PostgreSQL error codes

## Notes

- The migration script is idempotent - it's safe to run multiple times
- All tables use UUIDs as primary keys
- Timestamps are automatically managed by triggers
- Indexes are created for optimal query performance

