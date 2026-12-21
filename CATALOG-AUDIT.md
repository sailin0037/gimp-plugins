# Catalog source audit

Reviewed 2026-12-21 against upstream READMEs, release assets and installation documentation. This was a documentation review. Compatibility claims reflect published requirements or explicitly attributed maintainer reports.

| Listing | Audit finding |
| --- | --- |
| [G’MIC-Qt](https://gmic.eu/download.html) | Qt plug-in and core licenses are listed separately. macOS builds come from community packagers. |
| [GEGL Effects](https://github.com/LinuxBeaver/Gimp_Layer_Effects_Text_Styler_Plugin_GEGL_Effects) | Install the matching companion operations. GIMP 2.10 and 3 have different menu instructions. |
| [Resynthesizer](https://github.com/bootchk/resynthesizer) | GIMP 3 uses v3.0.1. The project documents Linux and macOS and says that its Windows build is untested. |
| [BIMP](https://github.com/alessandrofrancesconi/gimp-plugin-bimp/releases/tag/v2.6) | The Windows and macOS assets belong to the GIMP 2-era release. Linux uses the GIMP 2 development libraries. |
| [PhotoGIMP](https://github.com/Diolinux/PhotoGIMP/releases/tag/3.1) | The release requires GIMP 3.0 or later. The Linux package has a separate installer. |
| [OpenVINO AI Plugins](https://github.com/intel/openvino-ai-plugins-gimp/releases/tag/3.3.0) | Release 3.3.0 requires Python 3.10 and OpenVINO 2026.2 or later. The Linux README specifies Ubuntu 24.04 and excludes Flatpak. |
| [Ofnuts Tools](https://sourceforge.net/projects/gimp3-tools/files/) | The author keeps the GIMP 3 ports separate from the original GIMP 2 archive. Check individual tools. |
| [Wavelet Decompose](https://docs.gimp.org/3.0/en/plug-in-wavelet-decompose.html) | Bundled under Filters → Enhance. |
| [Export Layers](https://github.com/kamilburda/gimp-export-layers/releases/tag/4.1) | Legacy GIMP 2.8 and 2.10 package. The author directs GIMP 3 users to Batcher. |
| [GIMP Lensfun](https://seebk.github.io/GIMP-Lensfun/) | The author gives the menu location and Lensfun database requirement. Current GIMP 3 compatibility remains unverified. |
| [Akkana’s plug-ins](https://github.com/akkana/gimp-plugins) | GIMP 2 and 3 files are separate. The README grants GPL v2 or later. |
| [FX Foundry](https://gimpfx-foundry.sourceforge.net/) | The published pack targets GIMP 2.6. Compatibility of individual scripts with newer GIMP remains unverified. |
| [Liquid Rescale](https://liquidrescale.wikidot.com/en:download-page-sources) | The build needs compatible GIMP headers and liblqr. Follow the requirements for the selected release. |
| [Save for Web](https://github.com/auris/gimp-save-for-web) | Uses GIMP 2 development files. The manual install copies src/webexport. |
| [GIMP Paint Studio](https://www.ramonmiranda.com/pinceles-recursos/) | Legacy resource pack. Compatibility of individual brushes is separate from compatibility of the full profile or tool presets. |
| [Batcher](https://kamilburda.github.io/batcher/docs/installation/) | GIMP 3.2 requires Batcher 1.2.2 or later. Windows needs the corrected GIMP 3.0.0-1 package or newer. |
| [PhotoFlow integration](https://github.com/aferrero2707/PhFGimp) | Uses the older GIMP development API and needs PhotoFlow separately. The repository identifies the license as AGPL v3. |
| [Elsamuko](https://github.com/elsamuko/gimp-elsamuko) | The README specifies the GIMP 2.10 scripts folder and lists each effect’s menu location. |
| [DDS](https://www.gimp.org/release-notes/gimp-3.2.html) | Bundled DDS support dates to 2.10.10. BC7 export arrived in GIMP 3.2. |
| [David’s Batch Processor](https://sources.debian.org/src/gimp-plugin-registry/9.20200928/DBP/) | Debian Sources preserves the legacy code. The author’s original host failed DNS resolution. |
| [GIMP Animation Package](https://download.gimp.org/gimp/plug-ins/v2.6/gap/) | The GIMP project archives GAP 2.6.0 source. Modern compatibility remains unverified. |
| [MathMap](https://github.com/schani/mathmap) | The author maintains the source repository. Current GIMP compatibility remains unverified. |
| [Refocus-it](https://refocus-it.sourceforge.net/) | Lukas Kunc’s upstream page documents release 2.0.0 for GIMP 2.0. The corrected SourceForge archive uses refocus-it. |
| [Pandora](https://shallowsky.com/software/pandora/) | The GIMP 3 Python port uses Filters → Combine → Pandora panorama. The old Script-Fu file has separate installation instructions. |
| [Smart Objects](https://github.com/hexsian/smart-objects-gimp3.2) | Requires LinkLayer in GIMP 3.2. The optional Filter Mask setup includes two GEGL operations and a separate optional Python guard. |
| [Puppet Warp](https://github.com/hexsian/puppet-warp-gimp/releases/tag/v.1.4.1) | The release ships installers for Linux x86_64 and Windows x64. The GIMP 3.3 result is attributed to the author. |
| [Mesh Warp](https://github.com/hexsian/gimp-mesh-warp) | Uses GIMP 3.2 for editable effects. macOS has an untested build procedure and its own documented GEGL path. |
| [OpenFill](https://github.com/beckettharriman/openfill/releases/tag/v2.0.0-beta.9) | The GIMP release is beta.9. The repository’s latest release for PhotoCraft is a separate package. |
| [GIMP Upscale](https://github.com/Nenotriple/gimp_upscale) | Version-specific folders, a Vulkan-compatible GPU and the bundled Real-ESRGAN runtime are required. |
| [Pixel Art Scalers](https://github.com/bbbbbr/gimp-plugin-pixel-art-scalers) | Windows and Linux binaries target GIMP 2. The macOS documentation describes a source build. |
| [Tilemap GB](https://github.com/bbbbbr/gimp-tilemap-gb) | The Linux plug-in ZIP is distinct from the standalone converter downloads. The README links the Windows GIMP build. |
| [GIMP-ML](https://github.com/kritiksoman/GIMP-ML) | The macOS disk image requires macOS 13 or later and a separate Python 3.10+ install. The tools call a configured provider. |
| [Stroke Arrows](https://github.com/Scallact/gimp-stroke-arrows) | The inner pl_stroke_arrows folder goes under plug-ins. Upstream gives both the Edit menu and Paths dock commands. |

For future changes, check the install layout and menu against the source for the advertised release. Keep the host application, operating system, release ZIP and version requirements together when recording evidence. Leave claims unverified when the source does not establish them.
