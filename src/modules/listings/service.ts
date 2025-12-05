import prisma from '../../config/db';
import { createError } from '../../middleware/errorHandler';
import { Prisma } from '@prisma/client';

export class ListingService {
  async createListing(data: {
    title: string;
    description: string;
    type: 'car' | 'property';
    purpose: 'sale' | 'rent';
    price: number;
    currency: string;
    location: string;
    adType: 'star' | 'simple';
    userId: number;
    images?: string[];
    carDetails?: any;
    propertyDetails?: any;
  }) {
    const listing = await prisma.listing.create({
      data: {
        title: data.title,
        description: data.description,
        type: data.type,
        purpose: data.purpose,
        price: new Prisma.Decimal(data.price),
        currency: data.currency,
        location: data.location,
        adType: data.adType,
        userId: data.userId,
        status: 'pending',
        images: {
          create: (data.images || []).map((image) => ({ image })),
        },
        ...(data.carDetails && {
          carDetails: {
            create: {
              make: data.carDetails.make,
              model: data.carDetails.model,
              year: parseInt(data.carDetails.year),
              mileage: parseInt(data.carDetails.mileage),
              fuelType: data.carDetails.fuel_type,
              transmission: data.carDetails.transmission,
              color: data.carDetails.color,
              engineSize: data.carDetails.engine_size,
            },
          },
        }),
        ...(data.propertyDetails && {
          propertyDetails: {
            create: {
              propertyType: data.propertyDetails.property_type,
              bedrooms: parseInt(data.propertyDetails.bedrooms),
              bathrooms: parseInt(data.propertyDetails.bathrooms),
              area: new Prisma.Decimal(data.propertyDetails.area),
              floor: data.propertyDetails.floor ? parseInt(data.propertyDetails.floor) : null,
              furnished: data.propertyDetails.furnished === 'true' || data.propertyDetails.furnished === true,
              amenities: Array.isArray(data.propertyDetails.amenities)
                ? data.propertyDetails.amenities
                : typeof data.propertyDetails.amenities === 'string'
                ? JSON.parse(data.propertyDetails.amenities)
                : [],
            },
          },
        }),
      },
      include: {
        images: true,
        carDetails: true,
        propertyDetails: true,
        user: {
          select: {
            id: true,
            phone: true,
            fullName: true,
            email: true,
            profilePicture: true,
          },
        },
      },
    });

    const baseUrl = this.getBaseUrl();
    return this.transformListing(listing, baseUrl);
  }

  getBaseUrl(): string {
    return process.env.API_BASE_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:8000';
  }

  async getListings(filters: {
    type?: string;
    purpose?: string;
    minPrice?: string;
    maxPrice?: string;
    location?: string;
    make?: string;
    minYear?: string;
    maxYear?: string;
    propertyType?: string;
    minBedrooms?: string;
    minBathrooms?: string;
    minArea?: string;
    adType?: string;
    page?: string;
    limit?: string;
  }, includePending: boolean = false) {
    const page = parseInt(filters.page || '1', 10);
    const limit = parseInt(filters.limit || '10', 10);
    const skip = (page - 1) * limit;

    const where: Prisma.ListingWhereInput = {};
    
    // Only show approved listings by default, unless admin requests all
    if (!includePending) {
      where.status = 'approved';
    }

    if (filters.type) {
      where.type = filters.type as 'car' | 'property';
    }

    if (filters.purpose) {
      where.purpose = filters.purpose as 'sale' | 'rent';
    }

    if (filters.minPrice || filters.maxPrice) {
      where.price = {};
      if (filters.minPrice) {
        where.price.gte = new Prisma.Decimal(filters.minPrice);
      }
      if (filters.maxPrice) {
        where.price.lte = new Prisma.Decimal(filters.maxPrice);
      }
    }

    if (filters.location) {
      where.location = { contains: filters.location, mode: 'insensitive' };
    }

    if (filters.adType) {
      where.adType = filters.adType as 'star' | 'simple';
    }

    // Car-specific filters
    if (filters.make || filters.minYear || filters.maxYear) {
      where.carDetails = {};
      if (filters.make) {
        where.carDetails.make = { contains: filters.make, mode: 'insensitive' };
      }
      if (filters.minYear || filters.maxYear) {
        where.carDetails.year = {};
        if (filters.minYear) {
          where.carDetails.year.gte = parseInt(filters.minYear);
        }
        if (filters.maxYear) {
          where.carDetails.year.lte = parseInt(filters.maxYear);
        }
      }
    }

    // Property-specific filters
    if (filters.propertyType || filters.minBedrooms || filters.minBathrooms || filters.minArea) {
      where.propertyDetails = {};
      if (filters.propertyType) {
        where.propertyDetails.propertyType = filters.propertyType;
      }
      if (filters.minBedrooms) {
        where.propertyDetails.bedrooms = { gte: parseInt(filters.minBedrooms) };
      }
      if (filters.minBathrooms) {
        where.propertyDetails.bathrooms = { gte: parseInt(filters.minBathrooms) };
      }
      if (filters.minArea) {
        where.propertyDetails.area = { gte: new Prisma.Decimal(filters.minArea) };
      }
    }

    const [listings, total] = await Promise.all([
      prisma.listing.findMany({
        where,
        skip,
        take: limit,
        orderBy: [
          { adType: 'desc' }, // Star listings first
          { createdAt: 'desc' },
        ],
        include: {
          images: true,
          carDetails: true,
          propertyDetails: true,
          user: {
            select: {
              id: true,
              phone: true,
              fullName: true,
              email: true,
              profilePicture: true,
            },
          },
        },
      }),
      prisma.listing.count({ where }),
    ]);

    const baseUrl = this.getBaseUrl();
    return {
      results: listings.map((listing) => this.transformListing(listing, baseUrl)),
      count: total,
      next: skip + limit < total ? `?page=${page + 1}&limit=${limit}` : null,
      previous: page > 1 ? `?page=${page - 1}&limit=${limit}` : null,
    };
  }

