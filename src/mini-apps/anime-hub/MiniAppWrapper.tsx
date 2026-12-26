"use client";

import dynamic from "next/dynamic";
import MiniAppLoading from "@/mini-apps/shell/MiniAppLoading";

const AnimeHubApp = dynamic(
  () => import("./index").then((mod) => mod.default),
  {
    ssr: false,
    loading: () => <MiniAppLoading />,
  }
);

export default function MiniAppWrapper() {
  return <AnimeHubApp />;
}
