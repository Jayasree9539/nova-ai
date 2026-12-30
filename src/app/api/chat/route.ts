
import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/current-user";
import { checkRateLimit } from "@/lib/rate-limit";
import { isSameOriginRequest } from "@/lib/security";



export const runtime = "nodejs";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function POST(request: Request) {
  try {
    // 1. Verify the request comes from our own website.
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 }
      );
    }

    // 2. Require an authenticated user.
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please log in to use NOVA AI." },
        { status: 401 }
      );
    }

    // 3. Apply per-user usage limits.
    const minuteLimit = await checkRateLimit(
      `gemini-minute:${user._id.toString()}`,
      10,
      60 * 1000
    );

    const dailyLimit = await checkRateLimit(
      `gemini-day:${user._id.toString()}`,
      100,
      24 * 60 * 60 * 1000
    );

    if (!minuteLimit.allowed || !dailyLimit.allowed) {
      const retryAfter = Math.max(
        minuteLimit.allowed ? 0 : minuteLimit.retryAfterSeconds,
        dailyLimit.allowed ? 0 : dailyLimit.retryAfterSeconds
      );

      return NextResponse.json(
        {
          error: "You have reached your NOVA AI usage limit. Please try again later.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
          },
        }
      );
    }

    // 4. Verify Gemini API configuration.
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key is not configured." },
        { status: 500 }
      );
    }

    // 5. Validate incoming messages.
    const body = await request.json();
    const messages = body?.messages;

    if (
      !Array.isArray(messages) ||
      messages.length === 0 ||
      messages.length > 20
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

    const chatMessages = messages as ChatMessage[];

    if (
      chatMessages[chatMessages.length - 1].role !== "user"
    ) {
      return NextResponse.json(
        { error: "The last message must be from the user." },
        { status: 400 }
      );
    }

    // 6. Generate Gemini response.
    const ai = new GoogleGenAI({ apiKey });

    const geminiStream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash-lite",

      contents: chatMessages.map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }],
      })),

      config: {
        systemInstruction:
          "You are NOVA AI, a helpful, intelligent and friendly AI assistant. Give accurate, clear and useful answers. Format code and explanations properly.",
      },
    });

    const encoder = new TextEncoder();

    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of geminiStream) {
            if (chunk.text) {
              controller.enqueue(
                encoder.encode(chunk.text)
              );
            }
          }

          controller.close();
        } catch (error) {
          console.error("Gemini streaming error:", error);
          controller.error(error);
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });

  } catch (error) {
    console.error("Gemini API Error:", error);

    return NextResponse.json(
      {
        error: "Unable to generate an AI response. Please try again.",
      },
      { status: 500 }
    );
  }
}
