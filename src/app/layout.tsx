import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { Shell } from "@/components/shell";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "FlowForge — Team Project & Task Management",
  description:
    "FlowForge is a full-stack TypeScript SaaS demo by Md. Shohrab Hossain (INFINISOFT TECHNOLOGY): Next.js, React, Node.js REST APIs, Prisma/PostgreSQL schema, zod validation and vitest-tested business logic.",
  authors: [{ name: "Md. Shohrab Hossain", url: "https://github.com/engsiam" }],
  keywords: ["TypeScript", "Next.js", "React", "Node.js", "REST API", "Prisma", "PostgreSQL"],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        {/* Apply the saved theme before first paint — no flash of dark
            for light-theme users. Toggle lives in the shell. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('flowforge:theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}",
          }}
        />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
