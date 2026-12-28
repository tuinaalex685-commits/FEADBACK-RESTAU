import { cn } from "./cn";
import { IconCoche, IconHorsLigne } from "./icons";

/** Message court qui confirme une action. Annoncé poliment aux lecteurs d'écran. */
export function Toast({
  message,
  detail,
  ton = "succes",
  className,
}: {
  message: string;
  detail?: string;
  ton?: "succes" | "horsligne";
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex w-full max-w-sm animate-toast items-start gap-3 rounded-(--radius-tuile) bg-encre p-4 text-papier shadow-(--shadow-flottant)",
        className,
      )}
    >
      <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", ton === "succes" ? "bg-mangue text-encre" : "bg-papier/15")}>
        {ton === "succes" ? <IconCoche size={16} strokeWidth={2.4} /> : <IconHorsLigne size={16} />}
      </span>
      <div>
        <p className="font-semibold">{message}</p>
        {detail ? <p className="mt-0.5 text-sm text-papier/75">{detail}</p> : null}
      </div>
    </div>
  );
}
