'use client';

import { Activity, RefreshCw } from 'lucide-react';
import { Filters } from '@/components/reui/filters/filters';
import { createFilterQuery, createFilterRule, flattenFilterRules } from '@/components/reui/filters/filters-query';
import type { FilterField, FilterQuery } from '@/components/reui/filters/filters-types';
import { invalidCustomRange, type AttributionModel, type Preset, type Range } from './reporting';
import s from './sections.module.css';

type Props = {
  preset: Preset; range: Range; draft: Range; model: AttributionModel; conversionEvent: string;
  onPresetChange: (preset: Preset) => void; onDraftChange: (draft: Range) => void;
  onApplyRange: () => void; onModelChange: (model: AttributionModel) => void;
  onConversionEventChange: (value: string) => void; onRefresh?: () => void;
  onLiveActivity?: () => void; refreshing?: boolean; updatedLabel?: string;
};
const periods = [
  {value:'today',label:'Today'}, {value:'yesterday',label:'Yesterday'},
  {value:'7',label:'7 days'}, {value:'30',label:'30 days'},
  {value:'90',label:'90 days'}, {value:'custom',label:'Custom'},
];
const models = [
  {value:'first_touch',label:'First touch'}, {value:'last_touch',label:'Last touch'},
  {value:'last_non_direct',label:'Last non-direct'},
];
const fields: FilterField[] = [
  {id:'period',label:'Period',type:'select',className:s.reportFilterEditor,options:periods,operators:[{value:'is',label:'is'}]},
  {id:'model',label:'Model',type:'select',className:s.reportFilterEditor,options:models,operators:[{value:'is',label:'is'}]},
  {id:'conversion',label:'Conversion event',type:'text',className:s.reportFilterEditor,operators:[{value:'is',label:'is'}]},
];
const scalar = (value: unknown) => Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');

export default function ReportToolbar(props: Props) {
  const {preset,range,draft,model,conversionEvent,onPresetChange,onDraftChange,onApplyRange,
    onModelChange,onConversionEventChange,onRefresh,onLiveActivity,refreshing=false,updatedLabel}=props;
  const query = createFilterQuery<unknown>([
    createFilterRule({id:'period',path:['period'],operator:'is',value:[preset]}),
    createFilterRule({id:'model',path:['model'],operator:'is',value:[model]}),
    ...(conversionEvent ? [createFilterRule({id:'conversion',path:['conversion'],operator:'is',value:conversionEvent})] : []),
  ]);
  const change = (next: FilterQuery) => {
    const rules = flattenFilterRules(next);
    const period = scalar(rules.findLast(rule=>rule.path[0]==='period')?.value) || '30';
    const attribution = scalar(rules.findLast(rule=>rule.path[0]==='model')?.value) || 'first_touch';
    const conversion = scalar(rules.findLast(rule=>rule.path[0]==='conversion')?.value);
    if (periods.some(option=>option.value===period) && period!==preset) onPresetChange(period as Preset);
    if (models.some(option=>option.value===attribution) && attribution!==model) onModelChange(attribution as AttributionModel);
    if (conversion!==conversionEvent) onConversionEventChange(conversion.trim());
  };
  return <section className={s.toolbar} aria-label="Report controls">
    <div className={s.toolbarRow}>
      <Filters fields={fields} query={query} onQueryChange={change}
        fieldPickerClassName={s.reportFilterEditor}
        menuClassName={s.reportFilterEditor}
        onBeforeQueryChange={(next, details) => {
          if (details.reason === 'duplicate' || details.reason === 'negate') return false;
          const rules = flattenFilterRules(next);
          return new Set(rules.map(rule => rule.path[0])).size === rules.length
            && rules.every(rule => rule.operator === 'is' && !rule.negated);
        }} />
      {onRefresh && <button className={s.refreshIconButton} type="button" onClick={onRefresh} disabled={refreshing} aria-label="Refresh analytics"><RefreshCw aria-hidden="true" className={refreshing?s.spinning:undefined}/></button>}
      {onLiveActivity && <button className={s.liveActivityButton} type="button" onClick={onLiveActivity}><Activity aria-hidden="true"/>Live events</button>}


    </div>
    {preset==='custom' && <div className={s.customRange}>
      <label><span>From</span><input type="date" value={draft.start} max={draft.end} onChange={event=>onDraftChange({...draft,start:event.target.value})}/></label>
      <label><span>To</span><input type="date" value={draft.end} max={new Date().toISOString().slice(0,10)} onChange={event=>onDraftChange({...draft,end:event.target.value})}/></label>
      <button type="button" disabled={invalidCustomRange(draft)} onClick={onApplyRange}>Apply dates</button>
      {invalidCustomRange(draft) && <span className={s.rangeError}>Choose up to 90 UTC calendar days ending no later than today.</span>}
    </div>}
    <div className={s.filterStatus}><span>UTC calendar days</span>{updatedLabel && <span>{updatedLabel}</span>}<span aria-live="polite">{range.start} – {range.end}</span></div>
  </section>;
}
