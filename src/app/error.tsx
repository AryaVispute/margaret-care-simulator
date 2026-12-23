"use client";

import { cn } from "cn";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";

/** Shown if a page breaks. The error itself is not logged, because it could hold a student's words. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-start justify-center gap-6 px-6 py-16 sm:mx-auto sm:max-w-2xl">
      <h1 className="text-4xl font-bold tracking-tight text-primary sm:text-5xl">Something went wrong</h1>
      <p role="alert" className="text-xl leading-relaxed">
        This is a problem with the tool, not with anything you did. The conversation on this page can&apos;t be brought
        back, but you can start again.
      </p>
      <p className="text-xl leading-relaxed">If you&apos;re feeling upset, please talk to your trainer now.</p>
      <div className="flex flex-wrap gap-3">
        <Button className="h-14 px-7 text-lg" onClick={() => retry()}>Try again</Button>
        <Link href="/" className={cn(buttonVariants({ variant: "link" }), "h-14 px-3 text-lg")}>Home</Link>
      </div>
    </main>
  );
}
