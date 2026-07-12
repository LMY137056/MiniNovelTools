import { cn } from "@/lib/utils";

interface BentoGridProps {
  children: React.ReactNode;
  className?: string;
}

export function BentoGrid({ children, className }: BentoGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 md:auto-rows-[18rem] md:grid-cols-3",
        className
      )}
    >
      {children}
    </div>
  );
}

interface BentoGridItemProps {
  title?: string | React.ReactNode;
  description?: string | React.ReactNode;
  className?: string;
  header?: React.ReactNode;
  icon?: React.ReactNode;
}

export function BentoGridItem({
  title,
  description,
  className,
  header,
  icon,
}: BentoGridItemProps) {
  return (
    <div
      className={cn(
        "group/bento row-span-1 flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-white/5 p-4 shadow-input backdrop-blur-xl transition duration-200 hover:shadow-xl hover:bg-white/10",
        className
      )}
    >
      {header && (
        <div className="mb-3 flex flex-1 overflow-hidden rounded-lg">
          {header}
        </div>
      )}
      <div>
        <div className="mb-1 flex items-center gap-2">
          {icon && (
            <div className="flex h-6 w-6 shrink-0 items-center justify-center text-[#0ea5e9]">
              {icon}
            </div>
          )}
          {typeof title === "string" ? (
            <h3 className="font-sans font-bold text-neutral-200">{title}</h3>
          ) : (
            title
          )}
        </div>
        {typeof description === "string" ? (
          <p className="font-sans text-sm font-normal text-neutral-400">
            {description}
          </p>
        ) : (
          description
        )}
      </div>
    </div>
  );
}
