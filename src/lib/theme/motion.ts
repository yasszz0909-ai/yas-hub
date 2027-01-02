/**
 * Gaya animasi Yas-Hub (preferensi pengguna).
 *
 * Attribut `data-motion` di <html> memilih nilai variabel CSS di
 * `src/styles/motion.css`; komponen cukup memakai kelas `.yh-reveal`,
 * `.yh-hover-lift`, `.yh-press`, `.yh-stagger`.
 *
 * Tidak ada pustaka animasi: semua efek memakai transform/opacity/filter
 * sehingga ringan dan aman untuk prefers-reduced-motion.
 */

export type MotionStyleId =
  | "halus"
  | "cepat"
  | "pegas"
  | "lumer"
  | "meluncur"
  | "zoom"
  | "angkat"
  | "kilau"
  | "tirai"
  | "balik"
  | "bara"
  | "kalem";

export interface MotionStyle {
  id: MotionStyleId;
  label: string;
  description: string;
}

export const MOTION_STYLES: MotionStyle[] = [
  { id: "halus", label: "Halus", description: "Fade lembut sambil naik sedikit (bawaan)." },
  { id: "cepat", label: "Cepat", description: "Ringan dan langsung, tanpa jeda." },
  { id: "pegas", label: "Pegas", description: "Memantul halus saat selesai bergerak." },
  { id: "lumer", label: "Lumer", description: "Buram lalu menajam perlahan." },
  { id: "meluncur", label: "Meluncur", description: "Masuk bergeser dari kiri." },
  { id: "zoom", label: "Zoom", description: "Membesar sedikit dari ukuran kecil." },
  { id: "angkat", label: "Angkat", description: "Kartu terangkat saat disentuh kursor." },
  { id: "kilau", label: "Kilau", description: "Sapuan cahaya tipis di permukaan." },
  { id: "tirai", label: "Tirai", description: "Terbuka dari atas seperti tirai." },
  { id: "balik", label: "Balik", description: "Masuk miring dengan sentuhan 3D." },
  { id: "bara", label: "Bara", description: "Cahaya berdenyut di tepi elemen." },
  { id: "kalem", label: "Kalem", description: "Hanya fade lambat, tanpa gerakan." },
];

export const DEFAULT_MOTION_ID: MotionStyleId = "halus";
export const MOTION_STORAGE_KEY = "yh.motion";
/** Nilai khusus ketika pengguna/sistem meminta gerakan dikurangi. */
export const REDUCED_MOTION_ID = "reduced";

/**
 * Kekuatan gerakan. Gaya (`data-motion`) menentukan *jenis* gerakan;
 * kekuatan mengalikan jarak/skala lewat `--motion-gain` di motion.css.
 * Ini yang membuat pilihan animasi benar-benar terasa di layar.
 */
export type MotionGainId = "ringan" | "sedang" | "kuat";

export interface MotionGain {
  id: MotionGainId;
  label: string;
  description: string;
}

export const MOTION_GAINS: MotionGain[] = [
  { id: "ringan", label: "Ringan", description: "Jarak kecil, gerakan halus." },
  { id: "sedang", label: "Sedang", description: "Seimbang, bawaan Yas-Hub." },
  { id: "kuat", label: "Kuat", description: "Jarak & pantulan besar, paling terasa." },
];

export const DEFAULT_MOTION_GAIN: MotionGainId = "sedang";
export const MOTION_GAIN_STORAGE_KEY = "yh.motion.gain";

export function isMotionGainId(value: unknown): value is MotionGainId {
  return typeof value === "string" && MOTION_GAINS.some((gain) => gain.id === value);
}

export function sanitizeMotionGain(value: unknown): MotionGainId | null {
  return isMotionGainId(value) ? value : null;
}

export function isMotionStyleId(value: unknown): value is MotionStyleId {
  return (
    typeof value === "string" &&
    MOTION_STYLES.some((style) => style.id === value)
  );
}

/** Mengembalikan id yang valid dari nilai tersimpan, atau null bila tak dikenal. */
export function sanitizeMotionId(value: unknown): MotionStyleId | null {
  return isMotionStyleId(value) ? value : null;
}
