import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "LLMLeaks: Deterministic LLM Cost Optimizer",
  description:
    "Audit your LLM API bill across 6 providers using a penny-reconciled 5-lever pipeline: downgrade, routing, caching, batch or off-peak, and Meterline commit.",
  openGraph: {
    title: "LLMLeaks: Stop overpaying for LLM tokens",
    description:
      "Compare OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Groq with real caching minimums, context cliffs, and zero double-counting.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "LLMLeaks: Deterministic LLM Cost Optimizer",
    description:
      "Find how much you can save across 6 LLM providers without guessing.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-[var(--bg)] font-sans text-[var(--ink)] antialiased selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]">
        {children}
      </body>
    </html>
  );
}
