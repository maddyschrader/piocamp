import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const steps = [
  { title: "Find", body: "Search every camp by week, hours, distance, age and accessibility." },
  { title: "Add to cart", body: "Pick camps for each of your kids, across as many camps as you like." },
  { title: "Apply once", body: "Your family profile fills in every application. One checkout." },
];

const trust = ["Vetted camps", "Free for families", "From PioCare, caring for Denver families since 2015"];

export default function HomePage() {
  return (
    <>
      <section className="on-dark bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
          <p className="text-amber font-semibold tracking-wide uppercase">Summer 2027 · Denver &amp; the Front Range</p>
          <h1 className="mt-3 max-w-2xl text-4xl text-white md:text-6xl">Every camp. One application.</h1>
          <p className="mt-4 max-w-xl text-lg text-white/90">
            Find camps that fit your weeks, your hours and your kids. Fill out your family&apos;s info once and sign up
            for all of them in one checkout.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/camps">Find camps</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/signup">Create a free family account</Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="how" className="mx-auto max-w-6xl px-4 py-16">
        <h2 id="how" className="text-3xl md:text-4xl">
          How it works
        </h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="border-border shadow-soft rounded-2xl border bg-white p-6">
              <span
                className="bg-amber text-navy inline-flex size-10 items-center justify-center rounded-full font-bold"
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <h3 className="mt-4 text-2xl">{s.title}</h3>
              <p className="text-muted mt-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Why families trust PioCamp" className="bg-amber">
        <ul className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 md:flex-row md:justify-center md:gap-10">
          {trust.map((t) => (
            <li key={t} className="text-navy flex items-center gap-2 font-semibold">
              <Check aria-hidden="true" className="size-5" /> {t}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
