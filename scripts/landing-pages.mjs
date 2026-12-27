import { PATHS, esc, guidePathsFor, installPathsHTML } from '../src/shared.mjs';

const rembg = 'https://github.com/ismdevteam/gimp3-rembg-plugin';
const rembgDesktop = 'https://github.com/bunnywaffle/gimp_rembg';
const openvino = 'https://github.com/intel/openvino-ai-plugins-gimp';
const windowsBuild = 'https://github.com/ravik453/resynthesizer-windows-build/releases/tag/v3.0.1-gimp3-windows';
const profileHelp = 'https://docs.gimp.org/3.0/en/gimp-fire-up.html';
export const packagePluginPaths = {
  flatpak: ['3.2', '3.0'].map(version => `~/.config/GIMP/${version}/plug-ins/`),
  snap: ['3.2', '3.0'].map(version => `~/snap/gimp/current/.config/GIMP/${version}/plug-ins/`)
};
export const disabledPluginHelp = `<h2 id="greyed-out">Why is my GIMP plugin greyed out?</h2>
  <p>Open an image and select a layer the command can edit. If the filter requires RGB, use <strong>Image → Mode → RGB</strong> to convert an indexed image. Add an alpha channel under <strong>Layer → Transparency</strong> when the operation needs transparency. Make a selection for tools that require a mask. A missing menu entry points to a separate installation issue.</p>`;

const installNotes = {
  windows: 'On Windows 10 or 11, paste the path into File Explorer. If the author supplies a Windows installer, check that it detected your copy of GIMP. On portable installs, use the active profile shown in GIMP. Match the build to your CPU architecture.',
  mac: 'In Finder, use Go → Go to Folder and paste the path. Check whether the build supports Apple silicon or Intel. For a trusted script, mark its entry file executable before restarting.',
  linux: 'On Ubuntu or another Linux distribution, first identify whether you installed GIMP through APT, Flatpak or Snap. For a trusted native Python plug-in, run <code>chmod +x my-tool.py</code> from the plug-in’s own folder.'
};
const osExamples = {
  windows: `<h2>Find the install used by your Windows shortcut</h2>
    <p>If GIMP 3.0 and 3.2 are both installed, start the one you normally use and check Help → About GIMP before running an installer. In File Explorer, enable file name extensions before copying an extracted package. This makes it easier to spot an unpacked <code>.exe</code> or <code>.py</code> and a folder accidentally nested one level too deep.</p>
    <p>To test a real example, follow the <a href="/guides/install-gmic-windows/">G’MIC-Qt Windows walkthrough</a> and open a preview from the Filters menu after restarting.</p>`,
  mac: `<h2>Check macOS architecture and the active GIMP profile</h2>
    <p>Use About This Mac to identify Apple silicon or Intel before choosing a binary. A download built for a different architecture or a different GIMP API may appear in the profile folder without adding a menu command. Check the plug-in author's macOS instructions for dependencies and packaging.</p>
    <p>For a workspace patch such as <a href="/plugins/photogimp/">PhotoGIMP</a>, follow the project’s profile instructions. A workspace patch installs into the profile itself, with a backup first, while a regular plug-in belongs in the plug-ins folder.</p>`,
  linux: `<h2>Choose a package that fits your GIMP installation</h2>
    <p>A distro plug-in package is built for that distro’s GIMP and libraries. Compare the GIMP version in your package manager with Help → About GIMP if you have more than one installation. For example, check the <a href="/plugins/resynthesizer/">Resynthesizer listing</a> for the GIMP 3 build and companion scripts before installing a distro package or a Flatpak extension.</p>
    <p>A host Python package may be invisible to a Flatpak plug-in. Use the upstream setup for your GIMP package when adding a Python dependency.</p>`
};

export const installLinks = `<ul>${Object.entries(PATHS).map(([os, { label }]) =>
  `<li><a href="/install/${os}/">Install GIMP plugins on ${label}</a></li>`).join('')}</ul>`;

export const installFAQ = answer => ({
  '@type': 'FAQPage',
  mainEntity: [{
    '@type': 'Question', name: 'Where is the GIMP plugins folder?',
    acceptedAnswer: { '@type': 'Answer', text: answer }
  }]
});
export const installAnswer = 'Open Preferences → Folders → Plug-ins in GIMP to see the directories it actually reads. Use the writable user directory for the running version.';

