export function canShowOrganizationAdminNav(
  role: string,
  isSuborganization: boolean,
): boolean {
  return (
    !isSuborganization && (role === "admin" || role === "master")
  );
}
