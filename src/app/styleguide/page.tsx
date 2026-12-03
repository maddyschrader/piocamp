import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Heart } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { accentPalette, brand, campTypeColor, campTypes, contrastRatio } from "@/lib/theme";

export const metadata: Metadata = { title: "Style guide", robots: { index: false, follow: false } };

const swatches: Array<{ name: string; hex: string; textOn: string; use: string }> = [
  { name: "Navy", hex: brand.navy, textOn: brand.white, use: "Primary: headers, nav, hero, body text" },
  { name: "Teal", hex: brand.teal, textOn: brand.navy, use: "Accents and links on navy" },
  { name: "Teal (text)", hex: brand.tealText, textOn: brand.white, use: "Links, focus rings on light" },
  { name: "Amber", hex: brand.amber, textOn: brand.navy, use: "Primary CTA (navy text only)" },
  { name: "Cream", hex: brand.cream, textOn: brand.navy, use: "Page background" },
  { name: "White", hex: brand.white, textOn: brand.navy, use: "Cards" },
  { name: "Muted", hex: brand.muted, textOn: brand.white, use: "Secondary text" },
  { name: "Border", hex: brand.border, textOn: brand.navy, use: "Dividers, card borders" },
  { name: "Success", hex: brand.successText, textOn: brand.white, use: "Success text and badges" },
  { name: "Danger", hex: brand.dangerText, textOn: brand.white, use: "Errors, allergy flags" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-14" aria-labelledby={title.replace(/\W+/g, "-")}>
      <h2 id={title.replace(/\W+/g, "-")} className="text-3xl">
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-12">
      <Logo />
      <h1 className="mt-6 text-5xl">Style guide</h1>
      <p className="text-muted mt-2">PioCamp design tokens and components. Dev only — hidden in production.</p>

      <Section title="Colors">
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {swatches.map((s) => (
            <li key={s.name} className="border-border shadow-soft overflow-hidden rounded-2xl border bg-white">
              <div className="flex h-20 items-end p-3 font-semibold" style={{ background: s.hex, color: s.textOn }}>
                Aa {contrastRatio(s.textOn, s.hex).toFixed(1)}:1
              </div>
              <div className="p-3 text-sm">
                <p className="text-navy font-semibold">{s.name}</p>
                <p className="text-muted font-mono">{s.hex}</p>
                <p className="text-muted mt-1">{s.use}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Accent palette (camp types and kids on the calendar)">
        <ul className="flex flex-wrap gap-3">
          {accentPalette.map((c) => (
            <li key={c.name} className="rounded-xl px-4 py-3 font-semibold" style={{ background: c.bg, color: c.text }}>
              {c.name} · {contrastRatio(c.text, c.bg).toFixed(1)}:1
            </li>
          ))}
        </ul>
        <ul className="mt-6 flex flex-wrap gap-2" aria-label="Camp type tags">
          {campTypes.map((t) => {
            const c = campTypeColor(t);
            return (
              <li
                key={t}
                className="rounded-full px-3 py-1 text-sm font-semibold"
                style={{ background: c.bg, color: c.text }}
              >
                {t}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title="Type">
        <div className="space-y-3">
          <p className="text-navy font-serif text-6xl">Display 6xl — DM Serif Display</p>
          <p className="text-navy font-serif text-4xl">Heading 4xl — Every camp. One application.</p>
          <p className="text-navy font-serif text-2xl">Heading 2xl — Summer calendar</p>
          <p className="text-lg">Body large — DM Sans. Parents are busy, so we keep it short and warm.</p>
          <p>Body — DM Sans 16px. Fill out your child&apos;s info once and reuse it for every camp.</p>
          <p className="text-muted text-sm">Small muted — Last checked Dec 3, 2026</p>
          <p>
            <a href="#">Inline link</a> in body text.
          </p>
          <p className="text-navy font-serif text-6xl">
            48<span className="text-amber">+</span>{" "}
            <span className="text-muted font-sans text-base">big stat callout</span>
          </p>
          <ul className="space-y-1">
            {["Vetted camps", "One checkout", "Free for families"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check aria-hidden="true" className="text-success-text size-5" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Add Ava to cart</Button>
          <Button variant="secondary">Save search</Button>
          <Button variant="outline">Compare</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="link">Report incorrect info</Button>
          <Button variant="destructive">Cancel registration</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button size="icon" variant="outline" aria-label="Save camp">
            <Heart aria-hidden="true" />
          </Button>
        </div>
        <div className="on-dark bg-navy mt-6 flex flex-wrap gap-3 rounded-2xl p-6">
          <Button>Find camps</Button>
          <Button variant="outline">On navy</Button>
        </div>
      </Section>

      <Section title="Cards and badges">
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <div className="flex flex-wrap gap-2">
              <Badge variant="amber">Partner</Badge>
              <Badge variant="teal">STEM</Badge>
              <Badge variant="success">3 spots left</Badge>
              <Badge variant="danger">Nut allergy</Badge>
              <Badge variant="outline">Listing</Badge>
              <Badge>Waitlist</Badge>
            </div>
            <CardTitle className="mt-4">DEMO – Sunny Peaks Day Camp</CardTitle>
            <CardDescription>Ages 6–11 · June 8–12 · 9am–3pm · 2.4 mi</CardDescription>
            <p className="text-navy mt-4 font-serif text-3xl">
              $375 <span className="text-muted font-sans text-base">/ week</span>
            </p>
            <Button className="mt-4 w-full">Add Ava to cart</Button>
          </Card>
          <Card>
            <Badge variant="outline">Listing — info from the camp&apos;s public website</Badge>
            <CardTitle className="mt-4">An unclaimed listing</CardTitle>
            <CardDescription>Last checked Dec 3, 2026</CardDescription>
            <Button variant="secondary" className="mt-4 w-full">
              Visit camp website
            </Button>
          </Card>
        </div>
      </Section>

      <Section title="Alerts">
        <div className="space-y-3">
          <Alert variant="info">Some camps don&apos;t show dates yet.</Alert>
          <Alert variant="success">Ava is registered for Sunny Peaks, week of June 8.</Alert>
          <Alert variant="warning">Week of June 22: Ava has no camp.</Alert>
          <Alert variant="error">Leo is already booked that week at another camp.</Alert>
        </div>
      </Section>

      <Section title="Form states">
        <Card className="grid max-w-2xl gap-5">
          <FormField id="sg-default" label="Child's first name">
            {(a) => <Input {...a} placeholder="e.g. Ava" />}
          </FormField>
          <FormField id="sg-hint" label="ZIP code" hint="We use this to show camps near you.">
            {(a) => <Input {...a} inputMode="numeric" defaultValue="80205" />}
          </FormField>
          <FormField id="sg-error" label="Email" error="Enter a valid email address.">
            {(a) => <Input {...a} type="email" defaultValue="not-an-email" />}
          </FormField>
          <FormField id="sg-disabled" label="Camp (locked)">
            {(a) => <Input {...a} disabled defaultValue="DEMO – Sunny Peaks Day Camp" />}
          </FormField>
          <FormField id="sg-textarea" label="Allergies" hint="List foods, medicines or insects.">
            {(a) => <Textarea {...a} />}
          </FormField>
          <div className="flex items-center gap-3">
            <Checkbox id="sg-check" defaultChecked />
            <label htmlFor="sg-check">Before-care available</label>
          </div>
          <div className="flex items-center gap-3">
            <Checkbox id="sg-check-disabled" disabled />
            <label htmlFor="sg-check-disabled" className="text-muted">
              Disabled checkbox
            </label>
          </div>
          <p className="text-muted text-sm">Tab through these fields to see the focus ring.</p>
        </Card>
      </Section>
    </main>
  );
}
