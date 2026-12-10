import type { ContentBlock } from "../types/content";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

type Props = {
  block: Extract<ContentBlock, { type: "table" }>;
};

export function TableRenderer({ block }: Props) {
  const { columns, rows, title } = block;

  return (
    <Card>
      {title ? (
        <CardHeader className="gui-header-tight">
          <CardTitle>{title}</CardTitle>
        </CardHeader>
      ) : null}
      <CardContent className={title ? undefined : "gui-content-loose"}>
        {rows.length === 0 ? (
          <p className="gui-text-sm gui-muted">ردیفی برای نمایش وجود ندارد.</p>
        ) : (
          <div className="gui-table-wrap">
            <table className="gui-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      scope="col"
                      className="gui-font-medium"
                      data-align={col.align ?? "right"}
                      dir="auto"
                      style={{ textAlign: col.align ?? "right" }}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIndex) => (
                  <tr key={getRowKey(row, rowIndex)}>
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        data-align={col.align ?? "right"}
                        dir="auto"
                        style={{ textAlign: col.align ?? "right" }}
                      >
                        {formatCell(row[col.key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function getRowKey(row: Record<string, unknown>, rowIndex: number): string | number {
  const key = row.id ?? row.key;
  return typeof key === "string" || typeof key === "number"
    ? key
    : rowIndex;
}
