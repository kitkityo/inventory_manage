import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/inventory/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, AlertTriangle, DollarSign, ArrowLeftRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { data: products } = useQuery({
    queryKey: ["products-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*");
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: movements } = useQuery({
    queryKey: ["movements-recent"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stock_movements")
        .select("*, products(name, sku)")
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data ?? [];
    },
  });

  const totalProducts = products?.length ?? 0;
  const lowStock = products?.filter((p) => p.quantity <= p.reorder_level).length ?? 0;
  const inventoryValue = products?.reduce((s, p) => s + Number(p.cost_price) * p.quantity, 0) ?? 0;
  const movementsCount = movements?.length ?? 0;

  const stats = [
    { label: "Products", value: totalProducts.toString(), icon: Package, tone: "text-primary bg-primary/10" },
    { label: "Low stock", value: lowStock.toString(), icon: AlertTriangle, tone: "text-warning bg-warning/15" },
    { label: "Inventory value", value: `$${inventoryValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: DollarSign, tone: "text-success bg-success/15" },
    { label: "Recent movements", value: movementsCount.toString(), icon: ArrowLeftRight, tone: "text-accent bg-accent/15" },
  ];

  const lowStockItems = products?.filter((p) => p.quantity <= p.reorder_level).slice(0, 6) ?? [];

  return (
    <div>
      <PageHeader title="Dashboard" description="An overview of your inventory health." />
      <div className="p-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, tone }) => (
            <Card key={label} style={{ boxShadow: "var(--shadow-card)" }}>
              <CardContent className="p-5 flex items-center gap-4">
                <div className={`h-11 w-11 rounded-xl grid place-items-center ${tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">{label}</div>
                  <div className="text-2xl font-semibold tracking-tight">{value}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Low stock alerts</CardTitle></CardHeader>
            <CardContent>
              {lowStockItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing below reorder level. Nice.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {lowStockItems.map((p) => (
                    <li key={p.id} className="py-3 flex items-center justify-between">
                      <div>
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground">{p.sku}</div>
                      </div>
                      <Badge variant="destructive">{p.quantity} / {p.reorder_level}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Recent movements</CardTitle></CardHeader>
            <CardContent>
              {(!movements || movements.length === 0) ? (
                <p className="text-sm text-muted-foreground">No stock movements yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {movements.map((m: any) => (
                    <li key={m.id} className="py-3 flex items-center justify-between text-sm">
                      <div>
                        <div className="font-medium">{m.products?.name ?? "—"}</div>
                        <div className="text-xs text-muted-foreground">{format(new Date(m.created_at), "MMM d, HH:mm")}</div>
                      </div>
                      <Badge variant={m.type === "in" ? "default" : m.type === "out" ? "secondary" : "outline"}>
                        {m.type} · {m.quantity}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
