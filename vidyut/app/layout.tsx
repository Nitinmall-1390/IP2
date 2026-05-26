import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Attention Monitoring System | ESP8266 IoT Project",
  description:
    "An ESP8266-powered real-time distraction detection system using IR sensors, WiFi connectivity, and a live web dashboard. Complete firmware architecture and interactive documentation.",
  keywords: [
    "ESP8266",
    "IoT",
    "Attention Monitoring",
    "IR Sensor",
    "Arduino",
    "NodeMCU",
    "Embedded Systems",
    "WebSocket",
  ],
  authors: [{ name: "Vidyut Systems" }],
  openGraph: {
    title: "Attention Monitoring System | ESP8266 IoT",
    description: "Real-time distraction detection with ESP8266 + IR sensor + WiFi dashboard",
    type: "website",
  },
};

import { SocketProvider } from "@/components/providers/SocketProvider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <SocketProvider>{children}</SocketProvider>
      </body>
    </html>
  );
}
