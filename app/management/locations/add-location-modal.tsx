"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createLocationAction, type LocationFormState } from "@/app/actions/management-locations";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: LocationFormState = {};

export function AddLocationModal({ businessId }: { businessId: string }) {
  const router = useRouter();
  const [state, formAction] = useActionState(createLocationAction, initialState);
  const [open, setOpen] = useState(false);

  const timezoneOptions = useMemo(
    () => [
      "America/New_York",
      "America/Chicago",
      "America/Denver",
      "America/Los_Angeles",
      "America/Phoenix",
      "America/Toronto",
      "Europe/London",
    ],
    []
  );

  useEffect(() => {
    if (!state.success) return;
    const form = document.getElementById("add-location-form") as HTMLFormElement | null;
    form?.reset();
    setTimeout(() => setOpen(false), 0);
    router.refresh();
  }, [router, state.success]);

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        Add location
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add a location</DialogTitle>
            <DialogDescription>Add basic details now. Configure hours and bays next.</DialogDescription>
          </DialogHeader>

          <form id="add-location-form" action={formAction} className="space-y-4">
          <input type="hidden" name="businessId" value={businessId} />

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="name">Location name</Label>
              <Input
                id="name"
                name="name"
                required
                placeholder="Main Street"
                autoFocus
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="timezone">Timezone</Label>
              <Input
                id="timezone"
                name="timezone"
                required
                list="tz-list"
                placeholder="America/New_York"
                defaultValue={timezoneOptions[0]}
              />
              <datalist id="tz-list">
                {timezoneOptions.map((tz) => (
                  <option key={tz} value={tz} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="address">Address (optional)</Label>
            <Input
              id="address"
              name="address"
              placeholder="123 Main St, City, ST"
            />
          </div>

          {state.error ? <p className="text-sm text-[var(--tf-error)]">{state.error}</p> : null}
          {state.success ? <p className="text-sm text-[var(--tf-success)]">{state.success}</p> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create location</Button>
          </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
