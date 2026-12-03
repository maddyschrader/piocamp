import { Card } from "@/components/ui/card";

const stats = [
  { label: "Live camps", value: "—" },
  { label: "Families", value: "—" },
  { label: "Registrations", value: "—" },
  { label: "Fee revenue", value: "—" },
];

export default function AdminHomePage() {
  return (
    <div className="max-w-5xl">
      <h1 className="text-4xl">Admin overview</h1>
      <p className="text-muted mt-2">Platform metrics will fill in as camps and families join.</p>
      <dl className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <dt className="text-muted text-sm font-semibold">{s.label}</dt>
            <dd className="text-navy mt-1 font-serif text-4xl">{s.value}</dd>
          </Card>
        ))}
      </dl>
    </div>
  );
}
