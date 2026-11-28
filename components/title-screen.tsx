"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { DEFAULT_AVATAR } from "@/lib/avatar";

const TrainerStage = dynamic(() => import("@/components/trainer-stage").then((mod) => mod.TrainerStage), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-[#ffe7a8]" aria-label="Loading trainer" />,
});

export function TitleScreen() {
  return (
    <main className="min-h-screen bg-[#f6efe4] text-[#3a2a22]">
      <div className="mx-auto grid min-h-screen max-w-5xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(260px,360px)_1fr] lg:gap-14">
        <section className="mx-auto w-full max-w-[340px] rounded-[18px] border-4 border-[#3a2a22] bg-[#fff6e6] p-3 shadow-[8px_8px_0_#e7d4f4]">
          <div className="relative aspect-[3/4] overflow-hidden rounded-[12px] border-[3px] border-[#3a2a22] bg-[#ffeec4]">
            <TrainerStage avatar={DEFAULT_AVATAR} />
          </div>
          <p className="mt-3 text-center font-[family-name:var(--font-display)] text-sm text-[#6b5348]">
            Waiting by the path
          </p>
        </section>

        <section className="max-w-xl">
          <div className="flex items-center gap-4">
            <span className="inline-block h-12 w-16" aria-hidden>
              <span className="pixel-heart" />
            </span>
            <span className="inline-block h-8 w-8" aria-hidden>
              <span className="pixel-star" />
            </span>
          </div>
          <p className="mt-4 font-[family-name:var(--font-display)] text-xs tracking-wide text-[#8a6248] uppercase">
            Pokemon scroll
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-5xl leading-none text-[#3a2a22] sm:text-6xl">
            Ready when you are
          </h1>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-[#6b5348]">
            The map is still being drawn. Dress your trainer, save the look, and they will be waiting for the walk.
          </p>
          <Link
            href="/customize"
            className="game-press mt-8 inline-flex rounded-[12px] bg-[#ffe29a] px-5 py-3 font-[family-name:var(--font-display)] text-lg text-[#3a2a22]"
          >
            Character Customization
          </Link>
        </section>
      </div>
    </main>
  );
}
