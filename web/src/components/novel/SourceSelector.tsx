import React from "react";
import { Book } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SourceConfig } from "@/utils/mockData";

interface SourceSelectorProps {
  onSourceChange: (sourceId: string) => void;
  selectedSource: string;
  sources: SourceConfig[];
}

export const SourceSelector: React.FC<SourceSelectorProps> = ({
  onSourceChange,
  selectedSource,
  sources,
}) => {
  const allSources = [
    { id: "all", name: "全部" },
    ...sources,
  ];

  return (
    <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] backdrop-blur-xl">
      {allSources.map((source) => {
        const isActive = selectedSource === source.id;
        return (
          <button
            key={source.id}
            onClick={() => onSourceChange(source.id)}
            className={cn(
              "relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300",
              isActive
                ? "text-white bg-gradient-to-r from-orange-500/15 to-amber-500/15 border border-orange-500/20 shadow-sm shadow-orange-500/5"
                : "text-white/50 hover:text-white/80 hover:bg-white/[0.04]"
            )}
          >
            {source.id !== "all" && <Book className="w-3.5 h-3.5" />}
            <span>{source.name}</span>
          </button>
        );
      })}
    </div>
  );
};

export default SourceSelector;
