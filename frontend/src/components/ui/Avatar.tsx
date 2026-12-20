import { cn } from "@/lib/utils";
import { initials } from "@/lib/utils";

interface AvatarProps {
  name: string;
  color: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  xs: "h-5 w-5 text-[9px]",
  sm: "h-7 w-7 text-[10px]",
  md: "h-9 w-9 text-xs",
  lg: "h-12 w-12 text-sm",
};

export function Avatar({ name, color, size = "sm", className }: AvatarProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none",
        sizes[size],
        className,
      )}
      style={{ backgroundColor: `${color}2e`, color, boxShadow: `inset 0 0 0 1px ${color}66` }}
      title={name}
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({
  members,
  max = 4,
}: {
  members: { name: string; avatarColor: string }[];
  max?: number;
}) {
  const shown = members.slice(0, max);
  const rest = members.length - shown.length;
  return (
    <div className="flex -space-x-1.5">
      {shown.map((m, i) => (
        <Avatar key={i} name={m.name} color={m.avatarColor} size="xs" className="ring-2 ring-midnight" />
      ))}
      {rest > 0 && (
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[9px] font-semibold text-slate-600 ring-2 ring-midnight">
          +{rest}
        </span>
      )}
    </div>
  );
}
