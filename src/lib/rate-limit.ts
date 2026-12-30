
import "server-only";
import connectDB from "./mongodb";
import RateLimit from "../models/RateLimit";

interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export async function checkRateLimit(
  key: string,
  maximumRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  await connectDB();

  // Ensure the required MongoDB indexes exist.
  await RateLimit.init();

  const now = Date.now();

  const windowStart =
    Math.floor(now / windowMs) * windowMs;

  const expiresAt = new Date(
    windowStart + windowMs * 2
  );

  let record;

  try {
    record = await RateLimit.findOneAndUpdate(
      {
        key,
        windowStart,
      },
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt },
      },
      {
        upsert: true,
        returnDocument: "after",
        setDefaultsOnInsert: true,
      }
    );
  } catch (error) {
    // Handle simultaneous first requests for the same key.
    if (
      typeof error !== "object" ||
      error === null ||
      !("code" in error) ||
      error.code !== 11000
    ) {
      throw error;
    }

    record = await RateLimit.findOneAndUpdate(
      { key, windowStart },
      { $inc: { count: 1 } },
      { returnDocument: "after" }
    );
  }

  if (!record) {
    throw new Error("Unable to check rate limit.");
  }

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((windowStart + windowMs - now) / 1000)
  );

  return {
    allowed: record.count <= maximumRequests,
    retryAfterSeconds,
  };
}
