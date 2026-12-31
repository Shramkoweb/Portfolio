const GENERATED_ID = /:[rR][0-9a-z]*:|_[rR]_[0-9A-Za-z]+_|«[rR][0-9a-z]*»/g;

function dom(value: string): string {
  const ids = new Map<string, string>();
  return value.replace(GENERATED_ID, (id) => {
    if (!ids.has(id)) ids.set(id, `generated-id-${ids.size + 1}`);
    return ids.get(id)!;
  });
}

const USERS_ICON_BEFORE = [
  '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2">',
  '<path d="M16 3.128a4 4 0 0 1 0 7.744">',
  '<path d="M22 21v-2a4 4 0 0 0-3-3.87">',
  '<circle cx="9" cy="7" r="4">',
];
const USERS_ICON_AFTER = [
  '<path d="M14 22v-1a3 3 0 0 0-3-3H5a3 3 0 0 0-3 3v1">',
  '<path d="M22 16v-1a3 3 0 0 0-3-3h-4">',
  '<circle cx="16" cy="5" r="3">',
  '<circle cx="8" cy="11" r="3">',
];

function redrawnUsersIcon(value: string): string {
  return USERS_ICON_BEFORE.reduce(
    (text, line, index) => text.replace(line, USERS_ICON_AFTER[index]!),
    value,
  );
}

export function accept(group: string, name: string, text: string): string {
  if (/^(html|rendered)-dom/.test(group)) {
    return name === '/bookmarks' ? redrawnUsersIcon(dom(text)) : dom(text);
  }
  return text;
}
