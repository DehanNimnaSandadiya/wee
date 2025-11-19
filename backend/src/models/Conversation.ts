import { query } from '../config/database';
import User from './User';

export interface IConversation {
  id: string;
  isGroup: boolean;
  members: string[];
  groupName?: string;
  groupAvatar?: string;
  lastMessageId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class Conversation {
  static async findOne(conditions: {
    _id?: string;
    id?: string;
    isGroup?: boolean;
    members?: string | { $all?: string[]; $size?: number };
  }): Promise<IConversation | null> {
    let sql = `
      SELECT c.*, 
             ARRAY_AGG(cm.user_id) as members
      FROM conversations c
      LEFT JOIN conversation_members cm ON c.id = cm.conversation_id
      WHERE `;
    const params: any[] = [];
    const conditionsArray: string[] = [];

    const conversationId = conditions._id || conditions.id;
    if (conversationId) {
      conditionsArray.push(`c.id = $${params.length + 1}`);
      params.push(conversationId);
    }

    if (conditions.isGroup !== undefined) {
      conditionsArray.push(`c.is_group = $${params.length + 1}`);
      params.push(conditions.isGroup);
    }

    if (conditions.members) {
      if (typeof conditions.members === 'string') {
        conditionsArray.push(`EXISTS(
          SELECT 1 FROM conversation_members cm 
          WHERE cm.conversation_id = c.id AND cm.user_id = $${params.length + 1}
        )`);
        params.push(conditions.members);
      } else if (conditions.members.$all && conditions.members.$size) {
        // For one-on-one chat check: members must be exactly these two
        const memberIds = conditions.members.$all;
        conditionsArray.push(`(
          SELECT COUNT(*) FROM conversation_members 
          WHERE conversation_id = c.id 
          AND user_id = ANY($${params.length + 1}::uuid[])
        ) = $${params.length + 2}`);
        params.push(memberIds, conditions.members.$size);
      }
    }

    if (conditionsArray.length === 0) {
      return null;
    }

    sql += conditionsArray.join(' AND ');
    sql += ' GROUP BY c.id';

    const result = await query(sql, params);
    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      isGroup: row.is_group,
      members: row.members.filter((m: any) => m !== null),
      groupName: row.group_name,
      groupAvatar: row.group_avatar,
      lastMessageId: row.last_message_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  static async find(conditions: { members?: string }): Promise<IConversation[]> {
    let sql = `
      SELECT c.*, 
             ARRAY_AGG(cm.user_id) as members
      FROM conversations c
      LEFT JOIN conversation_members cm ON c.id = cm.conversation_id
    `;
    const params: any[] = [];

    if (conditions.members) {
      sql += ` WHERE EXISTS(
        SELECT 1 FROM conversation_members cm 
        WHERE cm.conversation_id = c.id AND cm.user_id = $1
      )`;
      params.push(conditions.members);
    }

    sql += ' GROUP BY c.id ORDER BY c.updated_at DESC';

    const result = await query(sql, params);
    return result.rows.map((row: any) => ({
      id: row.id,
      isGroup: row.is_group,
      members: row.members.filter((m: any) => m !== null),
      groupName: row.group_name,
      groupAvatar: row.group_avatar,
      lastMessageId: row.last_message_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  static async findById(id: string): Promise<IConversation | null> {
    return this.findOne({ id });
  }

  static async create(conversationData: {
    isGroup?: boolean;
    members: string[];
    groupName?: string;
    groupAvatar?: string;
  }): Promise<IConversation> {
    const client = await (await import('../config/database')).getClient();
    try {
      await client.query('BEGIN');

      // Create conversation
      const convResult = await client.query(
        `INSERT INTO conversations (is_group, group_name, group_avatar)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [
          conversationData.isGroup || false,
          conversationData.groupName || null,
          conversationData.groupAvatar || '',
        ]
      );

      const conversationId = convResult.rows[0].id;

      // Add members
      for (const memberId of conversationData.members) {
        await client.query(
          'INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2)',
          [conversationId, memberId]
        );
      }

      await client.query('COMMIT');

      // Fetch the complete conversation with members
      const result = await query(
        `SELECT c.*, ARRAY_AGG(cm.user_id) as members
         FROM conversations c
         LEFT JOIN conversation_members cm ON c.id = cm.conversation_id
         WHERE c.id = $1
         GROUP BY c.id`,
        [conversationId]
      );

      const row = result.rows[0];
      return {
        id: row.id,
        isGroup: row.is_group,
        members: row.members.filter((m: any) => m !== null),
        groupName: row.group_name,
        groupAvatar: row.group_avatar,
        lastMessageId: row.last_message_id,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async findByIdAndUpdate(
    id: string,
    updateData: Partial<IConversation>
  ): Promise<IConversation | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    Object.keys(updateData).forEach((key) => {
      if (key !== 'id' && key !== 'members' && key !== 'createdAt' && key !== 'updatedAt') {
        const dbKey = key === 'isGroup' ? 'is_group' : key === 'groupName' ? 'group_name' : key === 'groupAvatar' ? 'group_avatar' : key === 'lastMessageId' ? 'last_message_id' : key;
        fields.push(`${dbKey} = $${paramIndex}`);
        values.push(updateData[key as keyof IConversation]);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const sql = `UPDATE conversations SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await query(sql, values);

    if (result.rows.length === 0) {
      return null;
    }

    // Fetch with members
    const fullResult = await query(
      `SELECT c.*, ARRAY_AGG(cm.user_id) as members
       FROM conversations c
       LEFT JOIN conversation_members cm ON c.id = cm.conversation_id
       WHERE c.id = $1
       GROUP BY c.id`,
      [id]
    );

    const row = fullResult.rows[0];
    return {
      id: row.id,
      isGroup: row.is_group,
      members: row.members.filter((m: any) => m !== null),
      groupName: row.group_name,
      groupAvatar: row.group_avatar,
      lastMessageId: row.last_message_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  // Helper method to populate members (similar to Mongoose populate)
  static async populateMembers(conversation: IConversation): Promise<any> {
    const members = await Promise.all(
      conversation.members.map(async (memberId) => {
        const user = await User.findById(memberId);
        if (user) {
          return {
            id: user.id,
            username: user.username,
            email: user.email,
            avatar: user.avatar,
            online: user.online,
            lastSeen: user.lastSeen,
          };
        }
        return null;
      })
    );

    return {
      ...conversation,
      members: members.filter((m) => m !== null),
    };
  }
}

export default Conversation;
