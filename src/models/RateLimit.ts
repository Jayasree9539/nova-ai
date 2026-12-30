
import mongoose, { Schema } from "mongoose";

interface IRateLimit {
  key: string;
  windowStart: number;
  count: number;
  expiresAt: Date;
}

const RateLimitSchema = new Schema<IRateLimit>({
  key: {
    type: String,
    required: true,
  },

  windowStart: {
    type: Number,
    required: true,
  },

  count: {
    type: Number,
    required: true,
    default: 0,
  },

  expiresAt: {
    type: Date,
    required: true,
  },
});

RateLimitSchema.index(
  { key: 1, windowStart: 1 },
  { unique: true }
);

RateLimitSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

const RateLimit =
  mongoose.models.RateLimit ||
  mongoose.model<IRateLimit>("RateLimit", RateLimitSchema);

export default RateLimit;
