"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useToastStore } from "@/stores/toast-store";

export function CopyButton({
  value,
  label = "Copy",
  ...props
}: { value: string; label?: string } & Omit<ButtonProps, "value" | "onClick" | "children" | "type">) {
  const [copied, setCopied] = useState(false);
  const pushToast = useToastStore((state) => state.pushToast);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast({ tone: "error", title: "Could not copy. Select the text and copy it yourself." });
    }
  };

  return (
    <Button type="button" variant="outline" onClick={() => void copy()} {...props}>
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copied ? "Copied" : label}
    </Button>
  );
}
