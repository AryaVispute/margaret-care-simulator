import type { Metadata } from "next";
import { cn } from "cn";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-start justify-center gap-6 px-6 py-16 sm:mx-auto sm:max-w-2xl">
      <h1 className="text-4xl font-bold tracking-tight text-primary sm:text-5xl">This page isn&apos;t here</h1>
      <p className="text-xl leading-relaxed">The address may be wrong, or the page may have moved.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/practice" className={cn(buttonVariants(), "h-14 px-7 text-lg")}>Start practice</Link>
        <Link href="/" className={cn(buttonVariants({ variant: "link" }), "h-14 px-3 text-lg")}>Home</Link>
      </div>
    </main>
  );
}
