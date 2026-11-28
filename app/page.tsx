import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-full bg-[radial-gradient(circle_at_top,#e7f7ff_0%,#d7f3c8_58%,#c6e7b0_100%)] text-[#1d3324]">
      <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-6 py-16">
        <p className="text-xs font-bold tracking-[0.18em] text-[#3d7a49] uppercase">Pokemon scroll</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-5xl leading-none text-[#173221] sm:text-6xl">
          Walk to the scrolls.
        </h1>
        <p className="mt-4 max-w-md text-lg text-[#3d5644]">
          The map is still being built. Your trainer is ready to dress.
        </p>
        <Link
          href="/customize"
          className="mt-8 inline-flex w-fit rounded-full bg-[#245033] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(36,80,51,0.25)] hover:bg-[#1b3c26]"
        >
          Character Customization
        </Link>
      </div>
    </main>
  );
}
