"use client";

import type { ContentBlock } from "../types/content";
import { Card, CardContent } from "../components/ui/card";
import { UnsupportedContentRenderer } from "./UnsupportedContentRenderer";
import { BrowserOnlyRenderer } from "./BrowserOnlyRenderer";

const loadMapRenderer = () =>
  import("./MapRendererInner").then((module) => module.default);

type Props = {
  block: Extract<ContentBlock, { type: "map" }>;
};

export function MapRenderer({ block }: Props) {
  const invalid =
    !Number.isFinite(block.center.lat) ||
    !Number.isFinite(block.center.lng) ||
    block.markers.some(
      (m) => !Number.isFinite(m.lat) || !Number.isFinite(m.lng)
    );

  if (invalid) {
    return (
      <UnsupportedContentRenderer
        message="Invalid map coordinates"
        details="Latitude must be between -90 and 90, longitude between -180 and 180."
      />
    );
  }

  return (
    <Card>
      <CardContent className="gui-stack gui-gap-sm gui-content-loose">
        <BrowserOnlyRenderer
          load={loadMapRenderer}
          componentProps={{ block }}
          loading={<div className="gui-map-loading">Loading map…</div>}
          renderError={(error) => (
            <UnsupportedContentRenderer
              message="Map renderer could not be loaded"
              details={error.message}
            />
          )}
        />
        <p className="gui-text-xs gui-muted">
          © OpenStreetMap contributors
        </p>
      </CardContent>
    </Card>
  );
}
