import { requireUser } from "@/lib/auth";

// Pano — Ajan B dolduracak (fn_dashboard_stats, yaklaşan işler, hatırlatıcılar)
export default async function DashboardPage() {
  const user = await requireUser();
  return <h1 className="text-2xl font-semibold">Merhaba, {user.full_name}</h1>;
}
