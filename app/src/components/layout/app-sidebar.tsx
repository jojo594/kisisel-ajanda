import { CalendarCheck, CalendarDays, Eye, LayoutDashboard, LogOut, Pencil, Plus, Search, Shield, Tags, User } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { query } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth";
import { ROLE_LABELS, type CollectionSummary } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { MobileNav } from "./mobile-nav";
import { NavLink } from "./nav-link";

export async function AppSidebar({ user }: { user: CurrentUser }) {
  // Kullanıcının koleksiyonları + kendisiyle paylaşılanlar (03_functions.sql)
  const collections = await query<CollectionSummary>("SELECT * FROM fn_collection_summary($1)", [user.user_id]);
  const own = collections.filter((c) => c.my_permission === "owner");
  const shared = collections.filter((c) => c.my_permission !== "owner");

  const content = (
    <>
      <div className="flex items-center gap-2 px-4 py-4 font-semibold">
        <CalendarCheck className="size-5 text-primary" />
        Kişisel Ajanda
      </div>

      <nav className="flex flex-col gap-0.5 px-2">
        <NavLink href="/" exact>
          <LayoutDashboard className="size-4" /> Pano
        </NavLink>
        <NavLink href="/ara">
          <Search className="size-4" /> Ara
        </NavLink>
        <NavLink href="/takvim">
          <CalendarDays className="size-4" /> Takvim
        </NavLink>
        <NavLink href="/etiketler">
          <Tags className="size-4" /> Etiketler
        </NavLink>
        {user.role_name === "admin" && (
          <NavLink href="/admin">
            <Shield className="size-4" /> Yönetim
          </NavLink>
        )}
      </nav>

      <Separator className="my-3" />

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-2">
        <div>
          <div className="mb-1 flex items-center justify-between px-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Koleksiyonlarım</span>
            {user.role_name !== "viewer" && (
              <NavLink href="/koleksiyon/yeni" className="p-1" exact>
                <Plus className="size-4" />
                <span className="sr-only">Yeni koleksiyon</span>
              </NavLink>
            )}
          </div>
          {own.length === 0 && <p className="px-2 text-sm text-muted-foreground">Henüz koleksiyon yok.</p>}
          {own.map((c) => (
            <NavLink key={c.collection_id} href={`/koleksiyon/${c.collection_id}`}>
              <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
              <span className="flex-1 truncate">{c.name}</span>
              <span className="text-xs tabular-nums">{c.open_count}</span>
            </NavLink>
          ))}
        </div>

        {shared.length > 0 && (
          <div>
            <div className="mb-1 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Benimle paylaşılanlar
            </div>
            {shared.map((c) => (
              <NavLink key={c.collection_id} href={`/koleksiyon/${c.collection_id}`}>
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                <span className="flex-1 truncate">{c.name}</span>
                {c.my_permission === "write" ? (
                  <Pencil className="size-3.5" aria-label="Düzenleyebilirsin" />
                ) : (
                  <Eye className="size-3.5" aria-label="Sadece okuma" />
                )}
              </NavLink>
            ))}
          </div>
        )}
      </div>

      <Separator />
      <div className="flex items-center gap-2 p-3">
        <NavLink href="/profil" className="min-w-0 flex-1">
          <User className="size-4 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-foreground">{user.full_name}</span>
            <Badge variant="secondary" className="mt-0.5">
              {ROLE_LABELS[user.role_name]}
            </Badge>
          </span>
        </NavLink>
        <form action={logoutAction}>
          <Button type="submit" variant="ghost" size="icon" title="Çıkış yap" aria-label="Çıkış yap">
            <LogOut className="size-4" />
          </Button>
        </form>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar backdrop-blur-xl md:flex">{content}</aside>
      <MobileNav>{content}</MobileNav>
    </>
  );
}
