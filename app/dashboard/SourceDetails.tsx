'use client';

import { Popover } from 'radix-ui';
import type { AcquisitionRow, AttributionModel } from './reporting';
import { attributionValue, isUnattributed, sourceLabel } from './attribution';
import s from './attribution.module.css';

export function MissingAttribution({ label }: { label: string }) {
  return <span aria-label={label} title={label}>—</span>;
}

export default function SourceDetails({ row, model }: { row: AcquisitionRow; model: AttributionModel }) {
  return <Popover.Root>
    <Popover.Trigger type="button" className={s.sourceDetails}>
      {sourceLabel(row.source)}<span className={s.hint}>Why this source?</span>
    </Popover.Trigger>
    <Popover.Portal>
    <Popover.Content className={s.evidence} align="start" sideOffset={6} collisionPadding={12} aria-label="Source details">
      <strong>Source details</strong>
      <p>{isUnattributed(row.source) ? 'No referring site or campaign source was recorded for this group. Typed URLs, bookmarks, messaging apps and links that hide their referrer can all appear here.' : 'This is the source reported by the acquisition report. It can come from a campaign tag or referring website.'}</p>
      <dl><div><dt>Reported source</dt><dd>{sourceLabel(row.source)}</dd></div><div><dt>Medium</dt><dd>{attributionValue(row.medium) || 'Not recorded'}</dd></div><div><dt>Campaign</dt><dd>{attributionValue(row.campaign) || 'Not recorded'}</dd></div><div><dt>Attribution</dt><dd>{model.replaceAll('_', ' ')}</dd></div></dl>
      <p>These are grouped report values, not the raw evidence for an individual visit. {model === 'first_touch' ? 'First touch keeps the earliest observed source, even if a later visit uses a campaign link.' : model === 'last_touch' ? 'Last touch uses the latest observed source in retained history for this report.' : 'Last non-direct prefers the latest observed source with referral or campaign information.'}</p>
    </Popover.Content>
    </Popover.Portal>
  </Popover.Root>;
}
