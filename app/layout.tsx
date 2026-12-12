import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import Link from "next/link";

const defaultUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: "Study Tracker | CS348",
  description: "Track study sessions and explore your study time by course.",
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  display: "swap",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.className} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <nav aria-label="Main navigation" className="border-b bg-background">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-5">
              <Link href="/" className="font-semibold tracking-tight">Study Tracker<span className="ml-2 text-xs font-normal text-muted-foreground">CS348</span>
              </Link>
              <div className="flex gap-6 text-sm">
                <Link href="/" className="hover:underline">Sessions</Link>
                <Link href="/report" className="hover:underline">Report</Link>
              </div>
            </div>
          </nav>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
