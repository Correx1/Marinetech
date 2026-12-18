import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { GlobalSystemProvider } from "@/context/GlobalSystemContext";
import { Toaster } from "react-hot-toast";
import TopNavigation from "@/components/layout/TopNavigation";
import ScenarioQuickGuide from "@/components/training/ScenarioQuickGuide";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MV MARINETECH - Marine Engine Room Simulator",
  description: "CORR-style marine engine room simulator and training platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <GlobalSystemProvider>
          <TopNavigation />
          <ScenarioQuickGuide />
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#0f1f3a',
                color: '#fff',
                border: '1px solid #1e3a5f',
              },
              success: {
                iconTheme: {
                  primary: '#22c55e',
                  secondary: '#fff',
                },
              },
              error: {
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </GlobalSystemProvider>
      </body>
    </html>
  );
}
