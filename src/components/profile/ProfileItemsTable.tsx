import {
  useId,
  useMemo,
  useState,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  Check,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  createColumnHelper,
  tableFeatures,
  useTable,
  type RowData,
} from "@tanstack/react-table";
import { createPortal } from "react-dom";
import { Button } from "../ui/Button";
import { TableActionButton } from "../ui/TableActionButton";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  tableActionsClassName,
} from "../ui/tableStyles";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

const profileTableFeatures = tableFeatures({});

export type ProfileTableColumn<T> = {
  id: string;
  header: string;
  render: (item: T) => ReactNode;
};

type ProfileItemsTableProps<T extends RowData> = {
  columns: ProfileTableColumn<T>[];
  data: T[];
  disabled?: boolean;
  emptyMessage: string;
  canDelete?: (item: T) => boolean;
  canEdit?: (item: T) => boolean;
  getRowId?: (item: T, index: number) => string;
  onDelete?: (item: T) => void;
  onEdit?: (item: T) => void;
  onSelect?: (item: T) => void;
  selectedRowId?: string;
  /** بدون ستون عملیات؛ انتخاب با کلیک روی سطر */
  rowSelection?: boolean;
};

function defaultRowId<T>(_item: T, index: number) {
  return String(index);
}

const maxCellCharacters = 36;

function TruncatedCell({ value }: { value: string }) {
  const tooltipId = useId();
  const [tooltip, setTooltip] = useState<{
    left: number;
    top: number;
    maxHeight: number;
    maxWidth: number;
  } | null>(null);

  const showTooltip = (
    event: MouseEvent<HTMLDivElement> | FocusEvent<HTMLDivElement>,
  ) => {
    if (Array.from(value).length <= maxCellCharacters) {
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const maxWidth = Math.min(320, window.innerWidth - 16);
    const maxHeight = Math.min(240, window.innerHeight - 16);
    setTooltip({
      left: Math.max(8, Math.min(bounds.left, window.innerWidth - maxWidth - 8)),
      top:
        bounds.bottom + 8 + maxHeight <= window.innerHeight
          ? bounds.bottom + 8
        : Math.max(8, bounds.top - 8 - maxHeight),
      maxHeight,
      maxWidth,
    });
  };

  const characters = Array.from(value);
  const isTruncated = characters.length > maxCellCharacters;
  const displayedValue = isTruncated
    ? `${characters.slice(0, maxCellCharacters - 1).join("")}…`
    : value;

  return (
    <div
      className="relative max-w-56"
      tabIndex={isTruncated ? 0 : undefined}
      onMouseEnter={showTooltip}
      onMouseLeave={() => setTooltip(null)}
      onFocus={showTooltip}
      onBlur={() => setTooltip(null)}
      aria-describedby={tooltip ? tooltipId : undefined}
    >
      <span
        className={
          isTruncated
            ? "block truncate"
            : "block whitespace-normal break-words"
        }
      >
        {displayedValue}
      </span>
      {tooltip &&
        createPortal(
          <div
            id={tooltipId}
            role="tooltip"
            dir="rtl"
            className="pointer-events-none fixed z-[100] max-h-60 max-w-80 overflow-y-auto whitespace-normal break-words rounded-lg bg-text-primary px-3 py-2 text-xs leading-5 text-background shadow-lg"
            style={{
              left: tooltip.left,
              top: tooltip.top,
              maxHeight: tooltip.maxHeight,
              maxWidth: tooltip.maxWidth,
            }}
          >
            {value}
          </div>,
          document.body,
        )}
    </div>
  );
}

export function ProfileItemsTable<T extends RowData>({
  columns,
  data,
  disabled = false,
  emptyMessage,
  canDelete,
  canEdit,
  getRowId = defaultRowId,
  onDelete,
  onEdit,
  onSelect,
  selectedRowId,
  rowSelection = false,
}: ProfileItemsTableProps<T>) {
  const showActionsColumn =
    !rowSelection && Boolean(onEdit || onDelete || onSelect);

  const tableColumns = useMemo(() => {
    const helper = createColumnHelper<typeof profileTableFeatures, T>();
    const dataColumns = columns.map((column) =>
      helper.display({
        id: column.id,
        header: column.header,
        cell: ({ row }) => {
          const rendered = column.render(row.original);
          if (typeof rendered === "string" || typeof rendered === "number") {
            return <TruncatedCell value={toFarsiNumber(String(rendered))} />;
          }
          return <>{rendered}</>;
        },
      }),
    );

    if (!showActionsColumn) {
      return helper.columns(dataColumns);
    }

    return helper.columns([
      ...dataColumns,
      helper.display({
        id: "actions",
        header: "عملیات",
        cell: ({ row }) => (
          <div className={tableActionsClassName}>
            {onSelect && (
              <TableActionButton
                icon={Check}
                label={row.id === selectedRowId ? "انتخاب‌شده" : "انتخاب"}
                tone="primary"
                disabled={disabled}
                onClick={() => onSelect(row.original)}
              />
            )}
            {onEdit && (canEdit?.(row.original) ?? true) && (
              <TableActionButton
                icon={Pencil}
                label="ویرایش"
                tone="primary"
                disabled={disabled}
                onClick={() => onEdit(row.original)}
              />
            )}
            {onDelete && (canDelete?.(row.original) ?? true) && (
              <TableActionButton
                icon={Trash2}
                label="حذف"
                tone="danger"
                disabled={disabled}
                onClick={() => onDelete(row.original)}
              />
            )}
          </div>
        ),
      }),
    ]);
  }, [
    canDelete,
    canEdit,
    columns,
    disabled,
    onDelete,
    onEdit,
    onSelect,
    selectedRowId,
    showActionsColumn,
  ]);

  const table = useTable({
    features: profileTableFeatures,
    columns: tableColumns,
    data,
    getRowId,
  });

  if (data.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-background/60 px-4 py-6 text-center text-sm text-text-secondary">
        {emptyMessage ?? "موردی ثبت نشده است."}
      </p>
    );
  }

  return (
    <div className="data-table-viewport rounded-xl border border-border">
      <table className={`min-w-[36rem] ${dataTableClassName}`}>
        <thead className="bg-background text-text-secondary">
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  scope="col"
                  className={`whitespace-nowrap border-b border-border ${dataTableHeadCellClassName} font-semibold`}
                >
                  {header.isPlaceholder ? null : (
                    <table.FlexRender header={header} />
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                aria-selected={row.id === selectedRowId}
                tabIndex={rowSelection && onSelect ? 0 : undefined}
                onClick={
                  rowSelection && onSelect && !disabled
                    ? () => onSelect(row.original)
                    : undefined
                }
                onKeyDown={
                  rowSelection && onSelect && !disabled
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onSelect(row.original);
                        }
                      }
                    : undefined
                }
                className={`border-b border-border last:border-b-0 ${
                  rowSelection && onSelect
                    ? "cursor-pointer transition-colors hover:bg-primary-light/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    : ""
                } ${
                  row.id === selectedRowId
                    ? "bg-primary-light/35"
                    : ""
                }`}
              >
                {row.getAllCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={
                      cell.column.id === "actions"
                        ? `${dataTableBodyCellClassName} table-actions-cell`
                        : dataTableBodyCellClassName
                    }
                  >
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