  async getListing(id: number) {
    const listing = await prisma.listing.findUnique({
      where: { id },
      include: {
        images: true,
        carDetails: true,
        propertyDetails: true,
        user: {
          select: {
            id: true,
            phone: true,
            fullName: true,
            email: true,
            profilePicture: true,
          },
        },
      },
    });

    if (!listing) {
      throw createError('Listing not found', 404);
    }

    const baseUrl = this.getBaseUrl();
    return this.transformListing(listing, baseUrl);
  }

  async updateListing(id: number, userId: number, data: any) {
    // Check if listing exists and belongs to user
    const existing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!existing) {
      throw createError('Listing not found', 404);
    }

    if (existing.userId !== userId) {
      throw createError('Not authorized to update this listing', 403);
    }

    const updateData: any = {};

    if (data.title) updateData.title = data.title;
    if (data.description) updateData.description = data.description;
    if (data.type) updateData.type = data.type;
    if (data.purpose) updateData.purpose = data.purpose;
    if (data.price) updateData.price = new Prisma.Decimal(data.price);
    if (data.currency) updateData.currency = data.currency;
    if (data.location) updateData.location = data.location;
    if (data.adType) updateData.adType = data.adType;

    // Handle images
    if (data.images && Array.isArray(data.images) && data.images.length > 0) {
      // Delete old images
      await prisma.listingImage.deleteMany({
        where: { listingId: id },
      });
      // Create new images
      updateData.images = {
        create: data.images.map((image: string) => ({ image })),
      };
    }

    // Handle car details
    if (data.carDetails) {
      await prisma.carDetails.upsert({
        where: { listingId: id },
        update: {
          make: data.carDetails.make,
          model: data.carDetails.model,
          year: parseInt(data.carDetails.year),
          mileage: parseInt(data.carDetails.mileage),
          fuelType: data.carDetails.fuel_type,
          transmission: data.carDetails.transmission,
          color: data.carDetails.color,
          engineSize: data.carDetails.engine_size,
        },
        create: {
          listingId: id,
          make: data.carDetails.make,
          model: data.carDetails.model,
          year: parseInt(data.carDetails.year),
          mileage: parseInt(data.carDetails.mileage),
          fuelType: data.carDetails.fuel_type,
          transmission: data.carDetails.transmission,
          color: data.carDetails.color,
          engineSize: data.carDetails.engine_size,
        },
      });
    }

    // Handle property details
    if (data.propertyDetails) {
      const amenities = Array.isArray(data.propertyDetails.amenities)
        ? data.propertyDetails.amenities
        : typeof data.propertyDetails.amenities === 'string'
        ? JSON.parse(data.propertyDetails.amenities)
        : [];

      await prisma.propertyDetails.upsert({
        where: { listingId: id },
        update: {
          propertyType: data.propertyDetails.property_type,
          bedrooms: parseInt(data.propertyDetails.bedrooms),
          bathrooms: parseInt(data.propertyDetails.bathrooms),
          area: new Prisma.Decimal(data.propertyDetails.area),
          floor: data.propertyDetails.floor ? parseInt(data.propertyDetails.floor) : null,
          furnished: data.propertyDetails.furnished === 'true' || data.propertyDetails.furnished === true,
          amenities,
        },
        create: {
          listingId: id,
          propertyType: data.propertyDetails.property_type,
          bedrooms: parseInt(data.propertyDetails.bedrooms),
          bathrooms: parseInt(data.propertyDetails.bathrooms),
          area: new Prisma.Decimal(data.propertyDetails.area),
          floor: data.propertyDetails.floor ? parseInt(data.propertyDetails.floor) : null,
          furnished: data.propertyDetails.furnished === 'true' || data.propertyDetails.furnished === true,
          amenities,
        },
      });
    }

