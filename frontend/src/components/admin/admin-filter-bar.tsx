import type { ReactNode } from "react";
import { RefreshCw, Search } from "lucide-react";
import { TactileButton } from "@/components/ui/tactile-button";
import { TactileInput } from "@/components/ui/tactile-input";
import { useLanguage } from "@/lib/i18n/language-context";

interface AdminFilterBarProps {
  search: {
    label: string;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
  };
  loading: boolean;
  onRefresh: () => void;
  refreshLabel?: string;
  children: ReactNode;
}

export function AdminFilterBar({ search, loading, onRefresh, refreshLabel, children }: AdminFilterBarProps) {
  const { bilingual } = useLanguage();
  const label = refreshLabel ?? bilingual("Tải lại", "Refresh");

  return (
    <div
      role="group"
      aria-label={bilingual("Tìm kiếm và bộ lọc", "Search and filters")}
      className="grid grid-cols-2 items-end gap-2.5 rounded-xl border border-amber-200/80 bg-white p-3 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none"
    >
      <div className="col-span-2 flex min-w-0 items-end gap-2">
        <div className="relative min-w-0 flex-1">
          <TactileInput
            inputSize="compact"
            label={search.label}
            placeholder={search.placeholder}
            value={search.value}
            onChange={(event) => search.onChange(event.target.value)}
            className="pr-9"
          />
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 right-3 size-4 text-slate-500 md:pointer-fine:bottom-2.5"
          />
        </div>
        <TactileButton
          type="button"
          variant="secondary"
          size="icon"
          onClick={onRefresh}
          title={label}
          aria-label={label}
          aria-busy={loading}
        >
          <RefreshCw aria-hidden="true" className={loading ? "size-4 animate-spin" : "size-4"} />
        </TactileButton>
      </div>

      {children}
    </div>
  );
}
