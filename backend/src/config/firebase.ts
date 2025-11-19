import admin from 'firebase-admin';
import { createHash } from 'crypto';

let firebaseAdmin: admin.app.App | null = null;

const normalizePrivateKey = (rawKey?: string): string => {
  if (!rawKey) {
    throw new Error('FIREBASE_PRIVATE_KEY is missing.');
  }

  const trimmed = rawKey.trim().replace(/^"|"$/g, '');

  let unescaped = (() => {
    try {
      const jsonSafe = trimmed.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      return JSON.parse(`"${jsonSafe}"`);
    } catch {
      return trimmed.replace(/\\n/g, '\n').replace(/\\r/g, '\r');
    }
  })()
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  const invalidChars = [...unescaped].filter((char) => !/[-A-Za-z0-9+/=\s]/.test(char));

  if (invalidChars.length > 0) {
    console.warn(
      `[Firebase] Private key contains invalid characters (count: ${invalidChars.length}). ` +
        'They will be stripped automatically.'
    );

    unescaped = unescaped.replace(/[^-A-Za-z0-9+/=\s]/g, '');
  }

  if (!unescaped.includes('BEGIN PRIVATE KEY')) {
    throw new Error('FIREBASE_PRIVATE_KEY is not a valid PEM string.');
  }

  if (process.env.NODE_ENV !== 'production') {
    const checksum = createHash('sha256').update(unescaped).digest('hex').slice(0, 12);
    console.debug('[Firebase] Private key stats:', {
      length: unescaped.length,
      beginsWithHeader: unescaped.startsWith('-----BEGIN PRIVATE KEY-----'),
      endsWithFooter: unescaped.trimEnd().endsWith('-----END PRIVATE KEY-----'),
      checksum,
    });
  }

  return unescaped;
};

export const initializeFirebase = (): void => {
  if (firebaseAdmin) {
    return;
  }

  try {
    const serviceAccount = {
      projectId: process.env.FIREBASE_PROJECT_ID,
      privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY),
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    };

    if (!serviceAccount.projectId || !serviceAccount.clientEmail) {
      throw new Error('Firebase project ID or client email missing.');
    }

    firebaseAdmin = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
    });

    console.info('✅ Firebase Admin initialized');
  } catch (error) {
    console.error('❌ Firebase initialization error:', error);
    throw error;
  }
};

export const getFirebaseAdmin = (): admin.app.App | null => {
  return firebaseAdmin;
};

