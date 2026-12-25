export type TopDownDepartmentScope = {
  departmentId: string;
  includeDescendants: boolean;
};

export const syncTopDownDepartmentScopes = (
  departmentIds: string[],
  current: TopDownDepartmentScope[],
  defaultIncludeDescendants = false,
): TopDownDepartmentScope[] => {
  const byId = new Map(
    current.map((scope) => [scope.departmentId, scope.includeDescendants]),
  );
  return departmentIds.map((departmentId) => ({
    departmentId,
    includeDescendants: byId.get(departmentId) ?? defaultIncludeDescendants,
  }));
};

export const departmentIdsFromTopDownScopes = (
  scopes: TopDownDepartmentScope[],
) => scopes.map((scope) => scope.departmentId);

export const setTopDownScopeIncludeDescendants = (
  scopes: TopDownDepartmentScope[],
  departmentId: string,
  includeDescendants: boolean,
): TopDownDepartmentScope[] =>
  scopes.map((scope) =>
    scope.departmentId === departmentId
      ? { ...scope, includeDescendants }
      : scope,
  );