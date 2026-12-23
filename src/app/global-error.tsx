"use client";

/** Only shown if the page layout itself breaks, so it brings its own styles. */
export default function GlobalError() {
  return (
    <html lang="en-AU">
      <body style={{ fontFamily: "system-ui, sans-serif", maxWidth: "36rem", margin: "20vh auto", padding: "0 1.5rem", fontSize: "1.25rem", lineHeight: 1.6 }}>
        <title>Something went wrong | Margaret Care Simulator</title>
        <h1>Something went wrong</h1>
        <p>This is a problem with the tool, not with anything you did.</p>
        <p>If you&apos;re feeling upset, please talk to your trainer now.</p>
        <button type="button" onClick={() => window.location.reload()} style={{ font: "inherit", padding: "0.75rem 1.5rem" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
