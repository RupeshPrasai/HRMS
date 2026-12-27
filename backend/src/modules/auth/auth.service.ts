import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import * as jwt from 'jsonwebtoken';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  private readonly JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

  constructor(private prisma: PrismaService) {}

  async register(registerDto: RegisterDto) {
    const { username, email, password, first_name, last_name } = registerDto;

    // Check if user already exists
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { username },
        ],
      },
    });

    if (existingUser) {
      throw new BadRequestException('User with this email or username already exists');
    }

    // Hash password (in production, use bcrypt)
    // For now, we're storing it plainly - this is NOT recommended for production
    const passwordHash = Buffer.from(password).toString('base64');

    const user = await this.prisma.user.create({
      data: {
        username,
        email,
        password_hash: passwordHash,
        first_name,
        last_name,
      },
    });

    const accessToken = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        username: user.username,
      },
      this.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return {
      message: 'User registered successfully',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
      },
      accessToken,
    };
  }

  async login(loginDto: LoginDto) {
    const { username, password } = loginDto;

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { username },
          { email: username }, // Allow login with email too
        ],
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid username or password');
    }

    // Verify password (simple comparison for now - use bcrypt in production)
    const passwordHash = Buffer.from(password).toString('base64');
    if (user.password_hash !== passwordHash) {
      throw new UnauthorizedException('Invalid username or password');
    }

    if (!user.is_active) {
      throw new UnauthorizedException('This account is inactive. Contact HR.');
    }

    // Update last login
    await this.prisma.user.update({
      where: { id: user.id },
      data: { last_login: new Date() },
    });

    const accessToken = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        username: user.username,
      },
      this.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return {
      message: 'Login successful',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
      },
      accessToken,
    };
  }

  async validateToken(token: string) {
    try {
      const payload = jwt.verify(token, this.JWT_SECRET);
      return payload;
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: {
          include: {
            permissions: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }
}
