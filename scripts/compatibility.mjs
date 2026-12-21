import { supportsGimp32 } from '../src/shared.mjs';

export function gimp32HTML(plugins, cardHTML) {
  const items = plugins.filter(supportsGimp32);
  const groups = [
    ['Plugins targeting GIMP 3.2', items.filter(p => !p.builtIn && !p.v.includes('3.x'))],
    ['Upgrading an existing workflow', items.filter(p => !p.builtIn && p.v.includes('3.x'))],
    ['Already included in GIMP', items.filter(p => p.builtIn)]
  ];
  return `<div class="collection-intro docs">
    <p class="lead">GIMP 3.2 keeps the 3.0 plug-in API and adds new functions. That lets existing plugins keep working while new tools can require 3.2. Check the package, dependencies and exact version before moving your workflow.</p>
    <p><a href="https://www.gimp.org/release-notes/gimp-3.2.html">GIMP 3.2 release notes</a> · <a href="/compatibility/">Compare all versions</a> · <a href="/install/">Find your 3.2 plug-ins folder</a></p>
    <h2>What’s new in GIMP plugins</h2>
    <p><a href="/plugins/openfill/">OpenFill beta.9</a> adds background removal with an editable layer mask. <a href="/plugins/smart-objects/">Smart Objects</a> uses linked layers for reusable artwork. For an editable distortion, choose <a href="/plugins/puppet-warp/">Puppet Warp</a> to pin joints or <a href="/plugins/mesh-warp/">Mesh Warp</a> to bend a grid.</p>
    <p>Moving from BIMP or Export Layers? Install <a href="/plugins/batcher/">Batcher 1.2.2 or newer</a> for GIMP 3.2, then <a href="/guides/batch-resize-images/">try a two-file batch</a>. For GIMP 3 ports of older scripts, check <a href="/plugins/akkana/">Akkana’s collection</a> for the individual script’s requirements.</p>
  </div>
  ${groups.map(([title, group]) => `<section class="section"><div class="sec-head"><h2>${title}</h2></div>
    <div class="grid4">${group.map(cardHTML).join('')}</div></section>`).join('')}`;
}
