"use client";

import { useFormStatus } from "react-dom";
import { runHealthCheckNow } from "@/actions/healthCheck";
import { Button } from "@/components/ui/Button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "בודק את כל העסקים…" : "הרץ בדיקה עכשיו"}
    </Button>
  );
}

export function RunHealthCheckButton() {
  return (
    <form action={runHealthCheckNow}>
      <SubmitButton />
    </form>
  );
}
