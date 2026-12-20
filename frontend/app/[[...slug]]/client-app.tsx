"use client";

import dynamic from "next/dynamic";

const SpaRoot = dynamic(() => import("@/SpaRoot"), { ssr: false });

export default function ClientApp() {
  return <SpaRoot />;
}
