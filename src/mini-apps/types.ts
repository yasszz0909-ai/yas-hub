export type MiniAppStatus = "implemented" | "planned" | "coming-soon";

export interface MiniApp {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  status: MiniAppStatus;
  route: string;
  entryPoint: string;
  /**
   * Reservasi untuk pembatasan akses per MiniApp di masa depan.
   * Saat ini tidak digunakan; semua MiniApp berlaku untuk umum (tidak mengubah perilaku autentikasi).
   * Diatur ke `true` hanya jika MiniApp memerlukan login sebelum dapat dibuka.
   */
  authRequired?: boolean;
}
