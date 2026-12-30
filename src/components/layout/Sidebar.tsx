"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  MessageSquare,
  Plus,
  Search,
  Settings,
  Sparkles,
  PanelLeftClose,
  Trash2,
  LogOut,
  LoaderCircle,
} from "lucide-react";

import ThemeToggle from "../ui/TheamToggle";

interface SidebarProps {
  onNewChat: () => void;
  onToggleSidebar: () => void;
  onSelectChat: (id: string) => void;
  activeChatId: string | null;
  refreshTrigger: number;
}

interface ChatSummary {
  id: string;
  title: string;
  preview: string;
  createdAt: string;
  updatedAt: string;
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
}

export default function Sidebar({
  onNewChat,
  onSelectChat,
  activeChatId,
  refreshTrigger,
  onToggleSidebar,
}: SidebarProps) {
  const router = useRouter();

  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  // ---------------------------------------------
  // FETCH CURRENT USER
  // ---------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function fetchUser() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        const data = await response.json();

        if (!response.ok || !data.authenticated) {
          throw new Error("Unable to verify login session.");
        }

        if (!cancelled) {
          setUser(data.user);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("User profile error:", error);
          setError("Unable to verify your account.");
        }
      }
    }

    fetchUser();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // ---------------------------------------------
  // FETCH CONVERSATIONS FROM MONGODB
  // ---------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function fetchChats() {
      try {
        const response = await fetch("/api/chats", {
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load conversations.");
        }

        const data: ChatSummary[] = await response.json();

        if (!cancelled) {
          setChats(data);
          setError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setError(
            error instanceof Error ? error.message : "Failed to load chats.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchChats();

    return () => {
      cancelled = true;
    };
  }, [refreshTrigger, router]);

  // ---------------------------------------------
  // SEARCH CONVERSATIONS
  // ---------------------------------------------

  const filteredChats = chats.filter((chat) =>
    chat.title.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // ---------------------------------------------
  // DELETE CONVERSATION
  // ---------------------------------------------

  const handleDeleteChat = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?",
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`/api/chats/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete conversation.");
      }

      setChats((previous) => previous.filter((chat) => chat.id !== id));

      if (activeChatId === id) {
        onNewChat();
      }
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : "Unable to delete conversation.",
      );
    }
  };

  // ---------------------------------------------
  // LOGOUT
  // ---------------------------------------------

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Logout failed.");
      }

      setUser(null);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to logout. Please try again.",
      );

      setLoggingOut(false);
    }
  };

  // ---------------------------------------------
  // SIDEBAR UI
  // ---------------------------------------------

  return (
    <aside className="flex h-dvh w-[270px] shrink-0 flex-col border-r border-gray-200 bg-gray-50 text-gray-900 dark:border-zinc-800 dark:bg-[#111113] dark:text-white">
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-5">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-white">
            <Sparkles size={21} />
          </div>

          <span className="text-xl font-bold tracking-tight">NOVA AI</span>
        </div>

        <button
          type="button"
          onClick={onToggleSidebar}
          title="Hide sidebar"
          aria-label="Hide sidebar"
          className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-200 hover:text-gray-900 dark:hover:bg-zinc-800 dark:hover:text-white"
        >
          <PanelLeftClose size={20} />
        </button>
      </div>

      {/* New Chat */}
      <div className="px-4 pt-5">
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <Plus size={19} />
          New Chat
        </button>
      </div>

      {/* Search */}
      <div className="px-4 pt-4">
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-gray-500 dark:border-zinc-800 dark:bg-zinc-900">
          <Search size={17} />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
          />
        </div>
      </div>

      {/* Recent Chats */}
      <div className="flex-1 overflow-y-auto px-4 pt-7">
        <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Recent Chats
        </p>

        {loading ? (
          <p className="px-2 py-3 text-sm text-gray-400">
            Loading conversations...
          </p>
        ) : error ? (
          <p className="px-2 py-3 text-sm text-red-500">{error}</p>
        ) : filteredChats.length === 0 ? (
          <p className="px-2 py-3 text-sm text-gray-400">
            {searchQuery
              ? "No matching conversations."
              : "Your conversations will appear here."}
          </p>
        ) : (
          <div className="space-y-1">
            {filteredChats.map((chat) => (
              <div
                key={chat.id}
                className={`group flex items-center gap-1 rounded-lg transition ${
                  activeChatId === chat.id
                    ? "bg-gray-200 dark:bg-zinc-800"
                    : "hover:bg-gray-200 dark:hover:bg-zinc-800"
                }`}
              >
                <button
                  onClick={() => onSelectChat(chat.id)}
                  title={chat.title}
                  className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left text-sm"
                >
                  <MessageSquare size={16} className="shrink-0 text-gray-400" />

                  <span className="truncate">{chat.title}</span>
                </button>

                <button
                  onClick={() => handleDeleteChat(chat.id)}
                  title="Delete conversation"
                  aria-label={`Delete ${chat.title}`}
                  className="mr-2 rounded-md p-1.5 text-gray-400 opacity-100 transition hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Section */}
      <div className="border-t border-gray-200 p-4 dark:border-zinc-800">
        {/* Settings and Theme */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm">
            <Settings size={18} className="text-gray-500" />
            Settings
          </div>

          <ThemeToggle />
        </div>

        {/* User Profile */}
        <div className="flex items-center gap-3 rounded-xl p-2 hover:bg-gray-200 dark:hover:bg-zinc-800">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 text-sm font-bold text-white">
            {user?.name?.charAt(0).toUpperCase() || "U"}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {user?.name || "Loading..."}
            </p>

            <p className="truncate text-xs text-gray-500">
              {user?.email || "NOVA AI User"}
            </p>
          </div>
        </div>

        {/* Logout Error */}
        {logoutError && (
          <p className="mt-2 text-center text-xs text-red-500">{logoutError}</p>
        )}

        {/* Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-800 dark:text-gray-300 dark:hover:border-red-900 dark:hover:bg-red-950/30 dark:hover:text-red-400"
        >
          {loggingOut ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <LogOut size={17} />
          )}

          {loggingOut ? "Signing out..." : "Logout"}
        </button>
      </div>
    </aside>
  );
}
