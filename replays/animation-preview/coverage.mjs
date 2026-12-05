import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const coverageLabels = {
  complete: 'All known clips available',
  partial: 'Some known clips available',
  missing: 'Known IDs, no clips available',
  unmapped: 'No documented animation IDs'
};

export function createCoverage({ styles, abilities, assets, items }) {
  const clipById = new Map(items.map(item => [item.id, item]));
  const styleById = new Map(styles.map(style => [style.id, { id: style.id, name: style.name, abilities: [] }]));
  const abilityById = new Map(abilities.map(ability => [ability.id, ability]));
  const bindings = new Map(assets.abilities.map(ability => [ability.ability_id, ability.animation_ids]));
  const owners = new Map();
  for (const style of styles) {
    const ids = new Set([
      ...(style.base_ability_ids ?? []), ...(style.awakening_ability_ids ?? []),
      ...(style.chemical_reaction_ids ?? []), ...Object.values(style.kit_ability_ids ?? {}).flat()
    ]);
    for (const id of ids) {
      if (!owners.has(id)) owners.set(id, []);
      owners.get(id).push(styleById.get(style.id));
    }
  }

  const unassigned = { id: null, name: 'Unassigned abilities', abilities: [] };
  const counts = { complete: 0, partial: 0, missing: 0, unmapped: 0 };
  const allIds = new Set();
  const availableIds = new Set();
  for (const id of new Set([...abilityById.keys(), ...bindings.keys(), ...owners.keys()])) {
    const linked = [...new Set(bindings.get(id) ?? [])].map(reference => {
      const match = /^animation:([1-9]\d{0,15})$/.exec(reference);
      if (!match) throw Error('Invalid animation binding for ' + id);
      const assetId = match[1], clip = clipById.get(assetId);
      allIds.add(assetId);
      if (clip?.source) availableIds.add(assetId);
      return { id: assetId, source: clip?.source ?? null,
        rigs: clip?.rigs ?? [], issue: clip?.source ? null : clip?.exportIssue ?? 'No library entry' };
    });
    const present = linked.filter(clip => clip.source).length;
    const status = !linked.length ? 'unmapped' : !present ? 'missing' : present === linked.length ? 'complete' : 'partial';
    counts[status]++;
    const entry = { id, name: abilityById.get(id)?.name ?? id, status, animations: linked };
    const namespace = /^ability:([^/]+)\//.exec(id)?.[1];
    const namespaceOwner = styleById.get('style:' + namespace);
    for (const owner of owners.get(id) ?? [namespaceOwner ?? unassigned]) owner.abilities.push(entry);
  }
  if (unassigned.abilities.length) styleById.set(null, unassigned);
  for (const style of styleById.values()) {
    style.abilities.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    style.counts = Object.fromEntries(Object.keys(counts).map(status => [status, style.abilities.filter(ability => ability.status === status).length]));
  }
  return {
    sourceVersion: assets.snapshot?.placeVersion ?? null,
    counts, knownIds: allIds.size, availableIds: availableIds.size,
    styles: [...styleById.values()].sort((a, b) => a.name.localeCompare(b.name))
  };
}

export function readCoverageInputs(directory) {
  const read = path => JSON.parse(readFileSync(join(directory, path), 'utf8'));
  return {
    styles: read('public/styles.json').styles,
    abilities: read('public/abilities.json').abilities,
    assets: read('media/ability_visualization_assets.json')
  };
}

const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
const sourceLabels = { v481: 'v481', research: 'Research recovery', legacy: 'Existing reference' };

export function coveragePage(report) {
  const totals = Object.entries(report.counts).map(([status, count]) => '<li>' + count + ' · ' + coverageLabels[status] + '</li>').join('');
  const groups = report.styles.map(style => {
    const playable = style.counts.complete + style.counts.partial;
    const rows = style.abilities.map(ability => {
      const clips = ability.animations.map(clip => clip.source
        ? '<a href="/?asset=' + escape(clip.id) + '">' + escape(clip.id) + '</a> · ' + escape(sourceLabels[clip.source] ?? clip.source)
        : escape(clip.id) + ' · ' + escape(clip.issue)).join('<br>');
      return '<tr><th scope="row">' + escape(ability.name) + '<small>' + escape(ability.id) + '</small></th><td>'
        + coverageLabels[ability.status] + '</td><td>' + (clips || '—') + '</td></tr>';
    }).join('');
    return '<details class="coverage-style"><summary>' + escape(style.name) + ' · ' + playable + ' of ' + style.abilities.length
      + ' abilities with playable clips</summary>' + (rows
        ? '<div class="coverage-table"><table><thead><tr><th scope="col">Ability</th><th scope="col">Coverage</th><th scope="col">Animation IDs</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<p>No abilities listed in the research style index.</p>') + '</details>';
  }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Animation coverage · BL:R Hub</title>
<link rel="stylesheet" href="/preview.css"></head><body>
<header class="masthead"><div><div class="brand">BL:R Hub <span> /  Local library</span></div><h1>Animation coverage</h1></div>
<p><a href="/">Back to preview</a> · <a href="/api/coverage">JSON report</a></p></header>
<section class="panel coverage"><p>${report.availableIds} of ${report.knownIds} documented asset IDs are playable.
${report.sourceVersion === null ? '' : 'Ability bindings come from research snapshot v' + escape(report.sourceVersion) + '. '}
Unmapped abilities have no documented animation IDs in that snapshot. A shared ability can appear under more than one style.</p>
<ul>${totals}</ul>${groups}</section></body></html>`;
}
