import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/inventory/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/movements")({
  component: MovementsPage,
});

function MovementsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ product_id: string; type: "in" | "out" | "adjustment"; quantity: number; note: string }>({
    product_id: "", type: "in", quantity: 1, note: "",
  });

  const { data: rows = [] } = useQuery({
    queryKey: ["movements"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stock_movements")
        .select("*, products(name, sku)")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products-min"],
    queryFn: async () => (await supabase.from("products").select("id,name,sku").order("name")).data ?? [],
  });

  const create = useMutation({
    mutationFn: async (payload: any) => {
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("stock_movements").insert({
        ...payload,
        note: payload.note || null,
        user_id: u.user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["movements"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["products-all"] });
      qc.invalidateQueries({ queryKey: ["movements-recent"] });
      toast.success("Movement recorded");
      setOpen(false);
      setForm({ product_id: "", type: "in", quantity: 1, note: "" });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Stock movements"
        description="Every stock-in, stock-out, and adjustment. Auto-updates product quantities."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> Record movement</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Record movement</DialogTitle></DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); if (!form.product_id) return toast.error("Choose a product"); create.mutate({ ...form, quantity: Number(form.quantity) }); }} className="space-y-3">
                <div>
                  <Label>Product</Label>
                  <Select value={form.product_id} onValueChange={(v) => setForm({ ...form, product_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                    <SelectContent>
                      {(products as any[]).map((p) => <SelectItem key={p.id} value={p.id}>{p.name} ({p.sku})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Type</Label>
                    <Select value={form.type} onValueChange={(v: any) => setForm({ ...form, type: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="in">Stock in</SelectItem>
                        <SelectItem value="out">Stock out</SelectItem>
                        <SelectItem value="adjustment">Adjustment (set to)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label>Quantity</Label><Input type="number" min={0} required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} /></div>
                </div>
                <div><Label>Note</Label><Textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
                <DialogFooter><Button type="submit" disabled={create.isPending}>Save</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />
      <div className="p-6">
        <Card style={{ boxShadow: "var(--shadow-card)" }}>
          <Table>
            <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Product</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>Note</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No movements yet.</TableCell></TableRow>}
              {(rows as any[]).map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="text-muted-foreground text-sm">{format(new Date(m.created_at), "MMM d, yyyy HH:mm")}</TableCell>
                  <TableCell className="font-medium">{m.products?.name ?? "—"} <span className="text-xs text-muted-foreground ml-1">{m.products?.sku}</span></TableCell>
                  <TableCell><Badge variant={m.type === "in" ? "default" : m.type === "out" ? "secondary" : "outline"}>{m.type}</Badge></TableCell>
                  <TableCell className="text-right font-mono">{m.quantity}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{m.note ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
}