export const installPages = Object.entries(PATHS).map(([os, { label }]) => {
  const path = `/install/${os}/`;
  const rows = guidePathsFor(os);
  const answer = `For a standard GIMP 3.0 install on ${label}, use ${rows[1].path}. ${installAnswer}`;
  return {
    path,
    title: `How to install GIMP plugins on ${label}`,
    description: `Find the ${label} plug-in folders for GIMP 3.0, 3.2 and 2.10. Install downloads and troubleshoot missing commands.`,
    schema: installFAQ(answer),
    content: `<div class="det-install-card">${os === 'windows' ? `<figure class="install-shot"><img src="/images/install/windows-plugins-path.png" alt="Windows File Explorer address bar showing %APPDATA%\\GIMP\\3.2\\plug-ins\\" width="1919" height="175" loading="lazy"><figcaption>Paste %APPDATA%\\GIMP\\3.2\\plug-ins\\ into the Windows File Explorer address bar and press Enter to open your GIMP 3.2 plug-ins folder.</figcaption></figure>` : ''}${installPathsHTML(rows.slice(0, 4))}</div>
      ${osExamples[os]}
      <h2>Install and find a plug-in</h2>
      <ol>
        <li>Check Help → About GIMP. Download the release for that version and system from the author, then extract the archive.</li>
        <li>In GIMP 3, put each plug-in in a directory matching its entry file, such as <code>plug-ins/my-tool/my-tool.py</code>. Keep its supporting files together.</li>
        <li>${installNotes[os]}</li>
        <li>Restart GIMP and press <kbd>/</kbd> to search for the author’s command. If it is missing, <a href="/guides/missing-plugins/">check the package and folder layout</a>.</li>
      </ol>
      <p>Traditional <code>.scm</code> scripts go in <code>scripts/</code>. Standalone Script-Fu plug-ins use the GIMP 3 named subfolder layout. Install compiled GEGL filters in the separate GEGL path above.</p>
      ${os === 'linux' ? `<h2>Flatpak and Snap on Ubuntu and Linux</h2>
      <p>Official Flathub GIMP 3+ uses the standard <code>~/.config/GIMP/</code> profile folder (reported directly in Preferences → Folders since GIMP 3.2). Snap uses its own sandbox path. Always confirm your active path in Preferences → Folders → Plug-ins before copying, and prefer a compatible Flatpak extension when available.</p>
      ${installPathsHTML(Object.entries(packagePluginPaths).flatMap(([pkg, paths]) =>
        paths.map((path, index) => ({ label: `${pkg === 'flatpak' ? 'Flatpak' : 'Snap'} example for GIMP ${index === 0 ? '3.2' : '3.0'}`, path }))
      ))}` : ''}
      ${disabledPluginHelp}
      <h2>Uninstall a plugin</h2><p>Close GIMP, move the individual plug-in’s folder out of the active profile, then restart. For an extension from a package manager, uninstall its package through that manager.</p>
      <h2>Where is the GIMP plugins folder?</h2>
      <p>${esc(answer)}</p>
      <p><a href="${profileHelp}">GIMP profile documentation</a> · <a href="/install/">Installation hub and other platforms</a></p>`
  };
});

export const taskExtras = {
  'remove-background': `<h2>Remove backgrounds with Rembg in GIMP 3</h2>
    <p><a href="${rembg}">gimp3-rembg-plugin</a> uses local Rembg models in GIMP 3.0 and later. The upstream instructions cover Linux. The first use may download a model.</p>
    <ul>
      <li><strong>Linux native.</strong> Follow the project’s virtual environment instructions. Put the matching folder and Python entry point under the active plug-ins directory and mark the entry point executable. Restart GIMP and find the command under Filters → Development.</li>
      <li><strong>Linux Flatpak.</strong> Follow the project’s Flatpak procedure so Rembg is available to the Python interpreter inside the sandbox. Installing it into the host’s Python alone is insufficient.</li>
      <li><strong>Windows and macOS.</strong> Use the separately maintained <a href="${rembgDesktop}">gimp_rembg port</a> with documented support for these systems. Put its plug-in folder under the <a href="/install/windows/">Windows</a> or <a href="/install/mac/">macOS</a> profile, then follow the project’s setup instructions for the external Python worker and dependencies. Check the architecture and make the entry point executable on macOS.</li>
    </ul>
    <p>Check the required GIMP major version before using an older 2.10 Rembg tutorial. The GIMP 3 ports use the new Python API. After removing the background, inspect the hair and edges against a contrasting layer and export as PNG to retain transparency.</p>`,
  'remove-objects': `<h2>Download Resynthesizer for your installation</h2>
    <p>Install the engine and the matching companion commands from the <a href="https://github.com/bootchk/resynthesizer/releases">upstream Resynthesizer releases</a>. On Linux, check whether your distribution packages a build for your GIMP major version. Flatpak users should check the project’s <a href="https://github.com/bootchk/resynthesizer/wiki/Installing-Resynthesizer3-Plugins">GIMP 3 installation notes</a>. Legacy GIMP 2 packages lack the GIMP 3 API.</p>
    <p>Windows users can review this <a href="${windowsBuild}">community Windows x64 pre-release for GIMP 3</a>. It is separate from the upstream source release and the author lists testing against GIMP 3.2.4. Check the notes and compatibility before downloading.</p>
    <h2>When to use inpainting</h2><p><a href="/plugins/openvino/">OpenVINO Inpainting</a> can generate fill when nearby texture is insufficient. Work on a copy, compare the result at full size and use these steps on images you own or have permission to edit, including removing your own draft watermark.</p>`
};

