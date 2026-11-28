import Link from "next/link";

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_15%_10%,#fff7fb_0%,#ffd0e8_42%,#ff9ec8_100%)] text-[#6a2450]">
      <div className="pointer-events-none absolute top-16 left-8 text-5xl text-[#ff7eaf]/70" aria-hidden>
        ♥
      </div>
      <div className="pointer-events-none absolute right-10 bottom-20 text-4xl text-[#fff3b0]" aria-hidden>
        ★
      </div>
      <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-6 py-16">
        <p className="text-xs font-extrabold tracking-[0.22em] text-[#e24b88] uppercase">Pokemon scroll</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-5xl leading-none text-[#7a2454] sm:text-6xl">
          Dress your trainer
        </h1>
        <p className="mt-4 max-w-md text-lg text-[#8a3d66]">
          The map is still on the way. Spin a look, save it, and they will be ready to walk.
        </p>
        <Link
          href="/customize"
          className="mt-8 inline-flex w-fit rounded-full bg-[#ff5fa2] px-6 py-3 text-base font-extrabold text-white shadow-[0_8px_0_#e23b84] hover:translate-y-0.5 hover:shadow-[0_6px_0_#e23b84]"
        >
          Character Customization
        </Link>
      </div>
    </main>
  );
}
