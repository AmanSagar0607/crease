export function attributionValue(value: string | null | undefined) {
  return value && !['unknown', 'unknown source', '(none)'].includes(value.toLowerCase()) ? value : null;
}

export function isUnattributed(source: string | null | undefined) {
  return !source || /^(direct(?:\s*[/]\s*(?:unknown|none|unattributed)| or unknown)?|unknown)$/i.test(source);
}

export function sourceLabel(source: string | null | undefined) {
  return isUnattributed(source) ? 'Direct / unattributed' : attributionValue(source) || 'Source not recorded';
}

export function sourceDescription(row: { source: string; medium: string | null; campaign: string | null }) {
  const context = [attributionValue(row.medium), attributionValue(row.campaign)].filter(Boolean);
  return context.length ? context.join(' \u00b7 ') : isUnattributed(row.source) ? 'No referring site or campaign recorded' : 'No campaign recorded';
}
