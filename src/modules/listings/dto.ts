import { z } from 'zod';

export const createListingSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required'),
    description: z.string().min(1, 'Description is required'),
    type: z.enum(['car', 'property'], { required_error: 'Type must be car or property' }),
    purpose: z.enum(['sale', 'rent'], { required_error: 'Purpose must be sale or rent' }),
    price: z.string().or(z.number()).transform((val) => parseFloat(val.toString())),
    currency: z.string().default('AED'),
    location: z.string().min(1, 'Location is required'),
    ad_type: z.enum(['star', 'simple']).default('simple'),
  }),
});

export const updateListingSchema = z.object({
  body: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    type: z.enum(['car', 'property']).optional(),
    purpose: z.enum(['sale', 'rent']).optional(),
    price: z.string().or(z.number()).transform((val) => parseFloat(val.toString())).optional(),
    currency: z.string().optional(),
    location: z.string().optional(),
    ad_type: z.enum(['star', 'simple']).optional(),
  }),
  params: z.object({
    id: z.string(),
  }),
});

export const getListingsSchema = z.object({
  query: z.object({
    type: z.enum(['car', 'property']).optional(),
    purpose: z.enum(['sale', 'rent']).optional(),
    minPrice: z.string().optional(),
    maxPrice: z.string().optional(),
    location: z.string().optional(),
    make: z.string().optional(),
    minYear: z.string().optional(),
    maxYear: z.string().optional(),
    propertyType: z.string().optional(),
    minBedrooms: z.string().optional(),
    minBathrooms: z.string().optional(),
    minArea: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
    ad_type: z.enum(['star', 'simple']).optional(),
  }),
});

