// src/app/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { appLogout } from "@/lib/logout";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Fitbear AI",
  description: "Indian-first health, fitness, and nutrition assistant",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background text-foreground`}>
        <header className="border-b">
          <nav className="container mx-auto flex items-center justify-between px-4 py-3">
            <a href="/" className="text-base font-semibold">Fitbear AI</a>
            <div className="flex items-center gap-4">
              <a href="/dashboard" className="text-sm hover:underline">Dashboard</a>
              <a href="/coach" className="text-sm hover:underline">Coach</a>
              <a href="/menu-scanner" className="text-sm hover:underline">Menu Scanner</a>
              <a href="/meal-scanner" className="text-sm hover:underline">Meal Scanner</a>
              <a href="/logs" className="text-sm hover:underline">Logs</a>
              <a href="/profile" className="text-sm hover:underline">Profile</a>
              <a href="/settings" className="text-sm hover:underline">Settings</a>
              <button
                onClick={appLogout}
                className="text-sm hover:underline"
                aria-label="Logout"
                title="Logout"
              >
                Logout
              </button>
            </div>
          </nav>
        </header>
        <main className="container mx-auto px-4 py-6">
          {children}
        </main>
        <footer className="border-t">
          <div className="container mx-auto px-4 py-6 text-xs text-muted-foreground">
            © {new Date().getFullYear()} Fitbear AI. General wellness guidance only; not medical advice.
          </div>
        </footer>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}



