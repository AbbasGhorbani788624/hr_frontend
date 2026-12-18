import type { JsonValue } from "../types/content";

export type FormSubmission = {
  title: string;
  answers: Array<{
    name: string;
    label: string;
    value: JsonValue;
  }>;
};

export type FormSubmissionHandler = (
  submission: FormSubmission
) => Promise<boolean>;

export type FormHostContext = {
  onFormSubmit?: FormSubmissionHandler;
  isChatBusy?: boolean;
  readOnly?: boolean;
};
