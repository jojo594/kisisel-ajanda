import type { RoleName } from "@/lib/types";

/** Uygulama rollerinin açıklaması (procedure'lardaki kontrollerle aynı) */
export const ROLE_DESCRIPTIONS: Record<RoleName, { summary: string; can: string[]; cannot: string[] }> = {
  admin: {
    summary: "Sistemi yönetir: kullanıcıları ve rollerini görür, rol değiştirir, hesap siler, aktivite günlüğünü inceler.",
    can: [
      "Editörün yapabildiği her şey",
      "Kullanıcı listesini ve kullanım sayılarını görme (fn_admin_user_list)",
      "Rol değiştirme (sp_set_user_role) ve kullanıcı silme (sp_delete_user)",
      "Aktivite günlüğünü okuma",
    ],
    cannot: ["Kendi rolünü değiştirme / kendini silme", "Başkalarının ajandasını okuma (gizlilik)"],
  },
  editor: {
    summary: "Standart kullanıcı: kendi koleksiyonlarını, alanlarını, kayıtlarını ve etiketlerini yönetir, paylaşabilir.",
    can: [
      "Koleksiyon oluşturma, düzenleme, silme",
      "Özel alan tanımlama ve kayıt ekleme",
      "Koleksiyonu başkalarıyla paylaşma (okuma / yazma)",
      "'Yazma' izniyle paylaşılan koleksiyonlara kayıt ekleme",
    ],
    cannot: ["Yönetim paneline erişme", "Paylaşılmamış koleksiyonları görme"],
  },
  viewer: {
    summary: "Salt okunur kullanıcı: sadece kendisiyle paylaşılan koleksiyonları görüntüler.",
    can: ["Kendisiyle paylaşılan koleksiyonları ve kayıtları görüntüleme", "Profilini ve şifresini yönetme"],
    cannot: [
      "Koleksiyon oluşturma, düzenleme, silme, paylaşma — sahibi olsa bile (fn_assert_not_viewer)",
      "Hiçbir koleksiyona yazma — 'yazma' izni verilse bile (fn_can_write)",
    ],
  },
};
