
"use client";

import {
  Code2,
  Lightbulb,
  BriefcaseBusiness,
  BookOpen,
} from "lucide-react";

interface PromptCardsProps {
  onSelectPrompt: (prompt: string) => void;
}

const prompts = [
  {
    icon: Code2,
    title: "Write code",
    description: "Build a React component",
    prompt: "Create a reusable React button component using TypeScript and Tailwind CSS.",
  },
  {
    icon: Lightbulb,
    title: "Get ideas",
    description: "Explore creative ideas",
    prompt: "Give me five creative ideas for a full-stack developer portfolio project.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Career advice",
    description: "Improve your career",
    prompt: "How can I prepare for a junior full-stack developer interview?",
  },
  {
    icon: BookOpen,
    title: "Learn something",
    description: "Understand new concepts",
    prompt: "Explain how REST APIs work with a practical example.",
  },
];

export default function PromptCards({
  onSelectPrompt,
}: PromptCardsProps) {
  return (
    <div className="grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
      {prompts.map((prompt) => {
        const Icon = prompt.icon;

        return (
          <button
            key={prompt.title}
            onClick={() => onSelectPrompt(prompt.prompt)}
            className="group rounded-xl border border-gray-200 bg-white p-3 text-left transition hover:border-blue-500 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-blue-500"
          >
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Icon size={19} />
            </div>

            <h3 className="text-sm font-semibold">
              {prompt.title}
            </h3>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {prompt.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}
