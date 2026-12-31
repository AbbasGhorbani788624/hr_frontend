import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type NodeMouseHandler,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Link } from "react-router";
import { Modal } from "../../ui/Modal";
import { OrgPlacementFlowNode } from "./OrgPlacementFlowNode";
import type { OrgFlowNode, OrgFlowNodeData } from "./orgPlacementFlowTypes";

const nodeTypes = { orgCard: OrgPlacementFlowNode };

type OrgPlacementFlowCanvasProps = {
  nodes: OrgFlowNode[];
  edges: Edge[];
  minHeight?: number;
  emptyMessage?: string;
  onToggleCollapse?: (nodeId: string) => void;
  adminEmployeeLinks?: boolean;
  focalEmployeeId?: string | null;
};

function FlowInner({
  nodes,
  edges,
  minHeight,
  emptyMessage,
  onToggleCollapse,
  adminEmployeeLinks,
  focalEmployeeId,
}: OrgPlacementFlowCanvasProps) {
  const { fitView } = useReactFlow();
  const [selected, setSelected] = useState<OrgFlowNodeData | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.2, duration: 200 });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [nodes, edges, fitView]);

  const onNodeClick: NodeMouseHandler<OrgFlowNode> = useCallback(
    (_, node) => {
      if (node.data.collapsible && onToggleCollapse) {
        onToggleCollapse(node.id);
        return;
      }
      setSelected(node.data);
    },
    [onToggleCollapse],
  );

  if (nodes.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center text-sm text-text-secondary">
        {emptyMessage ?? "داده‌ای برای نمایش نمودار وجود ندارد."}
      </p>
    );
  }

  const showAdminLink =
    adminEmployeeLinks &&
    selected?.occupantEmployeeId &&
    selected.occupantEmployeeId !== focalEmployeeId;

  return (
    <>
      <div
        className="h-[min(28rem,62vh)] w-full overflow-hidden rounded-xl border border-border bg-background"
        style={{ minHeight: minHeight ?? "16rem" }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={onNodeClick}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          panOnScroll
          zoomOnScroll
          minZoom={0.35}
          maxZoom={1.4}
          proOptions={{ hideAttribution: true }}
          defaultEdgeOptions={{
            style: { stroke: "var(--app-border-strong)", strokeWidth: 1.25 },
          }}
          fitView
        >
          <Background gap={16} size={1} className="!bg-background" />
          <Controls
            showInteractive={false}
            className="!border-border !bg-surface !shadow-sm"
          />
        </ReactFlow>
      </div>
      <Modal
        isOpen={selected !== null}
        title={selected?.title ?? "جزئیات"}
        description={selected?.badge}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <div className="space-y-3 text-sm" dir="rtl">
            {selected.subtitle ? (
              <p className="text-text-secondary">{selected.subtitle}</p>
            ) : null}
            {selected.details?.map((row) => (
              <div key={row.label} className="rounded-lg border border-border p-3">
                <p className="text-xs text-text-secondary">{row.label}</p>
                <p className="mt-1 font-semibold text-text-primary">{row.value}</p>
              </div>
            ))}
            {showAdminLink ? (
              <Link
                to={`/people/${encodeURIComponent(selected.occupantEmployeeId!)}`}
                className="inline-flex text-sm font-semibold text-primary hover:underline"
                onClick={() => setSelected(null)}
              >
                مشاهدهٔ پروفایل کارمند (مدیریت)
              </Link>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}

export function OrgPlacementFlowCanvas(props: OrgPlacementFlowCanvasProps) {
  const memoNodes = useMemo(() => props.nodes, [props.nodes]);
  const memoEdges = useMemo(() => props.edges, [props.edges]);

  return (
    <ReactFlowProvider>
      <FlowInner {...props} nodes={memoNodes} edges={memoEdges} />
    </ReactFlowProvider>
  );
}