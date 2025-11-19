import { Response } from 'express';
import { Server } from 'socket.io';
import { AuthRequest } from '../middleware/auth';
import Conversation from '../models/Conversation';
import Message from '../models/Message';
import User from '../models/User';
import { sendPushNotification } from '../services/notificationService';

let ioInstance: Server | null = null;

export const setIOInstance = (io: Server) => {
  ioInstance = io;
};

export const createConversation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { members, isGroup, groupName, groupAvatar, targetUserId } = req.body;

    let allMembers: string[];

    // Support both old format (members array) and new format (targetUserId for one-on-one)
    if (targetUserId && !isGroup) {
      // New format: one-on-one chat with targetUserId
      allMembers = [req.userId!, targetUserId];
    } else if (members && Array.isArray(members) && members.length > 0) {
      // Old format: members array
      allMembers = members.includes(req.userId) ? members : [...members, req.userId!];
    } else {
      res.status(400).json({ error: 'Either members array or targetUserId is required' });
      return;
    }

    // For one-on-one chat, check if conversation already exists
    if (!isGroup && allMembers.length === 2) {
      const existingConv = await Conversation.findOne({
        isGroup: false,
        members: { $all: allMembers, $size: 2 },
      });

      if (existingConv) {
        const populatedConv = await Conversation.populateMembers(existingConv);
        const lastMessageRaw = existingConv.lastMessageId
          ? await Message.findById(existingConv.lastMessageId)
          : null;
        
        const lastMessage = lastMessageRaw
          ? await Message.populateSender(lastMessageRaw)
          : null;

        // Transform id to _id for frontend compatibility
        const conversationData = {
          ...populatedConv,
          _id: populatedConv.id,
          members: populatedConv.members.map((member: any) => ({
            ...member,
            _id: member.id,
          })),
          lastMessageId: lastMessage ? {
            ...lastMessage,
            _id: lastMessage.id,
            senderId: lastMessage.senderId && typeof lastMessage.senderId === 'object' ? {
              ...lastMessage.senderId,
              _id: (lastMessage.senderId as any).id || (lastMessage.senderId as any)._id,
            } : lastMessage.senderId,
          } : null,
        };

        res.json({
          message: 'Conversation already exists',
          conversation: conversationData,
        });
        return;
      }
    }

    // Create new conversation
    const conversation = await Conversation.create({
      isGroup: isGroup || false,
      members: allMembers,
      groupName: isGroup ? groupName : undefined,
      groupAvatar: isGroup ? groupAvatar : undefined,
    });

    const populatedConv = await Conversation.populateMembers(conversation);
    const lastMessageRaw = conversation.lastMessageId
      ? await Message.findById(conversation.lastMessageId)
      : null;
    
    const lastMessage = lastMessageRaw
      ? await Message.populateSender(lastMessageRaw)
      : null;

    // Transform id to _id for frontend compatibility
    const conversationData = {
      ...populatedConv,
      _id: populatedConv.id,
      members: populatedConv.members.map((member: any) => ({
        ...member,
        _id: member.id,
      })),
      lastMessageId: lastMessage ? {
        ...lastMessage,
        _id: lastMessage.id,
        senderId: lastMessage.senderId && typeof lastMessage.senderId === 'object' ? {
          ...lastMessage.senderId,
          _id: (lastMessage.senderId as any).id || (lastMessage.senderId as any)._id,
        } : lastMessage.senderId,
      } : null,
    };

    // Emit socket event for conversation creation
    if (ioInstance) {
      // Join conversation room for current user
      ioInstance.to(`user:${req.userId}`).emit('conversation_created', {
        conversation: conversationData,
      });

      // Notify the other user if it's a one-on-one chat
      if (!isGroup && allMembers.length === 2) {
        const otherUserId = allMembers.find((id) => id !== req.userId);
        if (otherUserId) {
          ioInstance.to(`user:${otherUserId}`).emit('conversation_created', {
            conversation: conversationData,
          });
        }
      }
    }

    res.status(201).json({
      message: 'Conversation created successfully',
      conversation: conversationData,
    });
  } catch (error: any) {
    console.error('Create conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getConversations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const conversations = await Conversation.find({
      members: req.userId!,
    });

    const populatedConversations = await Promise.all(
      conversations.map(async (conv) => {
        const populated = await Conversation.populateMembers(conv);
        const lastMessage = conv.lastMessageId
          ? await Message.findById(conv.lastMessageId)
          : null;
        
        const populatedMessage = lastMessage
          ? await Message.populateSender(lastMessage)
          : null;

        // Transform id to _id for frontend compatibility
        return {
          ...populated,
          _id: populated.id,
          members: populated.members.map((member: any) => ({
            ...member,
            _id: member.id,
          })),
          lastMessageId: populatedMessage ? {
            ...populatedMessage,
            _id: populatedMessage.id,
            senderId: populatedMessage.senderId ? {
              ...populatedMessage.senderId,
              _id: populatedMessage.senderId.id || populatedMessage.senderId._id,
            } : populatedMessage.senderId,
          } : null,
        };
      })
    );

    res.json({ conversations: populatedConversations });
  } catch (error: any) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getConversationById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findOne({
      id: conversationId,
      members: req.userId!,
    });

    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    const populatedConv = await Conversation.populateMembers(conversation);
    const lastMessage = conversation.lastMessageId
      ? await Message.findById(conversation.lastMessageId)
      : null;

    res.json({
      conversation: {
        ...populatedConv,
        lastMessageId: lastMessage,
      },
    });
  } catch (error: any) {
    console.error('Get conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { conversationId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    // Verify user is a member of the conversation
    const conversation = await Conversation.findOne({
      id: conversationId,
      members: req.userId!,
    });

    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    // Get messages with pagination
    const messages = await Message.find(
      { conversationId },
      { limit, skip, sort: { createdAt: -1 } }
    );
    const total = await Message.countDocuments({ conversationId });

    // Populate sender for each message and ensure ISO timestamps
    const populatedMessages = await Promise.all(
      messages.map(async (msg) => {
        const populated = await Message.populateSender(msg);
        // Ensure createdAt and updatedAt are ISO strings
        return {
          ...populated,
          _id: populated.id,
          createdAt: new Date(populated.createdAt).toISOString(),
          updatedAt: new Date(populated.updatedAt).toISOString(),
          senderId: populated.senderId && typeof populated.senderId === 'object' ? {
            ...populated.senderId,
            _id: (populated.senderId as any).id || (populated.senderId as any)._id,
          } : populated.senderId,
        };
      })
    );

    res.json({
      messages: populatedMessages,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const sendMessage = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { conversationId, content, type, fileUrl } = req.body;

    if (!content && !fileUrl) {
      res.status(400).json({ error: 'Message content or file is required' });
      return;
    }

    // Verify user is a member of the conversation
    const conversation = await Conversation.findOne({
      id: conversationId,
      members: req.userId!,
    });

    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    // Create message
    const message = await Message.create({
      conversationId,
      senderId: req.userId!,
      content: content || '',
      type: type || 'text',
      fileUrl: fileUrl || '',
      status: 'sent',
    });

    // Update conversation's last message
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessageId: message.id,
    });

    const populatedMessage = await Message.populateSender(message);

    // Transform to frontend format with ISO timestamps
    const messageData = {
      ...populatedMessage,
      _id: populatedMessage.id,
      createdAt: new Date(populatedMessage.createdAt).toISOString(),
      updatedAt: new Date(populatedMessage.updatedAt).toISOString(),
      senderId: populatedMessage.senderId && typeof populatedMessage.senderId === 'object' ? {
        ...populatedMessage.senderId,
        _id: (populatedMessage.senderId as any).id || (populatedMessage.senderId as any)._id,
      } : populatedMessage.senderId,
    };

    // Emit socket event for real-time updates
    if (ioInstance) {
      ioInstance.to(`conversation:${conversationId}`).emit('message_receive', {
        message: messageData,
      });

      // Send push notifications to other members
      const otherMembers = conversation.members.filter(
        (memberId) => memberId !== req.userId
      );

      for (const memberId of otherMembers) {
        const member = await User.findById(memberId);
        if (member) {
          const sender = await User.findById(req.userId!);
          await sendPushNotification(memberId, {
            title: conversation.isGroup
              ? `${sender?.username || 'Someone'} in ${conversation.groupName || 'Group'}`
              : sender?.username || 'New message',
            body: type === 'text' ? (content || '') : `${type} message`,
            data: {
              conversationId: conversationId,
              messageId: message.id,
              type: 'new_message',
            },
          });
        }
      }
    }

    res.status(201).json({
      message: 'Message sent successfully',
      messageData: messageData,
    });
  } catch (error: any) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const markMessageAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);
    if (!message) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }

    // Verify user is a member of the conversation
    const conversation = await Conversation.findOne({
      id: message.conversationId,
      members: req.userId!,
    });

    if (!conversation) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    // Add user to readBy if not already present
    if (!message.readBy.includes(req.userId!)) {
      await Message.addReadBy(messageId, req.userId!);
      await Message.findByIdAndUpdate(messageId, {
        status: 'seen',
      });
    }

    res.json({ message: 'Message marked as read' });
  } catch (error: any) {
    console.error('Mark message as read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateConversation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { conversationId } = req.params;
    const { groupName, groupAvatar } = req.body;

    const conversation = await Conversation.findOne({
      id: conversationId,
      members: req.userId!,
    });

    if (!conversation || !conversation.isGroup) {
      res.status(404).json({ error: 'Conversation not found or not a group' });
      return;
    }

    const updateData: any = {};
    if (groupName) updateData.groupName = groupName;
    if (groupAvatar !== undefined) updateData.groupAvatar = groupAvatar;

    const updatedConv = await Conversation.findByIdAndUpdate(conversationId, updateData);
    if (!updatedConv) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    const populatedConv = await Conversation.populateMembers(updatedConv);
    const lastMessage = updatedConv.lastMessageId
      ? await Message.findById(updatedConv.lastMessageId)
      : null;

    res.json({
      message: 'Conversation updated successfully',
      conversation: {
        ...populatedConv,
        lastMessageId: lastMessage,
      },
    });
  } catch (error: any) {
    console.error('Update conversation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
