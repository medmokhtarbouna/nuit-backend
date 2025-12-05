import { Router } from 'express';
import { listingController, uploadListingImages } from './controller';
import { authenticate, requireAdmin } from '../../middleware/authMiddleware';
import { validate } from '../../middleware/validateRequest';
import { getListingsSchema } from './dto';
import { apiLimiter } from '../../middleware/rateLimiter';

const router = Router();

// Public routes
router.get('/', apiLimiter, validate(getListingsSchema), listingController.getListings.bind(listingController));
router.get('/:id', apiLimiter, listingController.getListing.bind(listingController));

// Protected routes (authenticated users)
router.post('/', authenticate, uploadListingImages, listingController.createListing.bind(listingController));
router.patch('/:id', authenticate, uploadListingImages, listingController.updateListing.bind(listingController));
router.delete('/:id', authenticate, listingController.deleteListing.bind(listingController));
router.get('/my_listings/', authenticate, listingController.getMyListings.bind(listingController));

// Admin routes
router.get('/admin/all/', authenticate, requireAdmin, listingController.getAllListings.bind(listingController));
router.post('/:id/approve/', authenticate, requireAdmin, listingController.approveListing.bind(listingController));
router.post('/:id/reject/', authenticate, requireAdmin, listingController.rejectListing.bind(listingController));
router.post('/:id/mark_sold/', authenticate, listingController.markListingAsSold.bind(listingController));

export default router;

