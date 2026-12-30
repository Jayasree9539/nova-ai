
"use client";

import { useState } from "react";
import { PanelLeftOpen } from "lucide-react";

import Sidebar from "@/components/layout/Sidebar";
import ChatWindow from "@/components/chats/ChatWindow";

export default function HomeClient() {
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [chatWindowKey, setChatWindowKey] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Start new conversation
  const handleNewChat = () => {
    setActiveChatId(null);
    setChatWindowKey((previous) => previous + 1);
  };

  // New conversation created
  const handleChatCreated = (id: string) => {
    setActiveChatId(id);
    setRefreshTrigger((previous) => previous + 1);
  };

  // Refresh chat history
  const handleChatUpdated = () => {
    setRefreshTrigger((previous) => previous + 1);
  };

  // Select previous conversation
  const handleSelectChat = (id: string) => {
    setActiveChatId(id);
  };

  return (
    <main className="flex h-dvh w-full overflow-hidden bg-white text-gray-900 dark:bg-[#09090b] dark:text-white">

      {/* Sidebar */}
      {isSidebarOpen && (
        <Sidebar
          onNewChat={handleNewChat}
          onSelectChat={handleSelectChat}
          activeChatId={activeChatId}
          refreshTrigger={refreshTrigger}
          onToggleSidebar={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Main Dashboard */}
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">

        {/* Sidebar reopen button - floating, takes no layout space */}
        {!isSidebarOpen && (
          <div className="pointer-events-none absolute left-4 top-3 z-30 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              title="Show sidebar"
              aria-label="Show sidebar"
              className="pointer-events-auto rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <PanelLeftOpen size={21} />
            </button>

            <span className="font-semibold text-gray-800 dark:text-white">
              NOVA AI
            </span>
          </div>
        )}

        {/* Chat Window */}
        <ChatWindow
          key={chatWindowKey}
          chatId={activeChatId}
          onChatCreated={handleChatCreated}
          onChatUpdated={handleChatUpdated}
        />

      </div>
    </main>
  );
}
