import { InfoCard } from "../components/InfoCard";
import { ProgressCard } from "../components/ProgressCard";
import { StatCard } from "../components/StatCard";
import {
  infoCardPropsSchema,
  progressCardPropsSchema,
  statCardPropsSchema,
} from "../schema/content.schema";
import { defineCustomComponent, type ComponentRegistryInput } from "./types";

export {
  infoCardPropsSchema,
  progressCardPropsSchema,
  statCardPropsSchema,
};

export const defaultCustomComponents = {
  StatCard: defineCustomComponent({
    component: StatCard,
    schema: statCardPropsSchema,
    description:
      "Show a metric using label (string), value (string or number), optional hint (string), and optional trend (string).",
  }),
  ProgressCard: defineCustomComponent({
    component: ProgressCard,
    schema: progressCardPropsSchema,
    description:
      "Show progress using title (string), value (number), optional max (number), and optional description (string).",
  }),
  InfoCard: defineCustomComponent({
    component: InfoCard,
    schema: infoCardPropsSchema,
    description:
      "Show a message using title (string), body (string), and optional variant default or warning.",
  }),
} satisfies ComponentRegistryInput;
