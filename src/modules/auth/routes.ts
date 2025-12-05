import { Router } from 'express';
import { authController, uploadProfilePicture } from './controller';
import { authenticate } from '../../middleware/authMiddleware';
import { validate } from '../../middleware/validateRequest';
import { registerSchema, loginSchema, refreshTokenSchema, updateProfileSchema } from './dto';
import { authLimiter } from '../../middleware/rateLimiter';

const router = Router();

// Public routes
router.post('/register/', authLimiter, uploadProfilePicture, authController.register.bind(authController));
router.post('/login/', authLimiter, validate(loginSchema), authController.login.bind(authController));
router.post('/token/refresh/', validate(refreshTokenSchema), authController.refreshToken.bind(authController));

// Protected routes
router.get('/profile/', authenticate, authController.getProfile.bind(authController));
router.patch('/profile/update/', authenticate, uploadProfilePicture, authController.updateProfile.bind(authController));

export default router;

