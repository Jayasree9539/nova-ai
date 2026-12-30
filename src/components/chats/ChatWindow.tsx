
"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Sparkles, Pencil, Check, X } from "lucide-react";

import PromptCards from "./PromptCards";
import ChatInput from "./ChatInput";
import MessageBubble from "./MessageBubble";

// Message interface
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

// Component props
interface ChatWindowProps {
  chatId: string | null;
  onChatCreated: (id: string) => void;
  onChatUpdated: () => void;
}

// MongoDB message format
interface SavedChatMessage {
  role: "user" | "assistant";
  content: string;
}

// Stream Gemini response.
// This helper is outside the React component.
async function readGeminiStream(
  response: Response,
  onUpdate: (content: string) => void
): Promise<string> {
  if (!response.body) {
    throw new Error("Response stream is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let assistantContent = "";

  while (true) {
    const { done, value } = await reader.read();

    if (done) break;

    assistantContent =
      assistantContent + decoder.decode(value, {
        stream: true,
      });

    onUpdate(assistantContent);
  }

  const remaining = decoder.decode();

  if (remaining) {
    assistantContent = assistantContent + remaining;
    onUpdate(assistantContent);
  }

  if (!assistantContent.trim()) {
    throw new Error("Gemini returned an empty response.");
  }

  return assistantContent;
}

export default function ChatWindow({
  chatId,
  onChatCreated,
  onChatUpdated,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Edit message states
  const [editingMessageId, setEditingMessageId] =
    useState<string | null>(null);

  const [editText, setEditText] = useState("");

  // Generate unique message IDs
  const messageIdPrefix = useId();
  const messageIdCounterRef = useRef(0);

  const createMessageId = () => {
    messageIdCounterRef.current += 1;

    return `${messageIdPrefix}-${messageIdCounterRef.current}`;
  };

  // Track active conversation
  const activeChatIdRef = useRef<string | null>(chatId);

  // --------------------------------------------------
  // LOAD EXISTING CONVERSATION
  // --------------------------------------------------

  useEffect(() => {
    if (chatId === activeChatIdRef.current) return;

    activeChatIdRef.current = chatId;

    setMessages([]);
    setLoadError(null);
    setEditingMessageId(null);
    setEditText("");
    setLoading(false);

    if (!chatId) return;

    const selectedChatId = chatId;
    let cancelled = false;

    async function loadChat() {
      try {
        const response = await fetch(
          `/api/chats/${selectedChatId}`
        );

        if (!response.ok) {
          const data = await response.json();

          throw new Error(
            data.error || "Failed to load conversation."
          );
        }

        const data = await response.json();

        if (cancelled) return;

        const loadedMessages: Message[] =
          data.messages.map(
            (message: SavedChatMessage, index: number) => ({
              id: `${selectedChatId}-${index}`,
              role: message.role,
              content: message.content,
            })
          );

        setMessages(loadedMessages);

      } catch (error) {
        if (cancelled) return;

        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load conversation."
        );
      }
    }

    loadChat();

    return () => {
      cancelled = true;
    };
  }, [chatId]);

  // --------------------------------------------------
  // SAVE CONVERSATION TO MONGODB
  // --------------------------------------------------

  const saveConversation = async (
    id: string,
    savedMessages: SavedChatMessage[]
  ) => {
    const response = await fetch(
      `/api/chats/${id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: savedMessages,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "Failed to save conversation."
      );
    }
  };

  // --------------------------------------------------
  // GENERATE GEMINI RESPONSE
  // --------------------------------------------------

  const generateResponse = async (
    history: SavedChatMessage[],
    assistantId: string
  ): Promise<string> => {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: history.slice(-20),
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();

      throw new Error(
        errorData.error || "Unable to generate AI response."
      );
    }

    return readGeminiStream(response, (content) => {
      setMessages((previous) =>
        previous.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                content,
              }
            : message
        )
      );
    });
  };

  // --------------------------------------------------
  // SEND NEW MESSAGE
  // --------------------------------------------------

  const handleSend = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMessage: Message = {
      id: createMessageId(),
      role: "user",
      content: text.trim(),
    };

    const assistantId = createMessageId();

    const assistantMessage: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
    };

    const nextMessages = [
      ...messages,
      userMessage,
    ];

    const history: SavedChatMessage[] =
      nextMessages.map(({ role, content }) => ({
        role,
        content,
      }));

    setMessages([
      ...nextMessages,
      assistantMessage,
    ]);

    setLoadError(null);
    setLoading(true);

    try {
      let conversationId = activeChatIdRef.current;

      // Create new conversation
      if (!conversationId) {
        const createResponse = await fetch(
          "/api/chats",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              firstMessage: userMessage.content,
            }),
          }
        );

        const createdChat = await createResponse.json();

        if (!createResponse.ok) {
          throw new Error(
            createdChat.error ||
              "Failed to create conversation."
          );
        }

        const newChatId: unknown = createdChat.id;

        if (
          typeof newChatId !== "string" ||
          !newChatId.trim()
        ) {
          throw new Error("Invalid conversation ID.");
        }

        conversationId = newChatId;

        activeChatIdRef.current = newChatId;

        onChatCreated(newChatId);

      } else {
        // Save user message in existing conversation
        await saveConversation(
          conversationId,
          history
        );

        onChatUpdated();
      }

      if (!conversationId) {
        throw new Error("Conversation ID is missing.");
      }

      // Generate Gemini response
      const assistantContent = await generateResponse(
        history,
        assistantId
      );

      // Save user and assistant messages
      const finalMessages: SavedChatMessage[] = [
        ...history,
        {
          role: "assistant",
          content: assistantContent,
        },
      ];

      await saveConversation(
        conversationId,
        finalMessages
      );

      onChatUpdated();

    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Unable to connect to NOVA AI.";

      setMessages((previous) =>
        previous.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                content: `⚠️ ${errorMessage}`,
              }
            : message
        )
      );

    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // EDIT AND REGENERATE MESSAGE
  // --------------------------------------------------

  const handleSaveEdit = async (
    messageId: string
  ) => {
    if (!editText.trim() || loading) return;

    const messageIndex = messages.findIndex(
      (message) => message.id === messageId
    );

    if (messageIndex === -1) return;

    const originalMessage = messages[messageIndex];

    if (originalMessage.role !== "user") return;

    const conversationId = activeChatIdRef.current;

    if (!conversationId) {
      setLoadError("Conversation ID is missing.");
      return;
    }

    const editedContent = editText.trim();

    // Remove all messages after the edited message.
    const editedMessages: Message[] = messages
      .slice(0, messageIndex + 1)
      .map((message, index) =>
        index === messageIndex
          ? {
              ...message,
              content: editedContent,
            }
          : message
      );

    const editedHistory: SavedChatMessage[] =
      editedMessages.map(({ role, content }) => ({
        role,
        content,
      }));

    const assistantId = createMessageId();

    const assistantMessage: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
    };

    setMessages([
      ...editedMessages,
      assistantMessage,
    ]);

    setEditingMessageId(null);
    setEditText("");
    setLoadError(null);
    setLoading(true);

    try {
      // Save edited user message first.
      await saveConversation(
        conversationId,
        editedHistory
      );

      onChatUpdated();

      // Generate a new Gemini response.
      const assistantContent = await generateResponse(
        editedHistory,
        assistantId
      );

      // Save the new assistant response.
      const finalMessages: SavedChatMessage[] = [
        ...editedHistory,
        {
          role: "assistant",
          content: assistantContent,
        },
      ];

      await saveConversation(
        conversationId,
        finalMessages
      );

      onChatUpdated();

    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Unable to regenerate response.";

      setMessages((previous) =>
        previous.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                content: `⚠️ ${errorMessage}`,
              }
            : message
        )
      );

    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // START EDITING
  // --------------------------------------------------

  const handleStartEdit = (message: Message) => {
    setEditingMessageId(message.id);
    setEditText(message.content);
    setLoadError(null);
  };

  const handleCancelEdit = () => {
    setEditingMessageId(null);
    setEditText("");
  };

  const isEmpty = messages.length === 0;

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <section className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">

      <div className="flex min-h-0 flex-1 flex-col">

        {isEmpty ? (

          // Welcome screen
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-3">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-lg shadow-blue-500/20">
              <Sparkles size={25} />
            </div>

            <div className="text-center">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                How can I help you today?
              </h1>

              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Ask anything, explore ideas, or start a conversation.
              </p>
            </div>

            <PromptCards onSelectPrompt={handleSend} />

            {loadError && (
              <p className="text-sm text-red-500">
                {loadError}
              </p>
            )}

          </div>

        ) : (

          // Conversation messages
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-8">

              {messages.map((message, index) => (

                <div key={message.id} className="group">

                  <MessageBubble
                    role={message.role}
                    content={
                      message.role === "assistant" &&
                      loading &&
                      index === messages.length - 1 &&
                      !message.content
                        ? "Thinking..."
                        : message.content
                    }
                  />

                  {/* Edit button for user messages */}
                  {message.role === "user" &&
                    !loading &&
                    editingMessageId !== message.id && (

                    <div className="mt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(message)}
                        className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-gray-500 transition hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-zinc-800 dark:hover:text-blue-400"
                      >
                        <Pencil size={13} />
                        Edit
                      </button>
                    </div>
                  )}

                  {/* Edit message box */}
                  {editingMessageId === message.id && (

                    <div className="mt-3 rounded-xl border border-blue-300 bg-white p-3 shadow-sm dark:border-blue-900 dark:bg-zinc-900">

                      <textarea
                        value={editText}
                        onChange={(event) =>
                          setEditText(event.target.value)
                        }
                        rows={3}
                        autoFocus
                        className="w-full resize-y bg-transparent text-sm text-gray-900 outline-none dark:text-white"
                      />

                      <div className="mt-3 flex items-center justify-end gap-2">

                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs text-gray-500 transition hover:bg-gray-100 dark:hover:bg-zinc-800"
                        >
                          <X size={14} />
                          Cancel
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleSaveEdit(message.id)
                          }
                          disabled={!editText.trim() || loading}
                          className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Check size={14} />
                          Save & Regenerate
                        </button>

                      </div>
                    </div>
                  )}

                </div>
              ))}

              {loadError && (
                <p className="text-sm text-red-500">
                  {loadError}
                </p>
              )}

            </div>
          </div>
        )}

      </div>

      {/* Chat input */}
      <div className="shrink-0 px-4 pb-3 pt-2 sm:px-8">
        <div className="mx-auto flex w-full justify-center">

          <ChatInput
            onSend={handleSend}
            disabled={
              loading || editingMessageId !== null
            }
          />

        </div>
      </div>

    </section>
  );
}
