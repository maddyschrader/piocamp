import { Card } from "@/components/ui/card";

export function AuthCard({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 md:py-16">
      <Card className="p-6 md:p-8">
        <h1 className="text-3xl md:text-4xl">{title}</h1>
        {intro && <p className="text-muted mt-2">{intro}</p>}
        <div className="mt-6">{children}</div>
      </Card>
    </div>
  );
}
