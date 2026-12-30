
import mongoose from "mongoose";

import { verifySession } from "./auth";
import connectDB from "./mongodb";
import User from "../models/User";


export async function getCurrentUser() {
  try {
    // 1. Verify the login session.
    const session = await verifySession();

    if (!session) {
      return null;
    }

    // 2. Validate the user ID.
    if (!mongoose.isValidObjectId(session.userId)) {
      return null;
    }

    // 3. Connect to MongoDB.
    await connectDB();

    // 4. Find the actual registered user.
    // Never trust user information supplied by the frontend.
    const user = await User.findById(session.userId)
      .select("_id name email")
      .lean();

    if (!user) {
      return null;
    }

    return user;
  } catch (error) {
    console.error("Current user verification error:", error);
    return null;
  }
}
