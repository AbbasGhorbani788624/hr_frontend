import { ChevronDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { PaginationControls } from "../../ui/PaginationControls";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import {
  assignmentStatusBadgeClass,
  evaluationAssignmentStatusLabel,
  evaluationPhaseLabel,
  getParticipationAssignmentsPageSize,
  paginateParticipationCycleGroups,
  sortParticipationAssignmentsNewestFirst,
} from "../../../evaluation/evaluationParticipationDisplay";
import { evaluationRelationshipLabels } from "../../../evaluation/evaluationRelationshipLabels";
import { ParticipationAssignmentDetailPanel } from "./ParticipationAssignmentDetailPanel";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

type RoleTab = "EVALUATOR" | "EVALUATEE";

export function EvaluationParticipationCycleRoleAccordion({
  evaluatorAssignments,
  evaluateeAssignments,
}: {
  evaluatorAssignments: EvaluationParticipationAssignment[];
  evaluateeAssignments: EvaluationParticipationAssignment[];
}) {
  const [roleTab, setRoleTab] = useState<RoleTab>("EVALUATOR");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageSize = getParticipationAssignmentsPageSize();

  const sortedList = useMemo(() => {
    const source =
      roleTab === "EVALUATOR" ? evaluatorAssignments : evaluateeAssignments;
    return sortParticipationAssignmentsNewestFirst(source);
  }, [roleTab, evaluatorAssignments, evaluateeAssignments]);

  const { pageItems, safePage, totalPages } = useMemo(
    () => paginateParticipationCycleGroups(sortedList, page, pageSize),
    [sortedList, page, pageSize],
  );

  useEffect(() => {
    setPage(1);
  }, [roleTab]);

  useEffect(() => {
    setExpandedId(pageItems[0]?.id ?? null);
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [roleTab, safePage, pageItems[0]?.id]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <RoleTabCard
          active={roleTab === "EVALUATOR"}
          title="ارزیاب بودم"
          count={evaluatorAssignments.length}
          onClick={() => setRoleTab("EVALUATOR")}
        />
        <RoleTabCard
          active={roleTab === "EVALUATEE"}
          title="ارزیابی‌شونده بودم"
          count={evaluateeAssignments.length}
          onClick={() => setRoleTab("EVALUATEE")}
        />
      </div>

      {sortedList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="font-semibold text-text-primary">
            {roleTab === "EVALUATOR"
              ? "در این دوره ارزیاب نبوده‌اید"
              : "در این دوره ارزیابی‌شونده نبوده‌اید"}
          </p>
        </div>
      ) : (
        <div className="flex h-[min(60vh,40rem)] min-h-[16rem] flex-col overflow-hidden rounded-2xl border border-border bg-surface/50">
          <div
            ref={scrollRef}
            className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-3 pe-2 [-webkit-overflow-scrolling:touch]"
            role="region"
            aria-label={
              roleTab === "EVALUATOR"
                ? "تخصیص‌های ارزیاب"
                : "تخصیص‌های ارزیابی‌شونده"
            }
          >
            {pageItems.map((assignment) => {
              const open = expandedId === assignment.id;
              return (
                <AssignmentAccordionItem
                  key={assignment.id}
                  assignment={assignment}
                  roleTab={roleTab}
                  open={open}
                  onToggle={() =>
                    setExpandedId(open ? null : assignment.id)
                  }
                />
              );
            })}
          </div>
          <div className="shrink-0 border-t border-border bg-surface px-3 py-2">
          
              <PaginationControls
                page={safePage}
                totalPages={totalPages}
                onPageChange={setPage}
               
              />
         
          </div>
        </div>
      )}
    </div>
  );
}

function RoleTabCard({
  active,
  title,
  count,
  onClick,
}: {
  active: boolean;
  title: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border p-4 text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
        active
          ? "border-primary bg-primary/10 shadow-sm"
          : "border-border bg-background/40 hover:border-primary/30"
      }`}
    >
      <p className="font-bold text-text-primary">{title}</p>
      <p className="mt-1 text-xs text-text-secondary">
        {count > 0 ? `${toFarsiNumber(String(count))} تخصیص` : "بدون تخصیص در این نقش"}
      </p>
    </button>
  );
}

function AssignmentAccordionItem({
  assignment,
  roleTab,
  open,
  onToggle,
}: {
  assignment: EvaluationParticipationAssignment;
  roleTab: RoleTab;
  open: boolean;
  onToggle: () => void;
}) {
  const headerTitle =
    roleTab === "EVALUATOR"
      ? (assignment.evaluatee?.name ?? "ارزیابی‌شونده")
      : (assignment.evaluatorEmployee?.name ??
        assignment.evaluatorExternal?.displayName ??
        "ارزیاب");

  const subtitle =
    roleTab === "EVALUATOR"
      ? `ارزیابی‌شونده: ${assignment.evaluatee?.name ?? "—"}`
      : assignment.evaluatorEmployee?.name || assignment.evaluatorExternal?.displayName
        ? `ارزیاب: ${assignment.evaluatorEmployee?.name ?? assignment.evaluatorExternal?.displayName}`
        : undefined;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-start transition hover:bg-background/60"
      >
        <ChevronDown
          className={`size-5 shrink-0 text-text-secondary transition ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-text-primary">{headerTitle}</p>
          <p className="mt-0.5 text-xs text-text-secondary">
            {assignment.relationship
              ? `${evaluationRelationshipLabels[assignment.relationship] ?? assignment.relationship} · `
              : ""}
            مرحله: {evaluationPhaseLabel(assignment.currentPhase)}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${assignmentStatusBadgeClass(assignment.status)}`}
        >
          {evaluationAssignmentStatusLabel(assignment.status)}
        </span>
      </button>
      {open ? (
        <div className="border-t border-border px-2 pb-2 pt-2">
          <ParticipationAssignmentDetailPanel
            assignment={assignment}
            subtitle={subtitle}
          />
        </div>
      ) : null}
    </div>
  );
}