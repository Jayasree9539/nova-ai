
import type { Metadata } from "next";
import "./globals.css";
import ThemeProvider from "@/components/ui/TheamProvider";

export const metadata: Metadata = {
  title: "NOVA AI - Your Intelligent Assistant",
  description:
    "Chat with NOVA AI, your intelligent AI assistant.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
