// Differences between the recording and the changed site that were reviewed
// and accepted. Each rule rewrites both sides to a common form before they
// are compared, so anything it does not name still has to match. The
// recording itself is never edited.
//
// Start every change with no rules. Add one only for a difference you have
// looked at and can explain, next to the reason, and delete the rules again
// once the change is merged and a new recording is made.

// useId output depends on the tree above the component.
const GENERATED_ID = /:[rR][0-9a-z]*:|_[rR]_[0-9A-Za-z]+_|«[rR][0-9a-z]*»/g;

function dom(value: string): string {
  const ids = new Map<string, string>();
  return value.replace(GENERATED_ID, (id) => {
    if (!ids.has(id)) ids.set(id, `generated-id-${ids.size + 1}`);
    return ids.get(id)!;
  });
}

/**
 * `group` is the kind of check (`http`, `html-head`, `html-dom`,
 * `rendered-head/<project>`, `rendered-dom/<project>`), `name` the page path
 * or the probe group, `text` the stored value: JSON for http and head checks,
 * an indented text tree for dom checks.
 */
export function accept(group: string, _name: string, text: string): string {
  if (/^(html|rendered)-dom/.test(group)) return dom(text);
  return text;
}
