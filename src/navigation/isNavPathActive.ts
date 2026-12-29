const peoplePaths = ["/people", "/users", "/employees"];

export function isNavPathActive(pathname: string, to: string): boolean {
  if (to === "/profile") {
    return pathname === "/profile";
  }
  if (to === "/people") {
    if (pathname.startsWith("/people/") && pathname !== "/people/new") {
      return true;
    }
    return peoplePaths.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
  }
  if (to === "/evaluation") {
    if (pathname === "/evaluation/templates") {
      return false;
    }
    return pathname === to || pathname.startsWith(`${to}/`);
  }
  if (to === "/evaluation/participation") {
    if (
      pathname === "/evaluation/participation/development-plan-actions" ||
      pathname.startsWith(
        "/evaluation/participation/development-plan-actions/",
      )
    ) {
      return false;
    }
    return pathname === to || pathname.startsWith(`${to}/`);
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}