import type { AcquisitionRow, AttributionModel } from './reporting';
import { attributionValue, isUnattributed, sourceLabel } from './attribution';
import s from './attribution.module.css';

export function MissingAttribution({ label }: { label: string }) {
  return <span aria-label={label} title={label}>—</span>;
}

export default function SourceDetails({ row, model }: { row: AcquisitionRow; model: AttributionModel }) {
  return <details className={s.sourceDetails}>
    <summary>{sourceLabel(row.source)}<span className={s.hint}>Why this source?</span></summary>
    <div className={s.evidence}>
      <strong>Source details</strong>
      <p>{isUnattributed(row.source) ? 'No referring site or campaign source was recorded for this group. Typed URLs, bookmarks, messaging apps and links that hide their referrer can all appear here.' : 'This is the source reported by the acquisition report. It can come from a campaign tag or referring website.'}</p>
      <dl><div><dt>Reported source</dt><dd>{sourceLabel(row.source)}</dd></div><div><dt>Medium</dt><dd>{attributionValue(row.medium) || 'Not recorded'}</dd></div><div><dt>Campaign</dt><dd>{attributionValue(row.campaign) || 'Not recorded'}</dd></div><div><dt>Attribution</dt><dd>{model.replaceAll('_', ' ')}</dd></div></dl>
      <p>These are grouped report values, not the raw evidence for an individual visit. {model === 'first_touch' ? 'First touch keeps the earliest observed source, even if a later visit uses a campaign link.' : model === 'last_touch' ? 'Last touch uses the latest observed source in retained history for this report.' : 'Last non-direct prefers the latest observed source with referral or campaign information.'}</p>
    </div>
  </details>;
}
