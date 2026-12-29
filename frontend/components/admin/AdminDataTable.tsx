import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { cn } from "@/lib/cn";
import { AdminEmptyState } from "./AdminEmptyState";
import type { AdminIconName } from "@/config/admin";

export type AdminColumn<T> = {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
  align?: "left" | "right" | "center";
};

type AdminDataTableProps<T> = {
  columns: AdminColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: AdminIconName;
  emptyAction?: ReactNode;
  className?: string;
};

const alignClass = {
  left: "text-left",
  right: "text-right",
  center: "text-center",
};

export function AdminDataTable<T>({
  columns,
  rows,
  getRowKey,
  emptyTitle = "Nothing here yet",
  emptyDescription,
  emptyIcon,
  emptyAction,
  className,
}: AdminDataTableProps<T>) {
  if (rows.length === 0) {
    return (
      <div
        className={cn(
          "rounded-xs border border-outline-variant/60 bg-surface-lowest",
          className,
        )}
      >
        <AdminEmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      </div>
    );
  }

  return (
    <Table className={className}>
      <TableHead>
        <TableRow className="hover:bg-transparent">
          {columns.map((column) => (
            <TableHeaderCell
              key={column.key}
              className={cn(
                column.align ? alignClass[column.align] : undefined,
                column.headerClassName,
              )}
            >
              {column.header}
            </TableHeaderCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={getRowKey(row)}>
            {columns.map((column) => (
              <TableCell
                key={column.key}
                className={cn(
                  column.align ? alignClass[column.align] : undefined,
                  column.className,
                )}
              >
                {column.render(row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
