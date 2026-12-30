
import { NextResponse } from "next/server";


import connectDB from "@/lib/mongodb";
import Chat from "@/models/Chat";
import { getCurrentUser } from "@/lib/current-user";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginRequest } from "@/lib/security";

export const runtime = "nodejs";

// GET: List the authenticated user's conversations.
export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    await connectDB();

    const chats = await Chat.find({
      userId: user._id,
    })
      .sort({ updatedAt: -1 })
      .select("title messages createdAt updatedAt")
      .lean();

    const formattedChats = chats.map((chat) => {
      const lastMessage =
        chat.messages[chat.messages.length - 1];

      return {
        id: chat._id.toString(),
        title: chat.title,
        preview: lastMessage?.content ?? "",
        createdAt: chat.createdAt,
        updatedAt: chat.updatedAt,
      };
    });

    return NextResponse.json(formattedChats);

  } catch (error) {
    console.error("Fetch chats error:", error);

    return NextResponse.json(
      { error: "Failed to fetch conversations." },
      { status: 500 }
    );
  }
}

// POST: Create a conversation.
export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 }
      );
    }

    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in." },
        { status: 401 }
      );
    }

    const limit = await checkRateLimit(
      `create-chat:${user._id.toString()}`,
      20,
      60 * 1000
    );

    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many conversations created. Please wait." },
        {
          status: 429,
          headers: {
            "Retry-After": String(limit.retryAfterSeconds),
          },
        }
      );
    }

    const body = await request.json();

    const firstMessage =
      typeof body.firstMessage === "string"
        ? body.firstMessage.trim()
        : "";

    if (!firstMessage || firstMessage.length > 12000) {
      return NextResponse.json(
        { error: "A valid first message is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const chat = await Chat.create({
      userId: user._id,
      title: firstMessage.slice(0, 60),
      messages: [
        {
          role: "user",
          content: firstMessage,
        },
      ],
    });

    return NextResponse.json(
      {
        id: chat._id.toString(),
        title: chat.title,
        messages: chat.messages,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Create chat error:", error);

    return NextResponse.json(
      { error: "Failed to create conversation." },
      { status: 500 }
    );
  }
}
