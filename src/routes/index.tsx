import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Package, TrendingUp, Boxes, ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/dashboard" });
  },
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/60 backdrop-blur bg-background/70 sticky top-0 z-10">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg grid place-items-center text-primary-foreground"
                 style={{ background: "var(--gradient-hero)" }}>
              <Boxes className="h-4 w-4" />
            </div>
            <span className="font-semibold tracking-tight">Stockpilot</span>
          </div>
          <Link to="/auth">
            <Button variant="ghost" size="sm">Sign in</Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-24">
        <section className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-accent"></span>
            Inventory that keeps up with your shelves
          </div>
          <h1 className="mt-6 text-5xl md:text-6xl font-bold tracking-tight text-foreground">
            Every SKU, every movement, in one calm dashboard.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            Track products, suppliers, and stock changes without spreadsheets. Get low-stock alerts before you run out.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link to="/auth">
              <Button size="lg" className="gap-2">Get started <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </div>
        </section>

        <section className="mt-24 grid gap-6 md:grid-cols-3">
          {[
            { icon: Package, title: "Products & SKUs", desc: "Central catalog with pricing, stock levels, and reorder thresholds." },
            { icon: TrendingUp, title: "Stock movements", desc: "Log stock-in, stock-out, and adjustments with a full audit trail." },
            { icon: ShieldCheck, title: "Suppliers & vendors", desc: "Keep contacts and orders tied to the products they fulfill." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-border bg-card p-6"
                 style={{ boxShadow: "var(--shadow-card)" }}>
              <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary grid place-items-center">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
