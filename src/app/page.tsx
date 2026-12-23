export default function Home() {
  return (
    <main className="grid flex-1 md:grid-cols-[1.1fr_1fr]">
      <section className="order-2 flex flex-col justify-center gap-6 px-6 py-12 sm:px-12 md:order-1 lg:px-20">
        <h1 className="max-w-[10ch] text-5xl leading-[0.98] font-bold tracking-tight text-balance text-primary lg:text-7xl">
          Margaret Care Simulator
        </h1>
        <p className="max-w-[46ch] text-xl leading-relaxed">
          Margaret is 82, her memory is slipping a little, and she would rather
          not shower today. Practise talking with her, then get feedback on
          communication, consent and dignity.
        </p>
        <p className="max-w-[46ch] text-base leading-relaxed text-muted-foreground">
          Voice practice isn&apos;t ready yet. Margaret is fictional, so please
          never use a real resident&apos;s name or details here.
        </p>
      </section>

      <section
        aria-label="Margaret's bathroom"
        className="tiled-wall order-1 flex flex-col items-center justify-between gap-10 overflow-hidden px-6 pt-10 md:order-2 md:pt-16"
      >
        <blockquote className="relative max-w-sm rounded-3xl rounded-bl-none bg-background px-7 py-5 text-2xl leading-snug font-medium text-primary lg:text-3xl">
          “I’ve already had my shower, dear.”
        </blockquote>
        <DryTowel />
      </section>
    </main>
  );
}

/** A neatly folded, bone-dry towel: she hasn't had her shower. */
function DryTowel() {
  return (
    <svg
      viewBox="0 0 400 300"
      aria-hidden="true"
      className="h-52 w-full max-w-md md:h-auto"
    >
      <rect x="20" y="28" width="360" height="12" rx="6" fill="var(--primary)" />
      <circle cx="26" cy="34" r="14" fill="var(--primary)" />
      <circle cx="374" cy="34" r="14" fill="var(--primary)" />
      <path d="M95 24h210v216H95z" fill="var(--towel)" />
      <path d="M95 24h210v14H95z" fill="var(--towel-shade)" />
      <path d="M95 184h210v10H95zM95 202h210v18H95z" fill="var(--primary)" />
      <path
        d="M98 240v14M112 240v14M126 240v14M140 240v14M154 240v14M168 240v14M182 240v14M196 240v14M210 240v14M224 240v14M238 240v14M252 240v14M266 240v14M280 240v14M294 240v14"
        stroke="var(--towel-shade)"
        strokeWidth="4"
      />
    </svg>
  );
}
