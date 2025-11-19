import { query } from '../config/database';

export interface IUser {
  id: string;
  username: string;
  email: string;
  password: string;
  avatar?: string;
  bio?: string;
  online: boolean;
  lastSeen: Date;
  deviceTokens: string[];
  createdAt: Date;
  updatedAt: Date;
}

export class User {
  static async findOne(conditions: { email?: string; username?: string; id?: string; $or?: Array<{ email?: string; username?: string }> }): Promise<IUser | null> {
    let sql = 'SELECT * FROM users WHERE ';
    const params: any[] = [];
    const conditionsArray: string[] = [];

    // Handle $or condition (for checking both email and username)
    if (conditions.$or) {
      const orConditions: string[] = [];
      conditions.$or.forEach((orCondition) => {
        if (orCondition.email) {
          orConditions.push(`email = $${params.length + 1}`);
          params.push(orCondition.email.toLowerCase());
        }
        if (orCondition.username) {
          orConditions.push(`username = $${params.length + 1}`);
          params.push(orCondition.username);
        }
      });
      if (orConditions.length > 0) {
        conditionsArray.push(`(${orConditions.join(' OR ')})`);
      }
    } else {
      // Handle individual conditions
      if (conditions.email) {
        conditionsArray.push(`email = $${params.length + 1}`);
        params.push(conditions.email.toLowerCase());
      }
      if (conditions.username) {
        conditionsArray.push(`username = $${params.length + 1}`);
        params.push(conditions.username);
      }
      if (conditions.id) {
        conditionsArray.push(`id = $${params.length + 1}`);
        params.push(conditions.id);
      }
    }

    if (conditionsArray.length === 0) {
      return null;
    }

    sql += conditionsArray.join(' OR ');
    const result = await query(sql, params);
    return result.rows[0] || null;
  }

  static async findById(id: string): Promise<IUser | null> {
    const result = await query('SELECT * FROM users WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  static async findByIdAndUpdate(
    id: string,
    updateData: Partial<IUser>,
    options?: { new?: boolean; runValidators?: boolean }
  ): Promise<IUser | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    Object.keys(updateData).forEach((key) => {
      if (key !== 'id' && key !== 'createdAt' && key !== 'updatedAt') {
        const dbKey = key === 'lastSeen' ? 'last_seen' : key.replace(/([A-Z])/g, '_$1').toLowerCase();
        fields.push(`${dbKey} = $${paramIndex}`);
        values.push(updateData[key as keyof IUser]);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await query(sql, values);
    return result.rows[0] || null;
  }

  static async create(userData: {
    username: string;
    email: string;
    password: string;
    avatar?: string;
    bio?: string;
  }): Promise<IUser> {
    const sql = `
      INSERT INTO users (username, email, password, avatar, bio)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const result = await query(sql, [
      userData.username,
      userData.email.toLowerCase(),
      userData.password,
      userData.avatar || '',
      userData.bio || '',
    ]);
    return result.rows[0];
  }

  static async find(conditions: {
    $or?: Array<{ username?: { $regex: string; $options: string }; email?: { $regex: string; $options: string } }>;
    _id?: { $ne: string };
  }): Promise<IUser[]> {
    let sql = 'SELECT * FROM users WHERE ';
    const params: any[] = [];
    const conditionsArray: string[] = [];

    if (conditions.$or) {
      const orConditions: string[] = [];
      conditions.$or.forEach((orCondition) => {
        if (orCondition.username?.$regex) {
          orConditions.push(`username ILIKE $${params.length + 1}`);
          params.push(`%${orCondition.username.$regex}%`);
        }
        if (orCondition.email?.$regex) {
          orConditions.push(`email ILIKE $${params.length + 1}`);
          params.push(`%${orCondition.email.$regex}%`);
        }
      });
      if (orConditions.length > 0) {
        conditionsArray.push(`(${orConditions.join(' OR ')})`);
      }
    }

    if (conditions._id?.$ne) {
      conditionsArray.push(`id != $${params.length + 1}`);
      params.push(conditions._id.$ne);
    }

    if (conditionsArray.length === 0) {
      sql = 'SELECT * FROM users';
    } else {
      sql += conditionsArray.join(' AND ');
    }

    sql += ' LIMIT 20';
    const result = await query(sql, params);
    return result.rows;
  }

  static async updateOnlineStatus(userId: string, online: boolean): Promise<void> {
    await query('UPDATE users SET online = $1, last_seen = CURRENT_TIMESTAMP WHERE id = $2', [online, userId]);
  }
}

export default User;
