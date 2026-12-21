import { esc, ISSUE_URL, pluginHref } from '../src/shared.mjs';
import { statuses, systems } from './compatibility-data.mjs';

const label = status => status[0].toUpperCase() + status.slice(1);
const family = version => version.split('.').slice(0, 2).join('.');
const baseline = ['3.2', '3.0', '2.10'];

function resultRows(record) {
  const versions = [...baseline, ...(record.catalog.gimp.includes('2.8') ? ['2.8'] : [])];
  const environments = new Map();
  for (const gimp of versions) {
    for (const os of Object.keys(systems)) environments.set(`${gimp}/${os}`, []);
  }
  const exact = new Map();
  for (const test of record.tested) {
    const key = `${test.gimp}/${test.os}`;
    const previous = exact.get(key);
    if (!previous || previous.date < test.date) exact.set(key, test);
  }
  for (const test of exact.values()) {
    const key = `${family(test.gimp)}/${test.os}`;
    if (!environments.has(key)) environments.set(key, []);
    environments.get(key).push(test);
  }
  return [...environments].flatMap(([key, tests]) => {
    const [gimp, os] = key.split('/');
    return tests.length ? tests : [{ gimp, os, status: 'unverified' }];
  });
}

function reportURL(slug, { gimp, os }) {
  const params = new URLSearchParams({
    template: 'compatibility-result.yml', title: `Compatibility result: ${slug}, GIMP ${gimp}, ${systems[os]}`,
    slug, gimp, os: systems[os]
  });
  return esc(`${ISSUE_URL}?${params}`);
}

function statusHTML(row) {
  return `<span class="compat-status compat-${row.status}">${label(row.status)}</span>`;
}

function testNote(slug, row) {
  const detail = row.date ? `<time datetime="${row.date}">${row.date}</time> · ${esc(row.notes)}` : '';
  const report = row.status === 'unverified' ? `<a href="${reportURL(slug, row)}">Report a result<span class="sr-only"> for ${esc(slug)} on ${systems[row.os]}, GIMP ${row.gimp}</span></a>` : '';
  return [detail, report].filter(Boolean).join(' · ');
}

export function knownIssuesHTML(record) {
  return `<section><h2>Known issues</h2>${record.knownIssues.length
    ? `<ul>${record.knownIssues.map(issue => `<li>${esc(issue)}</li>`).join('')}</ul>`
    : '<p>No issues have been recorded in the compatibility database.</p>'}</section>`;
}

export function compatibilityHTML(record, { showIssues = true } = {}) {
  const { gimp, os } = record.catalog;
  const date = record.lastVerified;
  return `<section class="side-card compatibility-card" id="compatibility"><h2>Compatibility</h2>
    <p>${date ? `Last verified <time class="compat-verified" datetime="${date}">${date}</time>.` : 'No dated test results yet.'}
    Upstream: <a href="${esc(record.upstream)}">${gimp.length ? `GIMP ${esc(gimp.join(', '))}` : 'Check project requirements'}${os.length ? ` · ${os.map(key => systems[key]).join(', ')}` : ''}</a>.</p>
    <div class="compat-scroll"><table class="workflow-table"><thead><tr><th scope="col">GIMP</th><th scope="col">OS</th><th scope="col">Test status</th><th scope="col">Result</th></tr></thead>
    <tbody>${resultRows(record).map(row => `<tr><th scope="row">${row.gimp}</th><td>${systems[row.os]}</td><td>${statusHTML(row)}</td><td>${testNote(record.slug, row)}</td></tr>`).join('')}</tbody></table></div>
    ${showIssues && record.knownIssues.length ? knownIssuesHTML(record) : ''}
    <p><a href="/compatibility/">Compare GIMP plugin compatibility</a></p>
  </section>`;
}

export function trackerHTML(plugins, records) {
  const sorted = [...plugins].sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const rows = sorted.flatMap(plugin => resultRows(records.get(plugin.slug)).map(row => ({ plugin, ...row })));
  const versions = [...new Set(rows.map(row => family(row.gimp)))].sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
  const filters = [
    ['version', 'GIMP version', versions.map(version => [version, version])],
    ['os', 'Operating system', Object.entries(systems)],
    ['status', 'Test status', statuses.map(status => [status, label(status)])]
  ];
  const rules = filters.flatMap(([key, , options]) => options.map(([value]) =>
    `#tracker:has(input[name="${key}"][value="${value}"]:checked) tbody tr:not([data-${key}="${value}"]) { display: none; }`));
  return `<section id="tracker">
    <p class="page-lead">Compare test results for ${plugins.length} GIMP plugins and extensions on Windows, Linux and macOS. Unverified means there is no confirmed result for that combination. Open a plugin listing to see its upstream requirements.</p>
    <style>${rules.join('\n')}</style>
    <form class="tracker-controls" aria-label="Filter compatibility">
      ${filters.map(([key, caption, options]) => `<fieldset><legend>${caption}</legend>
        ${[['', 'All'], ...options].map(([value, name]) => `<label><input type="radio" name="${key}" value="${value}"${value === '' ? ' checked' : ''}>${name}</label>`).join('')}
      </fieldset>`).join('')}
      <button class="btn btn-secondary" type="reset">Reset filters</button>
    </form>
    <div class="compat-scroll"><table class="workflow-table"><thead><tr><th scope="col" aria-sort="ascending"><button id="sortCompatibility" type="button" hidden>Plugin <span aria-hidden="true">↑</span></button><span id="compatibilitySortLabel">Plugin</span></th><th scope="col">GIMP</th><th scope="col">OS</th><th scope="col">Test status</th><th scope="col">Result</th></tr></thead>
      <tbody>${rows.map(row => `<tr data-version="${family(row.gimp)}" data-os="${row.os}" data-status="${row.status}">
        <th scope="row"><a href="${pluginHref(row.plugin)}">${esc(row.plugin.name)}</a></th>
        <td>${row.gimp}</td><td>${systems[row.os]}</td><td>${statusHTML(row)}</td><td>${testNote(row.plugin.slug, row)}</td>
      </tr>`).join('')}</tbody>
    </table></div>
  </section>`;
}
