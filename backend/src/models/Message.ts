import { query } from '../config/database';
import User from './User';

export type MessageType = 'text' | 'image' | 'video' | 'file' | 'audio';
export type MessageStatus = 'sent' | 'delivered' | 'seen';

export interface IMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: MessageType;
  fileUrl?: string;
  status: MessageStatus;
  readBy: string[];
  createdAt: Date;
  updatedAt: Date;
}

export class Message {
  static async find(conditions: { conversationId?: string }, options?: { limit?: number; skip?: number; sort?: { createdAt?: number } }): Promise<IMessage[]> {
    let sql = 'SELECT * FROM messages';
    const params: any[] = [];
    let paramIndex = 1;

    if (conditions.conversationId) {
      sql += ` WHERE conversation_id = $${paramIndex}`;
      params.push(conditions.conversationId);
      paramIndex++;
    }

    sql += ' ORDER BY created_at';
    if (options?.sort?.createdAt === -1) {
      sql += ' DESC';
    } else {
      sql += ' ASC';
    }

    if (options?.limit) {
      sql += ` LIMIT $${paramIndex}`;
      params.push(options.limit);
      paramIndex++;
    }

    if (options?.skip) {
      sql += ` OFFSET $${paramIndex}`;
      params.push(options.skip);
    }

    const result = await query(sql, params);
    
    // Get readBy for each message
    const messages = await Promise.all(
      result.rows.map(async (row: any) => {
        const readByResult = await query(
          'SELECT user_id FROM message_read_by WHERE message_id = $1',
          [row.id]
        );

        return {
          id: row.id,
          conversationId: row.conversation_id,
          senderId: row.sender_id,
          content: row.content,
          type: row.type,
          fileUrl: row.file_url,
          status: row.status,
          readBy: readByResult.rows.map((r: any) => r.user_id),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        };
      })
    );

    return messages;
  }

  static async findById(id: string): Promise<IMessage | null> {
    const result = await query('SELECT * FROM messages WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    // Get readBy users
    const readByResult = await query(
      'SELECT user_id FROM message_read_by WHERE message_id = $1',
      [id]
    );

    return {
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      content: row.content,
      type: row.type,
      fileUrl: row.file_url,
      status: row.status,
      readBy: readByResult.rows.map((r: any) => r.user_id),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async create(messageData: {
    conversationId: string;
    senderId: string;
    content: string;
    type?: MessageType;
    fileUrl?: string;
    status?: MessageStatus;
  }): Promise<IMessage> {
    const result = await query(
      `INSERT INTO messages (conversation_id, sender_id, content, type, file_url, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        messageData.conversationId,
        messageData.senderId,
        messageData.content,
        messageData.type || 'text',
        messageData.fileUrl || '',
        messageData.status || 'sent',
      ]
    );

    const row = result.rows[0];
    return {
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      content: row.content,
      type: row.type,
      fileUrl: row.file_url,
      status: row.status,
      readBy: [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async findByIdAndUpdate(
    id: string,
    updateData: Partial<IMessage>
  ): Promise<IMessage | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    Object.keys(updateData).forEach((key) => {
      if (key !== 'id' && key !== 'readBy' && key !== 'createdAt' && key !== 'updatedAt') {
        const dbKey = key === 'conversationId' ? 'conversation_id' : key === 'senderId' ? 'sender_id' : key === 'fileUrl' ? 'file_url' : key;
        fields.push(`${dbKey} = $${paramIndex}`);
        values.push(updateData[key as keyof IMessage]);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const sql = `UPDATE messages SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await query(sql, values);

    if (result.rows.length === 0) {
      return null;
    }

    // Get readBy users
    const readByResult = await query(
      'SELECT user_id FROM message_read_by WHERE message_id = $1',
      [id]
    );

    const row = result.rows[0];
    return {
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      content: row.content,
      type: row.type,
      fileUrl: row.file_url,
      status: row.status,
      readBy: readByResult.rows.map((r: any) => r.user_id),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async countDocuments(conditions: { conversationId?: string }): Promise<number> {
    let sql = 'SELECT COUNT(*) FROM messages';
    const params: any[] = [];

    if (conditions.conversationId) {
      sql += ' WHERE conversation_id = $1';
      params.push(conditions.conversationId);
    }

    const result = await query(sql, params);
    return parseInt(result.rows[0].count, 10);
  }

  static async addReadBy(messageId: string, userId: string): Promise<void> {
    await query(
      'INSERT INTO message_read_by (message_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [messageId, userId]
    );
  }

  // Helper method to populate sender (similar to Mongoose populate)
  static async populateSender(message: IMessage): Promise<any> {
    const sender = await User.findById(message.senderId);
    if (sender) {
      return {
        ...message,
        senderId: {
          id: sender.id,
          username: sender.username,
          avatar: sender.avatar,
        },
      };
    }
    return message;
  }
}

export default Message;
