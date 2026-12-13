"use client";

import { useState } from "react";
import BannersManager from "./BannersManager";
import SponsorsManager from "./SponsorsManager";

type Tab = "banners" | "sponsors";

const tabs: { value: Tab; label: string }[] = [
  { value: "banners", label: "Banners" },
  { value: "sponsors", label: "Marcas" },
];

export default function BannersTabs() {
  const [activeTab, setActiveTab] = useState<Tab>("banners");

  return (
    <div>
      <div className="mx-auto w-full max-w-5xl px-5 pt-8 lg:px-8">
        <div
          role="tablist"
          aria-label="Contenido de la página de inicio"
          className="inline-flex rounded-full border border-line bg-white p-1"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.value;

            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                id={`banners-tab-${tab.value}`}
                aria-selected={selected}
                aria-controls={`banners-panel-${tab.value}`}
                onClick={() => setActiveTab(tab.value)}
                className={`cursor-pointer rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                  selected
                    ? "bg-brand-blue text-white"
                    : "text-foreground hover:bg-tint"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        id="banners-panel-banners"
        aria-labelledby="banners-tab-banners"
        hidden={activeTab !== "banners"}
      >
        <BannersManager />
      </div>

      <div
        role="tabpanel"
        id="banners-panel-sponsors"
        aria-labelledby="banners-tab-sponsors"
        hidden={activeTab !== "sponsors"}
      >
        <SponsorsManager />
      </div>
    </div>
  );
}
