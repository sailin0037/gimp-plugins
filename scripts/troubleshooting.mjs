import { esc, pluginHref } from '../src/shared.mjs';

export const troubleshootingPath = slug => `/guides/${slug}/`;

export function validateTroubleshooting(entries, byId) {
  const paths = new Set();
  for (const entry of entries) {
    const text = [entry.symptom, entry.cause, ...entry.steps.flat(), ...entry.verify].join(' ').replace(/<[^>]+>/g, ' ');
    const words = text.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
    if (words < 500 || paths.has(entry.path) || !entry.tools.length || entry.tools.some(id => !byId(id))) {
      throw new Error(`Invalid troubleshooting guide ${entry.slug}: ${words} body words`);
    }
    paths.add(entry.path);
  }
}

export function troubleshootHTML(entry, byId) {
  return `<section class="troubleshooting-instructions">
    <h2>Symptom</h2><p>${entry.symptom}</p>
    <h2>Cause</h2><p>${entry.cause}</p>
    <h2>Fix</h2><ol>${entry.steps.map(([heading, details]) => `<li><strong>${esc(heading)}</strong><p>${details}</p></li>`).join('')}</ol>
    <h2>Verify the fix</h2>${entry.verify.map(text => `<p>${text}</p>`).join('')}
    <h2>Tools mentioned</h2>
    <ul>${entry.tools.map(id => {
      const plugin = byId(id);
      return `<li><a href="${pluginHref(plugin)}">${esc(plugin.name)}</a></li>`;
    }).join('')}</ul>
  </section>`;
}

export function troubleshootList(entries) {
  return `<section class="related-plugins"><h2>Troubleshoot GIMP plugins</h2><div>
    ${entries.map(entry => `<a href="${entry.path}"><strong>${esc(entry.title)}</strong></a>`).join('')}
  </div></section>`;
}
