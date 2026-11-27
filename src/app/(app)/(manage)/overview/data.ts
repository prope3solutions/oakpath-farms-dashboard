import { bucketLabel, type Period } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";

// Everything on the overview comes from the SQL functions in
// supabase/migrations/*_overview_functions.sql. Only small lists (fields,
// open tasks) are read from tables directly.

export async function loadOverview(farmId: string, period: Period) {
  const supabase = await createClient();
  const p = { p_farm: farmId };

  const [totals, prevTotals, series, products, taskSummary, alerts, lowStock, livestock, fields, openTasks, people, setup] = await Promise.all([
    supabase.rpc("period_totals", { ...p, p_from: period.from, p_to: period.to }),
    supabase.rpc("period_totals", { ...p, p_from: period.prevFrom, p_to: period.prevTo }),
    supabase.rpc("money_series", { ...p, p_from: period.from, p_to: period.to, p_step: period.step }),
    supabase.rpc("revenue_by_product", { ...p, p_from: period.from, p_to: period.to }),
    supabase.rpc("task_summary", p),
    supabase.rpc("overview_alerts", p),
    supabase.rpc("low_stock_alerts", p),
    supabase.rpc("livestock_summary", p),
    supabase.from("fields").select("id, name, crop, area_ha, stage").eq("farm_id", farmId).is("deleted_at", null).order("name"),
    supabase
      .from("tasks")
      .select("id, title, due_at, priority, assigned_to, field:fields(name)")
      .eq("farm_id", farmId)
      .is("deleted_at", null)
      .is("done_at", null)
      .order("due_at", { ascending: true, nullsFirst: false })
      .limit(5),
    supabase
      .from("memberships")
      .select("user_id, person:profiles!memberships_user_id_fkey(full_name, email)")
      .eq("farm_id", farmId)
      .is("deleted_at", null),
    // For the "get started" card on a brand-new farm.
    Promise.all([
      supabase.from("inventory_items").select("id", { count: "exact", head: true }).eq("farm_id", farmId).is("deleted_at", null),
      supabase.from("products").select("id", { count: "exact", head: true }).eq("farm_id", farmId).is("deleted_at", null),
    ]),
  ]);

  const firstError = [totals, prevTotals, series, products, taskSummary, alerts, lowStock, livestock, fields, openTasks, people].find((r) => r.error)?.error;
  if (firstError) throw new Error(`Could not load the overview: ${firstError.message}`);

  const names = new Map((people.data ?? []).map((m) => [m.user_id, m.person?.full_name || m.person?.email || "Staff"]));
  const zero = { revenue_kobo: 0, expenses_kobo: 0, unpaid_kobo: 0, sales_count: 0, expense_count: 0 };
  const rows = series.data ?? [];

  return {
    totals: totals.data?.[0] ?? zero,
    prevTotals: prevTotals.data?.[0] ?? zero,
    chart: {
      labels: rows.map((r) => bucketLabel(period.key, r.bucket_start)),
      revenue: rows.map((r) => r.revenue_kobo),
      expenses: rows.map((r) => r.expenses_kobo),
    },
    products: products.data ?? [],
    tasks: taskSummary.data?.[0] ?? { open_count: 0, due_today: 0, done_today: 0, overdue_count: 0 },
    openTasks: (openTasks.data ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      dueAt: t.due_at,
      priority: t.priority,
      who: t.assigned_to ? (names.get(t.assigned_to) ?? "Staff") : "Anyone",
      field: t.field?.name ?? null,
    })),
    alerts: alerts.data ?? [],
    lowStock: lowStock.data ?? [],
    livestock: livestock.data ?? [],
    fields: fields.data ?? [],
    staffCount: names.size,
    hasItems: (setup[0].count ?? 0) > 0,
    hasProducts: (setup[1].count ?? 0) > 0,
  };
}

export type Overview = Awaited<ReturnType<typeof loadOverview>>;
