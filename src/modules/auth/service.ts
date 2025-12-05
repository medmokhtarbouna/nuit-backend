import prisma from '../../config/db';
import { hashPassword, comparePassword } from '../../utils/password';
import { generateAccessToken, generateRefreshToken, TokenPayload } from '../../utils/jwt';
import { createError } from '../../middleware/errorHandler';

export class AuthService {
  async register(data: {
    phone: string;
    fullName: string;
    email?: string;
    password: string;
    profilePicture?: string;
  }) {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { phone: data.phone },
    });

    if (existingUser) {
      throw createError('User with this phone already exists', 400);
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    // Create user
    const user = await prisma.user.create({
      data: {
        phone: data.phone,
        fullName: data.fullName,
        email: data.email || null,
        passwordHash,
        profilePicture: data.profilePicture || null,
        role: 'user',
      },
    });

    // Generate tokens
    const payload: TokenPayload = {
      userId: user.id,
      phone: user.phone,
      role: user.role,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return {
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        full_name: user.fullName,
        profile_picture: user.profilePicture,
        role: user.role,
      },
      tokens: {
        access: accessToken,
        refresh: refreshToken,
      },
    };
  }

  async login(phone: string, password: string) {
    // Find user
    const user = await prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      throw createError('Invalid phone or password', 401);
    }

    // Verify password
    const isValid = await comparePassword(password, user.passwordHash);

    if (!isValid) {
      throw createError('Invalid phone or password', 401);
    }

    // Generate tokens
    const payload: TokenPayload = {
      userId: user.id,
      phone: user.phone,
      role: user.role,
    };

    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    return {
      user: {
        id: user.id,
        phone: user.phone,
        email: user.email,
        full_name: user.fullName,
        profile_picture: user.profilePicture,
        role: user.role,
      },
      tokens: {
        access: accessToken,
        refresh: refreshToken,
      },
    };
  }

  async getProfile(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw createError('User not found', 404);
    }

    return {
      id: user.id,
      phone: user.phone,
      email: user.email,
      full_name: user.fullName,
      profile_picture: user.profilePicture,
      role: user.role,
    };
  }

  async updateProfile(
    userId: number,
    data: {
      fullName?: string;
      email?: string;
      profilePicture?: string;
    }
  ) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.fullName && { fullName: data.fullName }),
        ...(data.email !== undefined && { email: data.email || null }),
        ...(data.profilePicture && { profilePicture: data.profilePicture }),
      },
    });

    return {
      id: user.id,
      phone: user.phone,
      email: user.email,
      full_name: user.fullName,
      profile_picture: user.profilePicture,
      role: user.role,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const { verifyRefreshToken } = await import('../../utils/jwt');
      const payload = verifyRefreshToken(refreshToken);

      // Generate new access token
      const accessToken = generateAccessToken(payload);

      return {
        access: accessToken,
      };
    } catch (error) {
      throw createError('Invalid refresh token', 401);
    }
  }
}

export const authService = new AuthService();

