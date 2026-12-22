"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { RouteGuard } from "@/components/shared/route-guard";
import { FaqPanel } from "@/features/content/components/faq-panel";
import { PagesPanel } from "@/features/content/components/pages-panel";

const sections = [
  { value: "faq", label: "Questions and answers" },
  { value: "pages", label: "Pages" },
] as const;

export function ContentPage() {
  const [section, setSection] = useState<(typeof sections)[number]["value"]>("faq");

  return (
    <RouteGuard module="content" action="view">
      <PageHeader title="Content" description="What customers read in the app: questions and answers, terms and other pages." />
      <div className="space-y-6 px-4 pb-8 pt-4 sm:px-8">
        <div className="flex flex-wrap gap-2">
          {sections.map((item) => (
            <Button
              key={item.value}
              type="button"
              variant={section === item.value ? "default" : "outline"}
              aria-pressed={section === item.value}
              onClick={() => setSection(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        {section === "faq" ? <FaqPanel /> : <PagesPanel />}
      </div>
    </RouteGuard>
  );
}
