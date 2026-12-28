import axios from "axios";
import { getApiErrorMessage } from "./api";

const ORG_STRUCTURE_ACTIVATION_LOCK_HELD = "ORG_STRUCTURE_ACTIVATION_LOCK_HELD";

const activationLockHeldPersianMessage =
  "عملیاتی‌سازی ساختار سازمانی دیگری هم‌اکنون در جریان است. پس از پایان آن، دوباره تلاش کنید.";

/** Activate/reapply errors — augments lock-held with a clear explanation; keeps server message. */
export function formatOrgStructureActivationError(error: unknown, fallback: string): string {
  const serverMessage = getApiErrorMessage(error, fallback);
  if (!axios.isAxiosError(error)) {
    return serverMessage;
  }
  const code = (error.response?.data as { code?: unknown } | undefined)?.code;
  if (code === ORG_STRUCTURE_ACTIVATION_LOCK_HELD) {
    return `${activationLockHeldPersianMessage} (${serverMessage})`;
  }
  return serverMessage;
}

/**
 * Pure UI gates for publish/activate — must match VersionWorkflowSection behavior.
 */
export function canEnablePublishAction(input: {
  versionStatus: string;
  preflightLoading: boolean;
  preflightSuccess: boolean;
  preflightError: boolean;
  hasBlockingConflicts: boolean;
  publishConfirm: boolean;
  publishPending: boolean;
}): boolean {
  if (input.versionStatus !== "APPROVED") {
    return false;
  }
  if (input.publishPending || input.preflightLoading || input.preflightError || !input.preflightSuccess) {
    return false;
  }
  if (input.hasBlockingConflicts || !input.publishConfirm) {
    return false;
  }
  return true;
}

export function canEnableActivateAction(input: {
  preflightLoading: boolean;
  preflightSuccess: boolean;
  preflightError: boolean;
  hasBlockingConflicts: boolean;
  activateConfirm: boolean;
  activatePending: boolean;
}): boolean {
  if (input.activatePending || input.preflightLoading || input.preflightError || !input.preflightSuccess) {
    return false;
  }
  if (input.hasBlockingConflicts || !input.activateConfirm) {
    return false;
  }
  return true;
}

export function isPreflightCheckboxDisabled(input: {
  preflightLoading: boolean;
  preflightError: boolean;
  preflightSuccess: boolean;
  hasBlockingConflicts: boolean;
}): boolean {
  return (
    input.preflightLoading ||
    input.preflightError ||
    !input.preflightSuccess ||
    input.hasBlockingConflicts
  );
}