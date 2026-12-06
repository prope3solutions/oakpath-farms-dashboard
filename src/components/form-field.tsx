import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

/** Label + input + error message, sized for phones. */
export function FormField({
  id,
  label,
  error,
  hint,
  type,
  ...input
}: React.ComponentProps<typeof Input> & { id: string; label: string; error?: string; hint?: string }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </Label>
      {type === "date" ? (
        // Dates use the app's own calendar, not the browser's.
        <DatePicker id={id} invalid={Boolean(error)} aria-describedby={describedBy} {...input} />
      ) : (
        <Input id={id} type={type} aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...input} />
      )}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-bad">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** A form-level error (e.g. wrong password). */
export function FormError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg bg-bad-bg px-3 py-2.5 text-sm font-medium text-bad">
      {children}
    </p>
  );
}

/** The app's own drop-down (see ui/select), with a label and error line. */
export function SelectField({
  id,
  label,
  error,
  options,
  placeholder,
  ...select
}: React.ComponentProps<"select"> & { id: string; label: string; error?: string; options: { value: string; label: string }[]; placeholder?: string }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </Label>
      <Select id={id} options={options} placeholder={placeholder} invalid={Boolean(error)} {...select} />
      {error ? <p className="text-sm font-medium text-bad">{error}</p> : null}
    </div>
  );
}

export function TextAreaField({ id, label, error, ...area }: React.ComponentProps<"textarea"> & { id: string; label: string; error?: string }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </Label>
      <textarea
        id={id}
        rows={2}
        aria-invalid={error ? true : undefined}
        className="min-h-20 w-full rounded-lg border border-input bg-white px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        {...area}
      />
      {error ? <p className="text-sm font-medium text-bad">{error}</p> : null}
    </div>
  );
}

/** Success line under a form. */
export function FormOk({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="status" className="rounded-lg bg-good-bg px-3 py-2.5 text-sm font-medium text-good">
      {children}
    </p>
  );
}
