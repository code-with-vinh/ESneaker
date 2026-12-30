import { Search, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ProductFilters({ searchTerm, onSearchChange, onFilterClick }) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Tìm kiếm sản phẩm..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 bg-background"
        />
      </div>
      <Button
        variant="outline"
        className="gap-2 shrink-0"
        onClick={onFilterClick}
      >
        <Filter className="size-4" /> Bộ lọc
      </Button>
    </div>
  );
}
