import { useEffect, useState, useMemo } from "react";
import { getAllAuditLogs, getAuditLogsByAction } from "@/services/auditLogApi";

import { DataTableToolbar } from "@/components/DataTableToolbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { ScrollText, ArrowRight } from "lucide-react";

const actionConfig = {
  UPDATE_STATUS: {
    label: "Cập nhật TT",
    className:
      "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/25",
  },
  CANCEL_ORDER: {
    label: "Hủy đơn",
    className: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/25",
  },
  REFUND: {
    label: "Hoàn tiền",
    className:
      "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/25",
  },
  UPDATE_PRICE: {
    label: "Sửa giá",
    className:
      "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/25",
  },
  UPDATE_STOCK: {
    label: "Cập nhật kho",
    className:
      "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/25",
  },
  CREATE: {
    label: "Tạo mới",
    className:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  },
  AUTO_CONFIRM: {
    label: "Tự động XN",
    className:
      "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/25",
  },
};

const actionFilterOptions = [
  { value: "ALL", label: "Tất cả hành động" },
  { value: "UPDATE_STATUS", label: "Cập nhật trạng thái" },
  { value: "CANCEL_ORDER", label: "Hủy đơn" },
  { value: "REFUND", label: "Hoàn tiền" },
  { value: "UPDATE_PRICE", label: "Sửa giá" },
  { value: "UPDATE_STOCK", label: "Cập nhật kho" },
  { value: "CREATE", label: "Tạo mới" },
];

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      let data;
      if (actionFilter !== "ALL") {
        data = await getAuditLogsByAction(actionFilter, page);
      } else {
        data = await getAllAuditLogs(page);
      }
      setLogs(data.content || []);
      setTotalPages(data.totalPages || 0);
    } catch (error) {
      console.error("Failed to fetch logs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter]);

  const filtered = useMemo(() => {
    let list = logs;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (l) =>
          (l.userEmail || "").toLowerCase().includes(q) ||
          (l.entityId || "").toString().toLowerCase().includes(q) ||
          (l.description || "").toLowerCase().includes(q),
      );
    }
    return list;
  }, [logs, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center size-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <ScrollText className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Nhật ký hệ thống
          </h1>
          <p className="text-sm text-muted-foreground">
            Lịch sử thay đổi dữ liệu hệ thống (Audit Log)
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <DataTableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo người dùng, mã entity, mô tả..."
        filterValue={actionFilter}
        onFilterChange={setActionFilter}
        filterOptions={actionFilterOptions}
        filterPlaceholder="Hành động"
      />

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[170px]">Thời gian</TableHead>
                      <TableHead>Người thực hiện</TableHead>
                      <TableHead>Hành động</TableHead>
                      <TableHead className="hidden md:table-cell">
                        Entity
                      </TableHead>
                      <TableHead className="hidden lg:table-cell">
                        Thay đổi
                      </TableHead>
                      <TableHead className="hidden xl:table-cell">
                        Mô tả
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <AnimatePresence>
                      {filtered.map((log, idx) => {
                        const ac = actionConfig[log.action] || {
                          label: log.action,
                          className: "bg-muted text-muted-foreground",
                        };
                        return (
                          <motion.tr
                            key={log.id || `log-${idx}`}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: idx * 0.03 }}
                            className="border-b"
                          >
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {formatDate(log.createdAt)}
                            </TableCell>
                            <TableCell>
                              <span className="text-sm font-medium">
                                {log.userName || log.userEmail}
                              </span>
                            </TableCell>

                            <TableCell>
                              <Badge
                                variant="outline"
                                className={`text-xs font-medium ${ac.className}`}
                              >
                                {ac.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                              <div>
                                <p className="text-xs text-muted-foreground">
                                  {log.entityName}
                                </p>
                                <p className="text-xs font-mono">
                                  {log.entityId}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell className="hidden lg:table-cell">
                              {log.oldValue && log.newValue ? (
                                <div className="flex items-center gap-1.5 text-xs">
                                  <span className="px-1.5 py-0.5 rounded bg-red-500/10 text-red-600 dark:text-red-400 font-mono">
                                    {log.oldValue}
                                  </span>
                                  <ArrowRight className="size-3 text-muted-foreground shrink-0" />
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono">
                                    {log.newValue}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  —
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="hidden xl:table-cell text-sm text-muted-foreground max-w-[200px] truncate">
                              {log.description}
                            </TableCell>
                          </motion.tr>
                        );
                      })}
                    </AnimatePresence>
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between px-6 py-4 border-t">
                <p className="text-sm text-muted-foreground">
                  Trang <span className="font-medium">{page + 1}</span> /
                  {totalPages === 0 ? 1 : totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0 || loading}
                  >
                    Trước
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page >= totalPages - 1 || loading}
                  >
                    Sau
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
