
"use client";

import { useState } from "react";
import { Send, Paperclip, LoaderCircle } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

export default function ChatInput({
  onSend,
  disabled = false,
}: ChatInputProps) {
  const [message, setMessage] = useState("");

  const handleSubmit = () => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage || disabled) return;

    onSend(trimmedMessage);
    setMessage("");
  };

  return (
    <div className="w-full max-w-3xl">

      <div className="rounded-2xl border border-gray-200 bg-white p-2 shadow-sm dark:border-zinc-700 dark:bg-[#18181b]">

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey
            ) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder="Message NOVA AI..."
          rows={2}
          disabled={disabled}
          className="w-full resize-none bg-transparent px-2 py-2 text-sm outline-none placeholder:text-gray-400 disabled:opacity-60"
        />

        <div className="flex items-center justify-between pt-2">

          <button
            type="button"
            disabled
            title="File attachments coming soon"
            className="rounded-lg p-2 text-gray-400"
          >
            <Paperclip size={19} />
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!message.trim() || disabled}
            aria-label="Send message"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {disabled ? (
              <LoaderCircle
                size={19}
                className="animate-spin"
              />
            ) : (
              <Send size={18} />
            )}
          </button>

        </div>
      </div>

      <p className="mt-2 text-center text-xs text-gray-400">
        NOVA AI can make mistakes. Verify important information.
      </p>

    </div>
  );
}
