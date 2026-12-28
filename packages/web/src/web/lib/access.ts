import {
  FREE_PREVIEW_SLUGS,
  HIDDEN_ENGINE_SLUGS,
  isFreePreviewTool,
  isHiddenEngine,
  isPaidPlanId,
} from "../../api/catalog";

export { FREE_PREVIEW_SLUGS, HIDDEN_ENGINE_SLUGS, isFreePreviewTool, isHiddenEngine };

export function hasPaidAccess(access?: { tools?: string[]; plans?: { planId: string; status: string }[] } | null) {
  if (!access) return false;
  if (access.plans?.some((p) => p.status === "active" && isPaidPlanId(p.planId))) return true;
  return (access.tools ?? []).some((slug) => !isFreePreviewTool(slug) && !isHiddenEngine(slug));
}

export function canUseTool(
  slug: string,
  access?: { tools?: string[]; plans?: { planId: string; status: string }[] } | null,
) {
  if (isHiddenEngine(slug)) return Boolean(access?.tools?.includes(slug));
  if (isFreePreviewTool(slug)) return true;
  return Boolean(access?.tools?.includes(slug) || hasPaidAccess(access));
}

export function canExportOrPublish(access?: { tools?: string[]; plans?: { planId: string; status: string }[] } | null) {
  return hasPaidAccess(access);
}
