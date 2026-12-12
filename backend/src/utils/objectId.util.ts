import mongoose from 'mongoose';
import { AppError } from '../middlewares/error.middleware';

/**
 * Validates that a string is a valid MongoDB ObjectId.
 * Throws a 400 AppError with a descriptive message if invalid.
 */
export const validateObjectId = (id: string, resourceName = 'resource'): void => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${resourceName} ID format`, 400);
  }
};
