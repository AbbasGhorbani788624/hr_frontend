import { useMemo } from "react";
import { Eye, Pencil, Trash2 } from "lucide-react";
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import type { EvaluationFormTemplate } from "../../evaluation/api";
import { TableActionButton } from "../ui/TableActionButton";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  tableActionsClassName,
} from "../ui/tableStyles";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  formatEvaluationTemplateDate,
  templateCanDelete,
} from "./evaluationTemplateFormShared";

const tableFeaturesModel = tableFeatures({});

type Props = {
  items: EvaluationFormTemplate[];
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (template: EvaluationFormTemplate) => void;
};

export function EvaluationFormTemplatesTable({
  items,
  onView,
  onEdit,
  onDelete,
}: Props) {
  const columns = useMemo(() => {
    const helper = createColumnHelper<typeof tableFeaturesModel, EvaluationFormTemplate>();
    return helper.columns([
      helper.display({
        id: "title",
        header: "عنوان",
        cell: ({ row }) => (
          <span className="block text-center font-semibold text-text-primary">
            {row.original.title}
          </span>
        ),
      }),
      helper.display({
        id: "questionCount",
        header: "سؤال‌ها",
        cell: ({ row }) =>
          toFarsiNumber(String(row.original.questionCount ?? 0)),
      }),
      helper.display({
        id: "createdAt",
        header: "تاریخ ایجاد",
        cell: ({ row }) =>
          formatEvaluationTemplateDate(row.original.createdAt),
      }),
      helper.display({
        id: "usage",
        header: "استفاده",
        cell: ({ row }) => {
          const usage = row.original.usage;
          if (usage?.isUsed) {
            return (
              <span className="text-xs text-text-secondary">
                {toFarsiNumber(String(usage.assignmentCount ?? 0))} تخصیص
              </span>
            );
          }
          return <span className="text-xs text-text-secondary">—</span>;
        },
      }),
      helper.display({
        id: "actions",
        header: "عملیات",
        cell: ({ row }) => {
          const template = row.original;
          const canEdit = !template.usage?.isUsed;
          const canDelete = templateCanDelete(template);
          return (
            <div className={tableActionsClassName}>
              {canEdit ? (
                <TableActionButton
                  icon={Pencil}
                  label="ویرایش"
                  tone="primary"
                  onClick={() => onEdit(template.id)}
                />
              ) : (
                <TableActionButton
                  icon={Eye}
                  label="مشاهده"
                  tone="neutral"
                  onClick={() => onView(template.id)}
                />
              )}
              {canDelete ? (
                <TableActionButton
                  icon={Trash2}
                  label="حذف"
                  tone="danger"
                  onClick={() => onDelete(template)}
                />
              ) : null}
            </div>
          );
        },
      }),
    ]);
  }, [onDelete, onEdit, onView]);

  const table = useTable({
    features: tableFeaturesModel,
    columns,
    data: items,
    getRowId: (row) => row.id,
  });

  return (
    <div className="data-table-viewport rounded-xl border border-border">
      <table className={`min-w-[36rem] ${dataTableClassName}`}>
        <thead className="bg-table-header text-text-secondary">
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
              className="border-b border-border last:border-b-0"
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