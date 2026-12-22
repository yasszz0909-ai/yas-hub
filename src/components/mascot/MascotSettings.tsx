"use client";

import { useEffect, useState } from "react";

const MODELS = [
  { name: "haru", label: "Haru" },
  { name: "hiyori", label: "Hiyori" },
  { name: "mao", label: "Mao" },
  { name: "natori", label: "Natori" },
  { name: "rice", label: "Rice" },
  { name: "senko", label: "Senko" },
];

export default function MascotSettings() {
  const [selected, setSelected] = useState<string>("haru");
  const [hidden, setHidden] = useState<boolean>(false);

  useEffect(() => {
    try {
      const m = localStorage.getItem("modelName");
      if (m) setSelected(m);
      const h = sessionStorage.getItem("waifuHide");
      setHidden(h === "1");
    } catch {}
  }, []);

  const choose = (name: string) => {
    setSelected(name);
    try {
      localStorage.setItem("modelName", name);
    } catch {}
  };

  const toggleHide = () => {
    const next = !hidden;
    setHidden(next);
    try {
      if (next) sessionStorage.setItem("waifuHide", "1");
      else sessionStorage.removeItem("waifuHide");
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="ui-heading mb-2 text-xl font-semibold">Pilih Karakter</h2>
        <p className="ui-muted mb-4 text-sm">
          Karakter anime perempuan yang dipilih akan dimuat saat halaman dibuka
          ulang.
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {MODELS.map((m) => (
            <button
              key={m.name}
              onClick={() => choose(m.name)}
              className={
                "rounded-xl border px-4 py-3 text-sm font-medium transition " +
                (selected === m.name
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-foreground hover:bg-muted")
              }
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="ui-heading mb-2 text-xl font-semibold">Visibilitas</h2>
        <button
          onClick={toggleHide}
          className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium"
        >
          {hidden ? "Tampilkan maskot" : "Sembunyikan maskot"}
        </button>
      </div>
    </div>
  );
}
