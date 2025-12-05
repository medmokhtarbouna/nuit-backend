import { Request, Response, NextFunction } from 'express';
import { listingService } from './service';
import { createError } from '../../middleware/errorHandler';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// Configure multer for listing images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/listings';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'listing-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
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

export const uploadListingImages = upload.array('images', 10); // Max 10 images

export class ListingController {
  async createListing(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw createError('User not authenticated', 401);
      }

      const { title, description, type, purpose, price, currency, location, ad_type } = req.body;

      // Handle images
      const images: string[] = [];
      if (req.files && Array.isArray(req.files)) {
        images.push(...req.files.map((file: any) => `/uploads/listings/${file.filename}`));
      }

      // Parse car_details and property_details from form data
      const carDetails: any = {};
      const propertyDetails: any = {};

      Object.keys(req.body).forEach((key) => {
        if (key.startsWith('car_details[')) {
          const field = key.match(/car_details\[(.*?)\]/)?.[1];
          if (field) {
            carDetails[field] = req.body[key];
          }
        } else if (key.startsWith('property_details[')) {
          const field = key.match(/property_details\[(.*?)\]/)?.[1];
          if (field) {
            propertyDetails[field] = req.body[key];
          }
        }
      });

      const listing = await listingService.createListing({
        title,
        description,
        type,
        purpose,
        price: parseFloat(price),
        currency: currency || 'AED',
        location,
        adType: ad_type || 'simple',
        userId: req.user.userId,
        images,
        ...(Object.keys(carDetails).length > 0 && { carDetails }),
        ...(Object.keys(propertyDetails).length > 0 && { propertyDetails }),
      });

      res.status(201).json(listing);
    } catch (error: any) {
      next(error);
    }
  }

  async getListings(req: Request, res: Response, next: NextFunction) {
    try {
      // Admins can see all listings including pending
      const includePending = req.user?.role === 'admin';
      const result = await listingService.getListings(req.query as any, includePending);
      res.json(result);
    } catch (error: any) {
      next(error);
    }
  }

  async getListing(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        throw createError('Invalid listing ID', 400);
      }
      const listing = await listingService.getListing(id);
      res.json(listing);
    } catch (error: any) {
      next(error);
    }
  }

  async updateListing(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw createError('User not authenticated', 401);
      }

      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        throw createError('Invalid listing ID', 400);
      }

      const { title, description, type, purpose, price, currency, location, ad_type } = req.body;

      // Handle images
      const images: string[] = [];
      if (req.files && Array.isArray(req.files)) {
        images.push(...req.files.map((file: any) => `/uploads/listings/${file.filename}`));
      }

      // Parse car_details and property_details from form data
      const carDetails: any = {};
      const propertyDetails: any = {};

      Object.keys(req.body).forEach((key) => {
        if (key.startsWith('car_details[')) {
          const field = key.match(/car_details\[(.*?)\]/)?.[1];
          if (field) {
            carDetails[field] = req.body[key];
          }
        } else if (key.startsWith('property_details[')) {
          const field = key.match(/property_details\[(.*?)\]/)?.[1];
          if (field) {
            propertyDetails[field] = req.body[key];
          }
        }
      });

      const data: any = {};
      if (title) data.title = title;
      if (description) data.description = description;
      if (type) data.type = type;
      if (purpose) data.purpose = purpose;
      if (price) data.price = price;
      if (currency) data.currency = currency;
      if (location) data.location = location;
      if (ad_type) data.adType = ad_type;
      if (images.length > 0) data.images = images;
      if (Object.keys(carDetails).length > 0) data.carDetails = carDetails;
      if (Object.keys(propertyDetails).length > 0) data.propertyDetails = propertyDetails;

      const listing = await listingService.updateListing(id, req.user.userId, data);
      res.json(listing);
    } catch (error: any) {
      next(error);
    }
  }

  async deleteListing(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw createError('User not authenticated', 401);
      }

      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        throw createError('Invalid listing ID', 400);
      }

      await listingService.deleteListing(id, req.user.userId);
      res.status(204).send();
    } catch (error: any) {
      next(error);
    }
  }

  async getMyListings(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        throw createError('User not authenticated', 401);
      }
      const listings = await listingService.getMyListings(req.user.userId);
      res.json({ results: listings });
    } catch (error: any) {
      next(error);
    }
  }

  async getAllListings(req: Request, res: Response, next: NextFunction) {
    try {
      const listings = await listingService.getAllListings();
      res.json({ results: listings, count: listings.length });
    } catch (error: any) {
      next(error);
    }
  }

  async approveListing(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        throw createError('Invalid listing ID', 400);
      }
      const listing = await listingService.approveListing(id);
      res.json(listing);
    } catch (error: any) {
      next(error);
    }
  }

  async rejectListing(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        throw createError('Invalid listing ID', 400);
      }
      const listing = await listingService.rejectListing(id);
      res.json(listing);
    } catch (error: any) {
      next(error);
    }
  }

  async markListingAsSold(req: Request, res: Response, next: NextFunction) {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        throw createError('Invalid listing ID', 400);
      }
      const listing = await listingService.markListingAsSold(id);
      res.json(listing);
    } catch (error: any) {
      next(error);
    }
  }
}

export const listingController = new ListingController();

