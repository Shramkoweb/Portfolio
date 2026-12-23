export type Heading = { text: string; level: number; id: string };

export type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

const HEADING_TAG = /^h([1-6])$/;

function toText(node: HastNode): string {
  if (node.type === 'text') return node.value ?? '';
  return (node.children ?? []).map(toText).join('');
}

export function collectHeadings(node: HastNode): Heading[] {
  const [, level] = HEADING_TAG.exec(node.tagName ?? '') ?? [];
  if (level) {
    return [
      {
        text: toText(node).trim(),
        level: Number(level),
        id: String(node.properties?.id),
      },
    ];
  }
  return (node.children ?? []).flatMap(collectHeadings);
}
