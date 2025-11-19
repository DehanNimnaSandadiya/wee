import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import User from '../models/User';

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { username, bio, avatar } = req.body;
    const updateData: any = {};

    if (username) updateData.username = username;
    if (bio !== undefined) updateData.bio = bio;
    if (avatar !== undefined) updateData.avatar = avatar;

    const user = await User.findByIdAndUpdate(req.userId!, updateData, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        bio: user.bio,
        online: user.online,
        lastSeen: user.lastSeen,
      },
    });
  } catch (error: any) {
    console.error('Update profile error:', error);
    if (error.code === '23505') { // PostgreSQL unique violation
      res.status(400).json({ error: 'Username already taken' });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getUserById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        bio: user.bio,
        online: user.online,
        lastSeen: user.lastSeen,
      },
    });
  } catch (error: any) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const searchUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { query } = req.query;
    const searchTerm = query as string;

    if (!searchTerm || searchTerm.length < 2) {
      res.status(400).json({ error: 'Search query must be at least 2 characters' });
      return;
    }

    const users = await User.find({
      $or: [
        { username: { $regex: searchTerm, $options: 'i' } },
        { email: { $regex: searchTerm, $options: 'i' } },
      ],
      _id: { $ne: req.userId },
    });

    res.json({ users });
  } catch (error: any) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    // Get all users except the current user
    const result = await (await import('../config/database')).query(
      'SELECT id, username, email, avatar, bio, online, last_seen FROM users WHERE id != $1 ORDER BY username ASC',
      [req.userId]
    );

    const users = result.rows.map((row: any) => ({
      id: row.id,
      username: row.username,
      email: row.email,
      avatar: row.avatar,
      bio: row.bio,
      online: row.online,
      lastSeen: row.last_seen,
    }));

    res.json({ users });
  } catch (error: any) {
    console.error('Get all users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const addDeviceToken = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { deviceToken } = req.body;

    if (!deviceToken) {
      res.status(400).json({ error: 'Device token required' });
      return;
    }

    const user = await User.findById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Add token if not already present
    if (!user.deviceTokens.includes(deviceToken)) {
      const updatedTokens = [...user.deviceTokens, deviceToken];
      await User.findByIdAndUpdate(req.userId!, { deviceTokens: updatedTokens });
    }

    res.json({ message: 'Device token added successfully' });
  } catch (error: any) {
    console.error('Add device token error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
