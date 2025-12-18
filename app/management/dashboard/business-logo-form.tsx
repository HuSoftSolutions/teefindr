"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { uploadBusinessLogoAction, type BusinessLogoState } from "@/app/actions/management-business";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: BusinessLogoState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving..." : "Save branding"}
    </Button>
  );
}

export function BusinessLogoForm({
  businessId,
  logoUrl,
  logoBg,
}: {
  businessId: string;
  logoUrl: string | null;
  logoBg: "LIGHT" | "DARK";
}) {
  const [state, formAction] = useActionState(uploadBusinessLogoAction, initialState);
  const [preview, setPreview] = useState<string | null>(logoUrl);
  const [bg, setBg] = useState<"LIGHT" | "DARK">(logoBg);
  const previewBgClass = bg === "DARK" ? "bg-neutral-900" : "bg-white";

  useEffect(() => {
    setPreview(logoUrl);
  }, [logoUrl]);

  useEffect(() => {
    setBg(logoBg);
  }, [logoBg]);

  return (
    <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Branding</h2>
          <p className="text-sm text-muted-foreground">Upload a logo to use in the sidebar and across the app.</p>
        </div>
        <div className="flex items-center gap-3">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Business logo"
              className={["h-12 w-12 rounded-md border border-border object-contain", previewBgClass].join(" ")}
            />
          ) : (
            <div
              className={[
                "flex h-12 w-12 items-center justify-center rounded-md border border-border text-xs text-muted-foreground",
                previewBgClass,
              ].join(" ")}
            >
              Logo
            </div>
          )}
        </div>
      </div>

      <form
        action={formAction}
        className="mt-4 space-y-3"
        onChange={(e) => {
          const input = (e.target as HTMLInputElement) || null;
          if (!input || input.type !== "file") return;
          const file = input.files?.[0];
          if (!file) return;
          const url = URL.createObjectURL(file);
          setPreview(url);
        }}
      >
        <input type="hidden" name="businessId" value={businessId} />
        <input type="hidden" name="logoBg" value={bg} />

        <div className="space-y-1">
          <Label>Logo background</Label>
          <div className="inline-flex rounded-md border border-border bg-background p-1">
            <Button
              type="button"
              size="sm"
              variant={bg === "LIGHT" ? "secondary" : "ghost"}
              onClick={() => setBg("LIGHT")}
            >
              Light
            </Button>
            <Button
              type="button"
              size="sm"
              variant={bg === "DARK" ? "secondary" : "ghost"}
              onClick={() => setBg("DARK")}
            >
              Dark
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Sets the background behind transparent logos.</p>
        </div>

        <div className="space-y-1">
          <Label htmlFor="logo">Logo file</Label>
          <Input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" />
          <p className="text-xs text-muted-foreground">Optional. PNG, JPG, or WebP. Max 2MB.</p>
        </div>

        {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
        {state.success ? <p className="text-sm text-foreground">{state.success}</p> : null}
        <SubmitButton />
      </form>
    </section>
  );
}
