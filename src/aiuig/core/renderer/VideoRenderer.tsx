import type { ContentBlock } from "../types/content";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

type Props = {
  block: Extract<ContentBlock, { type: "video" }>;
};

export function VideoRenderer({ block }: Props) {
  return (
    <Card>
      {block.title ? (
        <CardHeader className="gui-header-tight">
          <CardTitle>{block.title}</CardTitle>
        </CardHeader>
      ) : null}
      <CardContent className={block.title ? undefined : "gui-content-loose"}>
        <video
          className="gui-video"
          controls
          preload="metadata"
          poster={block.poster}
          aria-label={block.title ?? "Video content"}
        >
          <source src={block.url} />
          Your browser does not support the video tag.
        </video>
      </CardContent>
    </Card>
  );
}
