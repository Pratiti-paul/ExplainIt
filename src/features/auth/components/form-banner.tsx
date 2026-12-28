import { AlertCircleIcon, CheckCircleIcon } from "@/components/ui";
import { cn } from "@/lib/cn";

export type FormBannerTone = "error" | "success" | "warning";

const TONE_CLASSES: Record<FormBannerTone, string> = {
  error: "border-error-border bg-error-soft text-error",
  success: "border-success-border bg-success-soft text-success",
  warning: "border-warning-border bg-warning-soft text-warning",
};

export function FormBanner({
  tone,
  message,
  className,
}: {
  tone: FormBannerTone;
  message: string;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-md border px-3.5 py-3 text-body-sm",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {tone === "success" ? (
        <CheckCircleIcon className="mt-0.5 size-4 shrink-0" />
      ) : (
        <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
      )}
      <p className="leading-snug">{message}</p>
    </div>
  );
}
