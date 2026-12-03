import type { Metadata } from "next";

export const metadata: Metadata = { title: "Find camps" };

export default function CampsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-4xl">Find camps</h1>
      <p className="text-muted mt-3 max-w-xl">Camp search with filters, map view and compare is coming soon.</p>
    </div>
  );
}
