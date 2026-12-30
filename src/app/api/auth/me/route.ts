
import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import { verifySession, deleteSession } from "@/lib/auth";
export const runtime = "nodejs";

export async function GET() {
  try {
    // 1. Verify the authentication session.
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 }
      );
    }

    // 2. Validate the user ID.
    if (!mongoose.isValidObjectId(session.userId)) {
      await deleteSession();

      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 }
      );
    }

    // 3. Connect to MongoDB.
    await connectDB();

    // 4. Find the logged-in user.
    const user = await User.findById(session.userId)
      .select("name email")
      .lean();

    if (!user) {
      await deleteSession();

      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 }
      );
    }

    // 5. Return safe user information.
    return NextResponse.json({
      authenticated: true,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    });

  } catch (error) {
    console.error("Session verification error:", error);

    return NextResponse.json(
      { error: "Unable to verify session." },
      { status: 500 }
    );
  }
}
