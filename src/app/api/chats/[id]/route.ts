
import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Chat, {type ChatMessage} from "@/models/Chat";
import { getCurrentUser } from "@/lib/current-user";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginRequest } from "@/lib/security";

export const runtime = "nodejs";

type Context = {
  params: Promise<{ id: string }>;
};

// GET: Retrieve one conversation owned by the current user.
export async function GET(
  _request: Request,
  context: Context
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid conversation ID." },
        { status: 400 }
      );
    }

    await connectDB();

    const chat = await Chat.findOne({
      _id: id,
      userId: user._id,
    }).lean();

    if (!chat) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: chat._id.toString(),
      title: chat.title,
      messages: chat.messages,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
    });

  } catch (error) {
    console.error("Load chat error:", error);

    return NextResponse.json(
      { error: "Failed to load conversation." },
      { status: 500 }
    );
  }
}

// PATCH: Update a conversation owned by the current user.
export async function PATCH(
  request: Request,
  context: Context
) {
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
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    const limit = await checkRateLimit(
      `chat-update:${user._id.toString()}`,
      60,
      60 * 1000
    );

    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many update requests." },
        {
          status: 429,
          headers: {
            "Retry-After": String(limit.retryAfterSeconds),
          },
        }
      );
    }

    const { id } = await context.params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid conversation ID." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const messages = body?.messages;

    if (
      !Array.isArray(messages) ||
      messages.length === 0 ||
      messages.length > 100
    ) {
      return NextResponse.json(
        { error: "Invalid messages." },
        { status: 400 }
      );
    }

    const validMessages = messages.every(
      (message: unknown) => {
        if (
          typeof message !== "object" ||
          message === null
        ) {
          return false;
        }

        const item = message as Record<string, unknown>;

        return (
          (item.role === "user" ||
            item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.trim().length > 0 &&
          item.content.length <= 12000
        );
      }
    );

    if (!validMessages) {
      return NextResponse.json(
        { error: "Invalid message format." },
        { status: 400 }
      );
    }

    await connectDB();

    // The ownership check is part of the query itself.
    const chat = await Chat.findOne({
      _id: id,
      userId: user._id,
    });

    if (!chat) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    const validatedMessages = messages as ChatMessage[];

    chat.messages = validatedMessages;

    const firstUserMessage = validatedMessages.find(
      (message) => message.role === "user"
    );

    if (firstUserMessage) {
      chat.title = firstUserMessage.content.slice(0, 60);
    }

    await chat.save();

    return NextResponse.json({
      success: true,
      id: chat._id.toString(),
      title: chat.title,
      messages: chat.messages,
    });

  } catch (error) {
    console.error("Update chat error:", error);

    return NextResponse.json(
      { error: "Failed to update conversation." },
      { status: 500 }
    );
  }
}

// DELETE: Delete only the current user's conversation.
export async function DELETE(
  request: Request,
  context: Context
) {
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
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    const limit = await checkRateLimit(
      `chat-delete:${user._id.toString()}`,
      20,
      60 * 1000
    );

    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many delete requests." },
        {
          status: 429,
          headers: {
            "Retry-After": String(limit.retryAfterSeconds),
          },
        }
      );
    }

    const { id } = await context.params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid conversation ID." },
        { status: 400 }
      );
    }

    await connectDB();

    const chat = await Chat.findOneAndDelete({
      _id: id,
      userId: user._id,
    });

    if (!chat) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Conversation deleted successfully.",
    });

  } catch (error) {
    console.error("Delete chat error:", error);

    return NextResponse.json(
      { error: "Failed to delete conversation." },
      { status: 500 }
    );
  }
}