    const listing = await prisma.listing.update({
      where: { id },
      data: updateData,
      include: {
        images: true,
        carDetails: true,
        propertyDetails: true,
        user: {
          select: {
            id: true,
            phone: true,
            fullName: true,
            email: true,
            profilePicture: true,
          },
        },
      },
    });

    const baseUrl = this.getBaseUrl();
    return this.transformListing(listing, baseUrl);
  }

  async deleteListing(id: number, userId: number) {
    const listing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      throw createError('Listing not found', 404);
    }

    if (listing.userId !== userId) {
      throw createError('Not authorized to delete this listing', 403);
    }

    await prisma.listing.delete({
      where: { id },
    });
  }

  async getMyListings(userId: number) {
    const listings = await prisma.listing.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        images: true,
        carDetails: true,
        propertyDetails: true,
        user: {
          select: {
            id: true,
            phone: true,
            fullName: true,
            email: true,
            profilePicture: true,
          },
        },
      },
    });

    const baseUrl = this.getBaseUrl();
    return listings.map((listing) => this.transformListing(listing, baseUrl));
  }

  async getAllListings() {
    const listings = await prisma.listing.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        images: true,
        carDetails: true,
        propertyDetails: true,
        user: {
          select: {
            id: true,
            phone: true,
            fullName: true,
            email: true,
            profilePicture: true,
          },
        },
      },
    });

    const baseUrl = this.getBaseUrl();
    return listings.map((listing) => this.transformListing(listing, baseUrl));
  }

  async approveListing(id: number) {
    const listing = await prisma.listing.update({
      where: { id },
      data: { status: 'approved' },
      include: {
        images: true,
        carDetails: true,
        propertyDetails: true,
        user: {
          select: {
            id: true,
            phone: true,
            fullName: true,
            email: true,
            profilePicture: true,
          },
        },
      },
    });

    const baseUrl = this.getBaseUrl();
    return this.transformListing(listing, baseUrl);
  }

  async rejectListing(id: number) {
    const listing = await prisma.listing.update({
      where: { id },
      data: { status: 'rejected' },
      include: {
        images: true,
        carDetails: true,
        propertyDetails: true,
        user: {
          select: {
            id: true,
            phone: true,
            fullName: true,
            email: true,
            profilePicture: true,
          },
        },
      },
    });

    const baseUrl = this.getBaseUrl();
    return this.transformListing(listing, baseUrl);
  }

  async markListingAsSold(id: number) {
    const listing = await prisma.listing.update({
      where: { id },
      data: { status: 'sold' },
      include: {
        images: true,
        carDetails: true,
        propertyDetails: true,
        user: {
          select: {
            id: true,
            phone: true,
            fullName: true,
            email: true,
            profilePicture: true,
          },
        },
      },
    });

    const baseUrl = this.getBaseUrl();
    return this.transformListing(listing, baseUrl);
  }

  private transformListing(listing: any, baseUrl: string = 'http://localhost:8000') {
    return {
      id: listing.id,
      title: listing.title,
      description: listing.description,
      type: listing.type,
      purpose: listing.purpose,
      price: parseFloat(listing.price.toString()),
      currency: listing.currency,
      location: listing.location,
      images: listing.images.map((img: any) => {
        const imageUrl = img.image;
        if (!imageUrl) return '';
        return imageUrl?.startsWith('http') ? imageUrl : `${baseUrl}${imageUrl}`;
      }),
      user_id: listing.userId,
      user: listing.user
        ? {
            id: listing.user.id,
            phone: listing.user.phone,
            full_name: listing.user.fullName,
            email: listing.user.email,
            profile_picture: listing.user.profilePicture,
          }
        : undefined,
      status: listing.status,
      ad_type: listing.adType,
      car_details: listing.carDetails
        ? {
            make: listing.carDetails.make,
            model: listing.carDetails.model,
            year: listing.carDetails.year,
            mileage: listing.carDetails.mileage,
            fuel_type: listing.carDetails.fuelType,
            transmission: listing.carDetails.transmission,
            color: listing.carDetails.color,
            engine_size: listing.carDetails.engineSize,
          }
        : undefined,
      property_details: listing.propertyDetails
        ? {
            property_type: listing.propertyDetails.propertyType,
            bedrooms: listing.propertyDetails.bedrooms,
            bathrooms: listing.propertyDetails.bathrooms,
            area: parseFloat(listing.propertyDetails.area.toString()),
            floor: listing.propertyDetails.floor,
            furnished: listing.propertyDetails.furnished,
            amenities: listing.propertyDetails.amenities,
          }
        : undefined,
      created_at: listing.createdAt.toISOString(),
      updated_at: listing.updatedAt.toISOString(),
    };
  }
}

export const listingService = new ListingService();

