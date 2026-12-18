import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { GlobalSystemProvider } from "@/context/GlobalSystemContext";
import { Toaster } from "react-hot-toast";
import TopNavigation from "@/components/layout/TopNavigation";
import EducationDebriefCard from "@/components/training/EducationDebriefCard";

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
          {children}
          <EducationDebriefCard />
          <Toaster
            position="bottom-left"
            toastOptions={{
              duration: 3500,
              style: {
                background: '#0d1729',
                color: '#f1f5f9',
                border: '1px solid #334155',
                fontSize: '12px',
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
