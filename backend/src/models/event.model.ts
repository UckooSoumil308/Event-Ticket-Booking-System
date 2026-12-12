import mongoose, { Document, Schema } from 'mongoose';

export interface IEvent extends Document {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Mongoose schema for events.
 * eventCode is stored trimmed and uppercased with a unique index.
 */
const eventSchema = new Schema<IEvent>(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    dateTime: {
      type: Date,
      required: true,
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ dateTime: 1 });
eventSchema.index({ category: 1 });
eventSchema.index({ ticketPrice: 1 });

export const Event = mongoose.model<IEvent>('Event', eventSchema);
