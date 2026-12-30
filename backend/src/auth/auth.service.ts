import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../database/database.service';

interface AdminUserRow {
  id: number;
  username: string;
  password_hash: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
  ) {}

  async validateAndLogin(username: string, password: string) {
    const { rows } = await this.db.query<AdminUserRow>(
      'SELECT id, username, password_hash FROM admin_users WHERE username = $1',
      [username],
    );
    const user = rows[0];
    if (!user) throw new UnauthorizedException('Invalid username or password');

    const matches = await bcrypt.compare(password, user.password_hash);
    if (!matches) throw new UnauthorizedException('Invalid username or password');

    const token = this.jwt.sign({ sub: user.id, username: user.username });
    return { token, username: user.username };
  }

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const { rows } = await this.db.query<AdminUserRow>(
      'SELECT id, username, password_hash FROM admin_users WHERE id = $1',
      [userId],
    );
    const user = rows[0];
    if (!user) throw new UnauthorizedException('Account not found');

    const matches = await bcrypt.compare(currentPassword, user.password_hash);
    if (!matches) throw new UnauthorizedException('Current password is incorrect');

    if (!newPassword || newPassword.length < 6) {
      throw new UnauthorizedException('New password must be at least 6 characters');
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await this.db.query(
      'UPDATE admin_users SET password_hash = $1, updated_at = now() WHERE id = $2',
      [hash, userId],
    );
    return { ok: true };
  }

  async me(userId: number) {
    const { rows } = await this.db.query<{ id: number; username: string }>(
      'SELECT id, username FROM admin_users WHERE id = $1',
      [userId],
    );
    return rows[0] || null;
  }
}