export function englishLandingPages(cards) {
  return [
    ...installPages,
    {
      path: '/ai-plugins/', title: 'Free AI plugins for GIMP',
      description: 'Compare local GIMP AI plug-ins for high-resolution upscaling, background removal, Stable Diffusion and inpainting.',
      content: `<p class="callout info">Direct GitHub Releases — No Re-hosted Binaries</p>
        <h2>AI Upscale (High Resolution)</h2><p>Use Intel OpenVINO Super Resolution for a 4× enlargement where the selected model supports it. For a high-quality result, compare fine text and edges at 100% after export. Real-ESRGAN is another local option for supported GIMP versions.</p>
        <h2>Stable Diffusion in GIMP</h2><p>Intel’s plug-ins include generation and inpainting, with hardware and model requirements that vary by feature. See the <a href="${openvino}/releases">Intel releases</a> and the <a href="${openvino}">project’s compatibility notes</a> before installation.</p>
        <h2>Linux Snap (--beta) Setup</h2><p>For a supported GIMP snap, use Canonical’s companion plug-in snap. Run <code>snap info openvino-ai-plugins-gimp</code> and check the supported channel and architecture. The current upstream instructions use the default channel. Use <code>--beta</code> only when the publisher documents that channel for your GIMP snap.</p>
        <pre class="code-row"><code>sudo snap install openvino-ai-plugins-gimp
sudo snap connect gimp:gimp-plugins openvino-ai-plugins-gimp:gimp-plugins</code></pre>
        <p><a href="${openvino}/blob/main/Docs/linux_install_guide.md">Intel’s Linux and Snap setup</a></p>
        <h2>Remove a background</h2><p><a href="${rembg}">Rembg for GIMP 3</a> segments the foreground locally. In GIMP 3.2, <a href="/plugins/openfill/">OpenFill beta.9</a> can also turn the cutout into an editable mask using BiRefNet and ComfyUI 0.39 or newer. Follow the <a href="/remove-background/">background removal walkthrough</a> to compare the tools and refine the mask.</p>
        ${cards(['openvino', 'gimp-upscale', 'openfill'])}`
    },
    {
      path: '/starter-pack/', title: 'Essential GIMP 3+ Starter Pack',
      description: 'Download five free GIMP 3 extensions from their authors, including G’MIC, Resynthesizer, PhotoGIMP, Batcher and OpenVINO.',
      content: `<p>Install these tools individually from their project links. For your first install, pick one tool, check your exact GIMP version and test it on a copy of a small image.</p>
        ${cards(['gmic', 'resynthesizer', 'photogimp', 'batcher', 'openvino'])}
        <p><a href="/install/">Installation and download help</a> · <a href="/registry/">About the old Plugin Registry</a> · <a href="https://www.gimp.org/downloads/">Download GIMP from gimp.org</a></p>`
    },
    {
      path: '/registry/', title: 'GIMP Plugin Registry and repository guide',
      description: 'Find out what happened to the old GIMP Plugin Registry, what Debian packages and where to find maintained extensions.',
      content: `<h2>What happened to the official registry?</h2><p>GIMP retired the old registry.gimp.org site. The <a href="https://www.gimp.org/registry/">GIMP registry notice</a> explains the shutdown and points to the archived material. This independent directory lists current author links and identifies legacy tools.</p>
        <h2>Debian’s gimp-plugin-registry package</h2><p>Debian Bookworm lists <code>gimp-plugin-registry</code> as a package for the GIMP 2 generation. Debian tracks its <a href="https://bugs.debian.org/1088056">GIMP 3 incompatibility</a>. Run <code>apt policy gimp gimp-plugin-registry</code> to see what your Debian release offers. For GIMP 3, verify each tool’s current upstream package or port.</p>
        <h2>Find a replacement for an archived plug-in</h2>
        <p>Identify the command you used in the old registry entry, then compare supported GIMP versions and packaging. For example, <a href="/plugins/batcher/">Batcher</a> handles batch jobs in GIMP 3, and <a href="/plugins/dds/">DDS import and export</a> already ships with current GIMP releases. For archived scripts, look for an explicit GIMP 3 port before copying them into your profile.</p>
        <p><a href="https://packages.debian.org/bookworm/gimp-plugin-registry">Debian Bookworm package details</a> · <a href="/extensions/">Browse the maintained directory</a> · <a href="/starter-pack/">GIMP 3 starter pack</a></p>`
    },
    {
      path: '/photoshop-to-gimp/', title: 'Switch from Photoshop to GIMP with PhotoGIMP',
      description: 'Set up PhotoGIMP for GIMP 3 and find equivalents for Content-Aware Fill, Camera Raw and High Pass.',
      content: `<h2>Set up PhotoGIMP on GIMP 3</h2>
        <ol><li>Launch GIMP once to create its profile, then close it and back up the profile. PhotoGIMP changes settings and keyboard shortcuts.</li>
        <li>Open the <a href="https://github.com/Diolinux/PhotoGIMP/releases">PhotoGIMP releases</a>, check support for your exact version and follow its Windows, macOS or Linux instructions.</li>
        <li>Apply the patch to the active GIMP version’s profile as the release instructs, then reopen GIMP to check the panel layout and shortcuts. Restore your backup if you want your original setup back.</li></ol>
        <h2>Photoshop tools and their GIMP equivalents</h2>
        <div class="table-scroll"><table class="workflow-table"><thead><tr><th scope="col">In Photoshop</th><th scope="col">In GIMP</th></tr></thead><tbody>
        <tr><th scope="row">Content-Aware Fill</th><td><a href="/plugins/resynthesizer/">Resynthesizer</a> with Heal Selection</td></tr>
        <tr><th scope="row">Camera Raw</th><td><a href="/guides/open-raw-images/">darktable or RawTherapee</a></td></tr>
        <tr><th scope="row">High Pass</th><td><a href="/filters/#high-pass">Built-in GEGL High Pass</a> or <a href="/plugins/gmic-plugin/">G’MIC-Qt</a></td></tr>
        <tr><th scope="row">Batch actions</th><td><a href="/guides/batch-resize-images/">Batcher</a> for batch processing in GIMP 3. BIMP targets GIMP 2.</td></tr>
        <tr><th scope="row">Layer styles</th><td><a href="/plugins/gegl-effects/">GEGL Effects</a> for strokes, shadows and other layer effects</td></tr>
        </tbody></table></div>
        <h2 id="pspi">Photoshop plug-ins and legacy PSPI</h2>
        <p>PSPI was a bridge for some 32-bit Windows <code>.8bf</code> filters in older GIMP 2 versions. For a GIMP 3 workflow, use PhotoGIMP for shortcuts and <a href="/plugins/gmic-plugin/">G’MIC-Qt</a> or GEGL Effects for equivalent filters. Nik Collection and Topaz workflows may use the applications’ standalone export and import options.</p>
        <h2 id="cmyk">CMYK export and Separate+</h2>
        <p>Ask your print provider for its ICC profile, set up soft proofing and choose <a href="https://docs.gimp.org/3.0/en/file-tiff-export.html">Export as CMYK in the GIMP 3 TIFF dialog</a>. Separate+ belongs to older GIMP workflows. <a href="https://github.com/rodlie/cyan">Cyan</a> can convert between ICC profiles as a standalone tool.</p>
        <h2 id="built-in">Built-in filters and export formats</h2>
        <p>GIMP 3 includes <a href="/plugins/wavelet-decompose/">Wavelet Decompose</a> for frequency-based retouching, a <a href="https://docs.gimp.org/3.0/en/gimp-filter-normal-map.html">Normal Map filter</a> under Filters → Generic, and built-in WebP, AVIF and <a href="/plugins/dds/">DDS</a> import and export. For a compressed web image, try WebP and compare quality and size on a small export.</p>
        ${cards(['photogimp', 'batcher', 'gegl-effects'])}`
    },
    {
      path: '/filters/', title: 'GIMP filters and GEGL plug-ins',
      description: 'Find GIMP High Pass, photo effects and filters for high-resolution upscaling.',
      content: `<h2 id="high-pass">High Pass filter</h2><p>Use <strong>Filters → Enhance → High Pass</strong> on a duplicate layer. Adjust the radius to target fine detail and use a contrast blend mode such as Overlay. Reduce layer opacity if edges develop halos.</p>
        <h2>High-resolution upscaling</h2><p>For a high-quality result, compare the output with GIMP’s built-in scaling at the same size. Review the <a href="/guides/upscale-images/">upscaling workflow</a> or the <a href="/ai-plugins/">AI plug-ins</a> for model and platform choices.</p>
        ${cards(['gmic', 'gegl-effects', 'wavelet-decompose'])}`
    }
  ];
}
