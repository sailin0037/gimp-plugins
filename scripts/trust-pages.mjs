import { PATHS, ISSUE_URL, esc, pluginHref } from '../src/shared.mjs';

export function buildFolderMatrix() {
  return {
    windows: {
      label: 'Windows 10 / 11',
      tip: 'Press Win + R, paste the path and press Enter. Or open GIMP → Edit → Preferences → Folders.',
      '3.2': {
        plugin: { path: '%APPDATA%\\GIMP\\3.2\\plug-ins\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\3.2\\plug-ins\\', note: 'Python and binary plug-ins go inside their own subfolder: plug-ins\\<name>\\<name>.py.' },
        gegl: { path: '%LOCALAPPDATA%\\gegl-0.4\\plug-ins\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Local\\gegl-0.4\\plug-ins\\', note: 'Place .dll files directly inside plug-ins\\ — do not nest inside an extra subfolder.' },
        script: { path: '%APPDATA%\\GIMP\\3.2\\scripts\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\3.2\\scripts\\', note: 'Traditional Script-Fu (.scm) files. Standalone Script-Fu v3 plug-ins belong in plug-ins\\.' },
        brush: { path: '%APPDATA%\\GIMP\\3.2\\brushes\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\3.2\\brushes\\', note: 'Supports .gbr, .gih, .vbr and compatible .abr brushes. Refresh the Brushes dock afterward.' },
        theme: { path: '%APPDATA%\\GIMP\\3.2\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\3.2\\', note: 'User profile directory for themes, shortcutsrc, sessionrc and patches like PhotoGIMP. Back up first.' }
      },
      '3.0': {
        plugin: { path: '%APPDATA%\\GIMP\\3.0\\plug-ins\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\3.0\\plug-ins\\', note: 'Python and binary plug-ins go inside their own subfolder: plug-ins\\<name>\\<name>.py.' },
        gegl: { path: '%LOCALAPPDATA%\\gegl-0.4\\plug-ins\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Local\\gegl-0.4\\plug-ins\\', note: 'Shared GEGL 0.4 directory. Place .dll files directly inside plug-ins\\.' },
        script: { path: '%APPDATA%\\GIMP\\3.0\\scripts\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\3.0\\scripts\\', note: 'Traditional Script-Fu (.scm) scripts.' },
        brush: { path: '%APPDATA%\\GIMP\\3.0\\brushes\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\3.0\\brushes\\', note: 'Custom brush files (.gbr, .gih, .vbr, .abr).' },
        theme: { path: '%APPDATA%\\GIMP\\3.0\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\3.0\\', note: 'GIMP 3.0 profile directory. Back up before replacing config files.' }
      },
      '2.10': {
        plugin: { path: '%APPDATA%\\GIMP\\2.10\\plug-ins\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\2.10\\plug-ins\\', note: 'Legacy GIMP 2.10 plug-ins (Python 2 / compiled binaries).' },
        gegl: { path: '%LOCALAPPDATA%\\gegl-0.4\\plug-ins\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Local\\gegl-0.4\\plug-ins\\', note: 'Shared GEGL 0.4 directory for compiled .dll operations.' },
        script: { path: '%APPDATA%\\GIMP\\2.10\\scripts\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\2.10\\scripts\\', note: 'Legacy GIMP 2.10 Script-Fu (.scm) scripts.' },
        brush: { path: '%APPDATA%\\GIMP\\2.10\\brushes\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\2.10\\brushes\\', note: 'Custom brush packs for GIMP 2.10.' },
        theme: { path: '%APPDATA%\\GIMP\\2.10\\', alt: 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\2.10\\', note: 'GIMP 2.10 user profile directory. Back up before editing.' }
      }
    },
    linux: {
      label: 'Linux (native & Flatpak)',
      tip: 'Confirm active paths inside GIMP → Edit → Preferences → Folders. Mark manual Python/.scm plug-ins executable (chmod +x).',
      '3.2': {
        plugin: { path: '~/.config/GIMP/3.2/plug-ins/', alt: '', note: 'Used by both native GIMP 3.2 and GIMP 3 Flatpak profiles. Keep each Python plug-in in its own subfolder.' },
        gegl: { path: '~/.local/share/gegl-0.4/plug-ins/', alt: '~/.var/app/org.gimp.GIMP/data/gegl-0.4/plug-ins/', note: 'Use the second path for Flatpak installs with isolated app data. Place .so files directly in plug-ins/.' },
        script: { path: '~/.config/GIMP/3.2/scripts/', alt: '', note: 'Traditional Script-Fu (.scm) scripts.' },
        brush: { path: '~/.config/GIMP/3.2/brushes/', alt: '', note: 'Custom brush files (.gbr, .gih, .vbr, .abr).' },
        theme: { path: '~/.config/GIMP/3.2/', alt: '', note: 'GIMP 3.2 user profile directory. Back up before modifying.' }
      },
      '3.0': {
        plugin: { path: '~/.config/GIMP/3.0/plug-ins/', alt: '', note: 'Standard GIMP 3.0 user plug-ins folder.' },
        gegl: { path: '~/.local/share/gegl-0.4/plug-ins/', alt: '~/.var/app/org.gimp.GIMP/data/gegl-0.4/plug-ins/', note: 'Native Linux vs Flatpak isolated GEGL data folder.' },
        script: { path: '~/.config/GIMP/3.0/scripts/', alt: '', note: 'Traditional Script-Fu (.scm) scripts.' },
        brush: { path: '~/.config/GIMP/3.0/brushes/', alt: '', note: 'Custom brush files.' },
        theme: { path: '~/.config/GIMP/3.0/', alt: '', note: 'GIMP 3.0 profile directory.' }
      },
      '2.10': {
        plugin: { path: '~/.config/GIMP/2.10/plug-ins/', alt: '~/.var/app/org.gimp.GIMP/config/GIMP/2.10/plug-ins/', note: 'Second path applies to legacy GIMP 2.10 Flatpak installs.' },
        gegl: { path: '~/.local/share/gegl-0.4/plug-ins/', alt: '~/.var/app/org.gimp.GIMP/data/gegl-0.4/plug-ins/', note: 'Shared GEGL 0.4 folder.' },
        script: { path: '~/.config/GIMP/2.10/scripts/', alt: '~/.var/app/org.gimp.GIMP/config/GIMP/2.10/scripts/', note: 'Legacy Script-Fu (.scm) folder.' },
        brush: { path: '~/.config/GIMP/2.10/brushes/', alt: '~/.var/app/org.gimp.GIMP/config/GIMP/2.10/brushes/', note: 'Legacy brush folder.' },
        theme: { path: '~/.config/GIMP/2.10/', alt: '~/.var/app/org.gimp.GIMP/config/GIMP/2.10/', note: 'Legacy GIMP 2.10 profile directory.' }
      }
    },
    mac: {
      label: 'macOS',
      tip: 'In Finder, press Cmd + Shift + G and paste the path. Or open GIMP → Settings/Preferences → Folders.',
      '3.2': {
        plugin: { path: '~/Library/Application Support/GIMP/3.2/plug-ins/', alt: '', note: 'Keep each Python plug-in in its own subfolder and mark the entry file executable (chmod +x).' },
        gegl: { path: '~/.local/share/gegl-0.4/plug-ins/', alt: '', note: 'GEGL 0.4 operations (.dylib). Verify architecture (Apple Silicon vs Intel).' },
        script: { path: '~/Library/Application Support/GIMP/3.2/scripts/', alt: '', note: 'Traditional Script-Fu (.scm) scripts.' },
        brush: { path: '~/Library/Application Support/GIMP/3.2/brushes/', alt: '', note: 'Custom brush files (.gbr, .gih, .vbr, .abr).' },
        theme: { path: '~/Library/Application Support/GIMP/3.2/', alt: '', note: 'GIMP 3.2 user profile directory. Back up first.' }
      },
      '3.0': {
        plugin: { path: '~/Library/Application Support/GIMP/3.0/plug-ins/', alt: '', note: 'Standard GIMP 3.0 user plug-ins folder on macOS.' },
        gegl: { path: '~/.local/share/gegl-0.4/plug-ins/', alt: '', note: 'GEGL 0.4 operations (.dylib).' },
        script: { path: '~/Library/Application Support/GIMP/3.0/scripts/', alt: '', note: 'Traditional Script-Fu (.scm) scripts.' },
        brush: { path: '~/Library/Application Support/GIMP/3.0/brushes/', alt: '', note: 'Custom brush files.' },
        theme: { path: '~/Library/Application Support/GIMP/3.0/', alt: '', note: 'GIMP 3.0 user profile directory.' }
      },
      '2.10': {
        plugin: { path: '~/Library/Application Support/GIMP/2.10/plug-ins/', alt: '', note: 'Legacy GIMP 2.10 plug-ins folder.' },
        gegl: { path: '~/.local/share/gegl-0.4/plug-ins/', alt: '', note: 'GEGL 0.4 operations.' },
        script: { path: '~/Library/Application Support/GIMP/2.10/scripts/', alt: '', note: 'Legacy Script-Fu (.scm) scripts.' },
        brush: { path: '~/Library/Application Support/GIMP/2.10/brushes/', alt: '', note: 'Legacy brush folder.' },
        theme: { path: '~/Library/Application Support/GIMP/2.10/', alt: '', note: 'Legacy GIMP 2.10 profile directory.' }
      }
    }
  };
}

export function howWeTestHTML(testedRows) {
  const rowsHTML = testedRows.map(({ p, t, status }) => `<tr>
    <td><a class="link" href="${pluginHref(p)}">${esc(p.name)}</a></td>
    <td>${esc(t.release)}</td>
    <td>GIMP ${esc(t.gimp)}</td>
    <td>${esc(t.os)}</td>
    <td>${esc(t.date)}</td>
    <td><a class="link" href="${pluginHref(p)}#compatibility-evidence">${esc(status)} &rarr;</a></td>
  </tr>`).join('');
  return `<div class="docs">
    <p class="lead">We independently test selected GIMP plugins to verify installation, compatibility and functionality. This page documents our testing environment, verification process, compatibility badges, known limitations and correction policy.</p>
    <section class="det-article"><h2>Our testing environment</h2>
      <p>Manual hands-on testing is currently conducted by <strong>sailin0037</strong> on <strong>GIMP 3.2.8 for Windows</strong>. We have not yet completed systematic manual testing across Linux or macOS — listings for those platforms clearly show whether support is developer-documented, community-reported, or unverified.</p>
    </section>
    <section class="det-article"><h2>How we test each plugin</h2>
      <ol>
        <li><strong>Source verification:</strong> Locate the official upstream repository, developer website, or documented community build thread. We link directly to original sources and never repackage installers.</li>
        <li><strong>Clean installation check:</strong> Extract and install the exact package into the matching user directory (<code>plug-ins/</code>, <code>gegl-0.4/plug-ins/</code>, <code>scripts/</code>, or GIMP profile folder).</li>
        <li><strong>Menu &amp; launch verification:</strong> Restart GIMP, confirm the plugin loads cleanly inside its documented menu path or action search (<code>/</code>), and verify basic functionality.</li>
        <li><strong>Original screenshot capture:</strong> Save an unedited screenshot showing the plugin running inside GIMP 3.2.8 wherever practical.</li>
        <li><strong>Honest issue reporting:</strong> Document preview errors, layout bugs, broken keyboard shortcuts, or archive discrepancies directly on the listing page and in the compatibility database.</li>
      </ol>
    </section>
    <section class="det-article"><h2>Compatibility badge definitions</h2>
      <div class="home-table-wrap"><table class="workflow-table"><thead><tr><th>Badge / Label</th><th>Meaning</th></tr></thead><tbody>
        <tr><td><strong>Verified by us</strong></td><td>Manually installed and tested by us on the exact GIMP version, OS and plugin release named on the listing.</td></tr>
        <tr><td><strong>Tested by us · Compatibility issues</strong></td><td>Manually installed and tested, with reproducible layout, shortcut, or feature problems observed.</td></tr>
        <tr><td><strong>Built in</strong></td><td>Included directly inside standard GIMP — verified available without any separate download.</td></tr>
        <tr><td><strong>Developer supported</strong></td><td>Compatibility documented by the upstream developer, not yet hands-on tested by us.</td></tr>
        <tr><td><strong>Community reported</strong></td><td>Compatibility reported by an external user or forum thread, linked for transparency.</td></tr>
        <tr><td><strong>Unverified</strong></td><td>Insufficient evidence yet — check the upstream repository before installing.</td></tr>
      </tbody></table></div>
    </section>
    <section class="det-article"><h2>Currently tested listings (${testedRows.length})</h2>
      <div class="home-table-wrap"><table class="workflow-table"><thead><tr><th>Plugin</th><th>Plugin version</th><th>GIMP</th><th>Platform</th><th>Test date</th><th>Result</th></tr></thead><tbody>${rowsHTML}</tbody></table></div>
    </section>
    <section class="det-article"><h2>Retesting, corrections &amp; removals</h2>
      <p>When a plugin ships a major update or a developer fixes a documented compatibility bug (for example, a future PhotoGIMP release targeting GIMP 3.2), we retest and keep older findings clearly dated. Found an error, broken download link, or outdated status? <a class="link" href="/contact/">Report it on our contact page</a> or open an issue on <a class="link" href="${esc(ISSUE_URL)}" target="_blank" rel="noopener noreferrer">GitHub</a>.</p>
    </section>
  </div>`;
}

export function aboutHTML({ total, v3Count, testedCount, catCount }) {
  return `<div class="docs">
    <p class="lead"><strong>GIMPPlugins.com</strong> is an independent community directory built with one simple goal: help you find the GIMP plugin you need, check whether it actually works with your GIMP version, and learn how to install it without guesswork.</p>
    <section class="det-article"><h2>Independent — not affiliated with gimp.org</h2>
      <p>GIMPPlugins.com is maintained independently by <strong>sailin0037</strong>. We are <strong>not</strong> affiliated with, endorsed by, or sponsored by the GIMP project (<a class="link" href="https://www.gimp.org/" target="_blank" rel="noopener noreferrer">gimp.org</a>) or any listed plugin author. Every extension, script, brush pack and theme remains the property of its creator under its original open-source or distribution license.</p>
    </section>
    <section class="det-article"><h2>What we publish</h2>
      <div class="home-table-wrap"><table class="workflow-table"><thead><tr><th>Directory metric</th><th>Current count</th></tr></thead><tbody>
        <tr><td>Listed extensions, scripts &amp; guides</td><td>${total}</td></tr>
        <tr><td>GIMP 3+ compatible listings</td><td>${v3Count}</td></tr>
        <tr><td>Manually tested on GIMP 3.2.8 (Windows)</td><td>${testedCount}</td></tr>
        <tr><td>Browsing categories</td><td>${catCount}</td></tr>
        <tr><td>Translated homepage languages</td><td>8 (EN, DE, FR, ES, PT, IT, NL, PL)</td></tr>
      </tbody></table></div>
    </section>
    <section class="det-article"><h2>Why we link directly to original sources</h2>
      <p>We never re-host, modify, or bundle installers with ads. Every download button links straight to the author&#39;s official GitHub release, project website, or clearly labeled community build thread so you can verify checksums, licenses and updates at the source.</p>
    </section>
    <section class="det-article"><h2>Explore the project</h2>
      <ul>
        <li><a class="link" href="/how-we-test/">How we test GIMP plugins</a> — full methodology &amp; badge definitions</li>
        <li><a class="link" href="/compatibility/">Plugin compatibility database</a> — compare GIMP 2.10, 3.0 and 3.2 support</li>
        <li><a class="link" href="/plugin-folder/">GIMP installation directory finder</a> — find exact Windows, Linux &amp; macOS folders</li>
        <li><a class="link" href="/submit/">Submit a GIMP extension</a> — suggest a plugin with its upstream link</li>
        <li><a class="link" href="/contact/">Contact, corrections &amp; removal requests</a></li>
      </ul>
    </section>
  </div>`;
}

export function contactHTML() {
  return `<div class="docs">
    <p class="lead">Spotted a broken link, outdated GIMP compatibility status, typo, or want a listing updated or removed? Reach out directly using the channels below.</p>
    <section class="det-article"><h2>Corrections, bug reports &amp; removal requests</h2>
      <p>The fastest way to report a factual error, broken download, or copyright/removal request is through a public GitHub issue on our site repository. Every request is reviewed and linked to the upstream author&#39;s project.</p>
      <p><a class="btn btn-primary" href="${esc(ISSUE_URL)}" target="_blank" rel="noopener noreferrer">Open a correction or removal issue</a></p>
    </section>
    <section class="det-article"><h2>Submit a new plugin or extension</h2>
      <p>Built a Python plug-in, GEGL filter, Script-Fu script, brush pack, or theme for GIMP? Use our <a class="link" href="/submit/">extension submission form</a> to share the official upstream URL and compatibility details.</p>
    </section>
    <section class="det-article"><h2>Community discussion</h2>
      <p>Ask installation questions, share test results across Linux and macOS, or suggest plugins to test next in our community subreddit: <a class="link" href="https://www.reddit.com/r/gimp_plugins/" target="_blank" rel="noopener noreferrer">r/gimp_plugins</a>.</p>
    </section>
    <section class="det-article"><h2>Note for plugin authors</h2>
      <p>We link directly to your upstream repository or release page and never repackage your files. If you would like your listing updated (for example, a new GIMP 3.2 release fixing an earlier issue) or removed completely, open an issue above with the listing URL and upstream link.</p>
    </section>
  </div>`;
}

export function pluginFolderFaqs() {
  return [
    ['Where is the GIMP 3 plugins folder on Windows?', 'Press Win + R, paste %APPDATA%\\GIMP\\3.2\\plug-ins\\ (or 3.0\\plug-ins\\ for GIMP 3.0) and press Enter. You can also check Edit → Preferences → Folders → Plug-Ins inside GIMP.'],
    ['Where is the GEGL plugins folder (.dll / .so)?', 'Compiled GEGL filters use a separate folder from regular plugins: %LOCALAPPDATA%\\gegl-0.4\\plug-ins\\ on Windows and ~/.local/share/gegl-0.4/plug-ins/ on Linux (~/.var/app/org.gimp.GIMP/data/gegl-0.4/plug-ins/ for isolated Flatpak installs).'],
    ['Where is the GIMP plugins folder on Linux?', 'Standard Linux installs and GIMP 3 Flatpak profiles use ~/.config/GIMP/3.2/plug-ins/ (or 3.0/plug-ins/). Always verify the active path in Edit → Preferences → Folders → Plug-Ins.'],
    ['Where is the GIMP plugins folder on macOS?', 'Press Cmd + Shift + G in Finder and paste ~/Library/Application Support/GIMP/3.2/plug-ins/ (or 3.0/plug-ins/). Mark Python plugin entry files executable with chmod +x.'],
    ['Where do GIMP scripts (.scm) go?', 'Traditional Script-Fu (.scm) files go inside the scripts/ subfolder of your GIMP profile directory (for example %APPDATA%\\GIMP\\3.2\\scripts\\). Standalone GIMP 3 Script-Fu plug-ins belong inside plug-ins/.'],
    ['Why is my plugin not showing up after copying it?', 'Check that you copied into the active GIMP version folder (3.2 vs 3.0 vs 2.10), placed Python plugins inside their own subfolder (plug-ins/name/name.py), avoided extra nested ZIP folders, and restarted GIMP completely.']
  ];
}

export function pluginFolderHTML() {
  const matrix = buildFolderMatrix();
  const dataJson = JSON.stringify(matrix).replaceAll('<', '\\u003C');
  const faqs = pluginFolderFaqs();
  return `<div class="docs">
    <p class="lead">Select your operating system, GIMP version and extension type to find the default installation folder. Copy the directory path instantly and confirm your active configuration through GIMP Preferences. Supports Windows, Linux, Flatpak and macOS installations.</p>
    <section class="finder-card" id="folderFinder" data-matrix="${esc(dataJson)}">
      <div class="finder-controls">
        <label>Operating system
          <select id="ffOs">
            <option value="windows" selected>Windows 10 / 11</option>
            <option value="linux">Linux (native &amp; Flatpak)</option>
            <option value="mac">macOS</option>
          </select>
        </label>
        <label>GIMP version
          <select id="ffVer">
            <option value="3.2" selected>GIMP 3.2 / 3.2.8</option>
            <option value="3.0">GIMP 3.0</option>
            <option value="2.10">GIMP 2.10</option>
          </select>
        </label>
        <label>Extension type
          <select id="ffType">
            <option value="plugin" selected>Plugins (Python / Binary)</option>
            <option value="gegl">GEGL filters (.dll / .so / .dylib)</option>
            <option value="script">Script-Fu scripts (.scm)</option>
            <option value="brush">Brushes (.gbr / .gih / .abr)</option>
            <option value="theme">Themes / Profile (e.g. PhotoGIMP)</option>
          </select>
        </label>
      </div>
      <div class="finder-output">
        <div class="lbl" id="ffLabel">Windows 10 / 11 · GIMP 3.2 · Plugins folder</div>
        <div class="code-row"><code id="ffPath">%APPDATA%\\GIMP\\3.2\\plug-ins\\</code><button type="button" class="copy-btn" id="ffCopy" data-action="copy" data-copy="%APPDATA%\\GIMP\\3.2\\plug-ins\\" aria-label="Copy path">Copy</button></div>
        <div id="ffAltWrap">
          <div class="lbl" style="margin-top:10px">Alternative / expanded path</div>
          <div class="code-row"><code id="ffAlt">C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\3.2\\plug-ins\\</code><button type="button" class="copy-btn" id="ffAltCopy" data-action="copy" data-copy="C:\\Users\\%USERNAME%\\AppData\\Roaming\\GIMP\\3.2\\plug-ins\\" aria-label="Copy alternative path">Copy</button></div>
        </div>
        <p class="install-note" id="ffNote">Python and binary plug-ins go inside their own subfolder: plug-ins\\&lt;name&gt;\\&lt;name&gt;.py.</p>
        <p class="install-note" id="ffTip">Press Win + R, paste the path and press Enter. Or open GIMP &rarr; Edit &rarr; Preferences &rarr; Folders.</p>
      </div>
    </section>
    <section class="det-article"><h2>Complete GIMP 3.2 folder reference</h2>
      <div class="home-table-wrap"><table class="workflow-table"><thead><tr><th>Extension type</th><th>Windows 10 / 11</th><th>Linux</th><th>macOS</th></tr></thead><tbody>
        <tr><td>Plugins (Python / Binary)</td><td><code>%APPDATA%\\GIMP\\3.2\\plug-ins\\</code></td><td><code>~/.config/GIMP/3.2/plug-ins/</code></td><td><code>~/Library/Application Support/GIMP/3.2/plug-ins/</code></td></tr>
        <tr><td>GEGL filters</td><td><code>%LOCALAPPDATA%\\gegl-0.4\\plug-ins\\</code></td><td><code>~/.local/share/gegl-0.4/plug-ins/</code></td><td><code>~/.local/share/gegl-0.4/plug-ins/</code></td></tr>
        <tr><td>Script-Fu (.scm)</td><td><code>%APPDATA%\\GIMP\\3.2\\scripts\\</code></td><td><code>~/.config/GIMP/3.2/scripts/</code></td><td><code>~/Library/Application Support/GIMP/3.2/scripts/</code></td></tr>
        <tr><td>Brushes</td><td><code>%APPDATA%\\GIMP\\3.2\\brushes\\</code></td><td><code>~/.config/GIMP/3.2/brushes/</code></td><td><code>~/Library/Application Support/GIMP/3.2/brushes/</code></td></tr>
        <tr><td>Profile / Themes</td><td><code>%APPDATA%\\GIMP\\3.2\\</code></td><td><code>~/.config/GIMP/3.2/</code></td><td><code>~/Library/Application Support/GIMP/3.2/</code></td></tr>
      </tbody></table></div>
      <p style="margin-top:12px"><a class="link" href="/install/windows/">Windows install guide</a> · <a class="link" href="/install/linux/">Linux install guide</a> · <a class="link" href="/install/mac/">macOS install guide</a> · <a class="link" href="/guides/missing-plugins/">Fix missing plugins</a></p>
    </section>
    <section class="det-article"><h2>Complete GIMP 3.0 &amp; 2.10 quick reference</h2>
      <div class="home-table-wrap"><table class="workflow-table"><thead><tr><th>OS</th><th>GIMP 3.0 plug-ins</th><th>GIMP 2.10 plug-ins</th></tr></thead><tbody>
        <tr><td>Windows</td><td><code>%APPDATA%\\GIMP\\3.0\\plug-ins\\</code></td><td><code>%APPDATA%\\GIMP\\2.10\\plug-ins\\</code></td></tr>
        <tr><td>Linux</td><td><code>~/.config/GIMP/3.0/plug-ins/</code></td><td><code>~/.config/GIMP/2.10/plug-ins/</code></td></tr>
        <tr><td>macOS</td><td><code>~/Library/Application Support/GIMP/3.0/plug-ins/</code></td><td><code>~/Library/Application Support/GIMP/2.10/plug-ins/</code></td></tr>
      </tbody></table></div>
      <p class="install-note">Note: compiled GEGL operations share <code>gegl-0.4/plug-ins/</code> across GIMP versions. Always confirm custom folders inside <strong>Edit &rarr; Preferences &rarr; Folders</strong>. (${PATHS.windows.gegl} on Windows.)</p>
    </section>
    <section class="faq-section" id="faq"><h2>Frequently Asked Questions</h2><div class="faq-list">${faqs.map(([q, a]) => `<details class="faq-item"><summary><span>${esc(q)}</span><span class="faq-chev" aria-hidden="true"></span></summary><div class="faq-answer"><p>${esc(a)}</p></div></details>`).join('')}</div></section>
  </div>`;
}
