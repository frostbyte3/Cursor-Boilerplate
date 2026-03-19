function normalizeAffectedAreas(affectedAreas) {
  return (affectedAreas || []).map((a) => {
    const s = String(a).trim();
    // Extraction outputs sometimes keep markdown backticks (e.g. "`docs/x/y.md`").
    if (s.startsWith("`") && s.endsWith("`")) return s.slice(1, -1);
    return s;
  });
}

export function routeRoles(taskScopePayload) {
  const affectedAreas = normalizeAffectedAreas(taskScopePayload.affectedAreas);

  const roles = new Set();

  const joined = affectedAreas.join(" ").toLowerCase();

  // Schema-related changes
  if (
    joined.includes("prisma") ||
    joined.includes("migrations") ||
    joined.includes("schema.prisma")
  ) {
    roles.add("schema");
  }

  // Backend/API changes
  if (
    joined.includes("ai/") ||
    joined.includes("backend") ||
    joined.includes("express") ||
    joined.includes("controller") ||
    joined.includes("middleware") ||
    joined.includes("/src/") ||
    joined.includes("routes")
  ) {
    roles.add("backend");
  }

  // Frontend changes
  if (
    joined.includes("frontend") ||
    joined.includes("react") ||
    joined.includes("onboarding") ||
    joined.includes("web/src") ||
    joined.includes("app/")
  ) {
    roles.add("frontend");
  }

  // Test changes
  if (joined.includes("test") || joined.includes("__tests__")) {
    roles.add("test");
  }

  // Docs changes
  if (joined.includes("docs/") || joined.includes("readme") || joined.includes("architecture")) {
    roles.add("docs");
  }

  // Fallback: always include docs so the system can move forward.
  if (roles.size === 0) roles.add("docs");

  return Array.from(roles);
}

