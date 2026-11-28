"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { GroupForm } from "./forms";

/** "Add group" button that opens the form as a card over the page. */
export function AddGroupButton({ variant = "default" }: { variant?: "default" | "outline" }) {
  const [open, setOpen] = useState(false);
  // A fresh form each time it opens.
  const [key, setKey] = useState(0);
  return (
    <>
      <Button
        size="lg"
        variant={variant}
        onClick={() => {
          setKey((k) => k + 1);
          setOpen(true);
        }}
      >
        <Plus /> Add group
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Add a group" description="A pen, house, pond or batch of animals.">
        <div className="pb-5">
          <GroupForm key={key} onSaved={() => setOpen(false)} />
        </div>
      </Dialog>
    </>
  );
}
