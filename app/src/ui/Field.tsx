import { useId, type ComponentProps } from "react";
import { cn } from "./cn";
import { IconAlerte } from "./icons";

type ChampCommun = {
  label: string;
  aide?: string;
  erreur?: string;
};

const champ =
  "w-full rounded-(--radius-tuile) border-[1.5px] bg-papier px-4 text-encre placeholder:text-taupe " +
  "transition-[border-color,box-shadow] duration-150 outline-none " +
  "focus:border-encre focus:shadow-[0_0_0_4px_var(--color-mangue-pale)]";

function Entete({ id, label, aide, erreur }: ChampCommun & { id: string }) {
  return (
    <>
      <label htmlFor={id} className="block text-[0.95rem] font-semibold">
        {label}
      </label>
      {aide ? (
        <p id={`${id}-aide`} className="mt-1 text-sm text-taupe">
          {aide}
        </p>
      ) : null}
      {erreur ? (
        <p id={`${id}-erreur`} className="mt-1 flex items-center gap-1.5 text-sm font-medium text-bissap">
          <IconAlerte size={16} />
          {erreur}
        </p>
      ) : null}
    </>
  );
}

function decrit(id: string, aide?: string, erreur?: string) {
  return [aide && `${id}-aide`, erreur && `${id}-erreur`].filter(Boolean).join(" ") || undefined;
}

export function Champ({ label, aide, erreur, className, id: idFourni, ...rest }: ChampCommun & ComponentProps<"input">) {
  const auto = useId();
  const id = idFourni ?? auto;
  return (
    <div className={className}>
      <Entete id={id} label={label} aide={aide} erreur={erreur} />
      <input
        id={id}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={decrit(id, aide, erreur)}
        className={cn(champ, "mt-2 h-12", erreur ? "border-bissap" : "border-taupe")}
        {...rest}
      />
    </div>
  );
}

export function ZoneTexte({ label, aide, erreur, className, id: idFourni, ...rest }: ChampCommun & ComponentProps<"textarea">) {
  const auto = useId();
  const id = idFourni ?? auto;
  return (
    <div className={className}>
      <Entete id={id} label={label} aide={aide} erreur={erreur} />
      <textarea
        id={id}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={decrit(id, aide, erreur)}
        className={cn(champ, "mt-2 min-h-28 resize-y py-3 leading-relaxed", erreur ? "border-bissap" : "border-taupe")}
        {...rest}
      />
    </div>
  );
}
