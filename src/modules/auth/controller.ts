import { Request, Response, NextFunction } from 'express';
import { authService } from './service';
import { createError } from '../../middleware/errorHandler';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/profiles';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(createError('Only image files are allowed', 400));
    }
  },
});

export const uploadProfilePicture = upload.single('profile_picture');

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { phone, full_name, email, password, confirm_password } = req.body;

      // Handle profile picture upload
      let profilePicture: string | undefined;
      if (req.file) {
        profilePicture = `/uploads/profiles/${req.file.filename}`;
      }

      const result = await authService.register({
        phone,
        fullName: full_name,
        email: email || undefined,
        password,
        profilePicture,
      });

      res.status(201).json(result);
    } catch (error: any) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { phone, password } = req.body;
      const result = await authService.login(phone, password);
      res.json(result);
    } catch (error: any) {
      next(error);
    }
  }

  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw createError('User not authenticated', 401);
      }
      const profile = await authService.getProfile(req.user.userId);
      res.json(profile);
    } catch (error: any) {
      next(error);
    }
  }

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw createError('User not authenticated', 401);
      }

      const { full_name, email } = req.body;
      let profilePicture: string | undefined;

      if (req.file) {
        profilePicture = `/uploads/profiles/${req.file.filename}`;
      }

      const result = await authService.updateProfile(req.user.userId, {
        fullName: full_name,
        email: email || undefined,
        profilePicture,
      });

      res.json(result);
    } catch (error: any) {
      next(error);
    }
  }

  async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const { refresh } = req.body;
      const result = await authService.refreshToken(refresh);
      res.json(result);
    } catch (error: any) {
      next(error);
    }
  }
}

export const authController = new AuthController();

