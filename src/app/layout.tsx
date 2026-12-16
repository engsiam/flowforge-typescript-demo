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
    <html lang="en" className={inter.variable}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
