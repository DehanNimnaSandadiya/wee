import admin from 'firebase-admin';
import { getFirebaseAdmin } from '../config/firebase';
import User from '../models/User';

export interface NotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
}

export const sendPushNotification = async (
  userId: string,
  payload: NotificationPayload
): Promise<void> => {
  try {
    const firebaseAdmin = getFirebaseAdmin();
    if (!firebaseAdmin) {
      console.warn('Firebase not initialized. Skipping push notification.');
      return;
    }

    const user = await User.findById(userId);
    if (!user || !user.deviceTokens || user.deviceTokens.length === 0) {
      return;
    }

    const message: admin.messaging.MulticastMessage = {
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: payload.data || {},
      tokens: user.deviceTokens,
    };

    const response = await firebaseAdmin.messaging().sendEachForMulticast(message);

    // Remove invalid tokens
    if (response.failureCount > 0) {
      const invalidTokens: string[] = [];
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          invalidTokens.push(user.deviceTokens[idx]);
        }
      });

      if (invalidTokens.length > 0) {
        const validTokens = user.deviceTokens.filter((token) => !invalidTokens.includes(token));
        await User.findByIdAndUpdate(userId, {
          deviceTokens: validTokens,
        });
      }
    }

    console.log(`✅ Push notification sent to ${response.successCount} device(s)`);
  } catch (error) {
    console.error('❌ Error sending push notification:', error);
  }
};
