# Art Butler 0.1.8 — formerly Base Color Studio

An iPad-first, local/offline-friendly assistant for coloring and rigging preparation. This starts the Parts Studio development roadmap; it does not yet automatically trace lineart.

## What's new
- Two workspaces in one app: Color Studio (existing coloring tools, palettes, gradients, .bcs file compatibility) and Parts Studio.
- Both canvases support two-finger pan, pinch, and rotation, two-finger tap undo, and Fit / reset rotation. Canvas transforms do not alter PNG output. Pencil/mouse edits; fingers navigate.
- Parts Studio imports finished artwork or multiple already separated transparent PNGs at the same original canvas size. Optional aligned lineart reference overlay.
- Manual Bézier cut path: tap to add points, drag when adding to create handles, drag selected anchors or handles to edit, tap near existing edges to insert points, delete/clear. A closed highlighted path extracts a new part without altering the source. Select the original again to cut more pieces; the source is automatically unchecked for batch export after extraction.
- Per-part edge refinement: smoothing, inward gradient darkening and locally colored outward stroke. Choose Painted edge areas (mark/unmark with pencil) or All edges; marks are reversible, and only marked areas are affected. Widths are measured in original canvas pixels. Smoothing can remove very thin features at large settings; start low. Preview is reduced to a maximum 1000px side, so subtle 1–2px adjustments may only be visible in full-resolution exported PNG.
- Select a part with its circle button; the checkbox controls inclusion in Export all. Rename by editing the name or Rename selected. Show other checked parts for a ghosted reference.
- Export selected/all PNGs, same original canvas dimensions and positions. Download individually, or use Share PNGs when the browser supports sharing files. No source art is bundled. All processing is local.
- Parts workspace is session-only at this stage. Export PNGs before refreshing or closing. Undo/redo covers path and effect edits per part, not importing, extracting or deleting layers.

## Try it
1. Open Parts Studio; import one or more transparent original-size PNGs.
2. Select a layer. Choose All edges to test immediately, or leave Painted edge areas and mark only the sections you want treated.
3. Adjust smoothing (1–3px to start), inward darkening (e.g. 8px at 35%), and adaptive stroke (1–3px). Hide pink marks to inspect the preview. Compare with Show original.
4. Use Export selected or Export all. Original art isn't changed.
5. To cut from a finished image, use Cut path, set at least three points, and Extract part. For hidden areas beneath overlaps, continue drawing them manually; extraction cannot recover those pixels.

## Still to come
Automatic editable Bézier trace of all detected lineart including details, automatic highlighted regions and merge/split, vector boundaries integrated into coloring, editable Parts project save, batch presets and performance tuning. Automatic cut detection from a flattened illustration is not implemented yet. The current edge tools do not automatically infer which edges were newly cut; use painted marks to choose.

## Install/update
Extract the ZIP; copy **all** files and the engine folder into the same existing GitHub Pages repository root, replacing previous files. Keep the repository itself and its .git folder. Commit and push; after Pages finishes deploying, relaunch/refresh Safari or the home-screen app. The app should display Art Butler 0.1.8. If the old version remains, close all its windows and reopen after refreshing the hosted URL. Old palette keys and .bcs format retain backwards compatibility.
Use VS Code Live Server for local desktop testing. No server backend or package install required.

## Validation and known limitations
JS syntax checked, edge transform tests in tests/edges.test.js, canvas-based integration checks for import, preview, extraction and original-size exports. A full-resolution 4079×4492 transparent sample was processed locally using its cropped alpha bounds. Physical iPad Safari gesture, memory and Photos-share testing remain pending; browser executable was unavailable in the development environment. Large dense art may take longer or hit device memory limits.
 
# Base Color Studio 0.1.7

Adds named locally saved palettes (new, copy, rename, delete, switch), and a native system color picker inside the custom disc. Use its color sampling control if offered by iPadOS; webpage cannot directly sample outside its own canvas. Existing swatches migrate to General. Opening a project imports its palette separately. All previous tools retained. Host all files at repository root; refresh after deployment.

# Base Color Studio 0.1.5.3

Import images supports multiple PNG/JPEG files; select the active image in Pages. Each page retains its edits and undo history in the current session. Save each page as a .bcs project before closing; export each separately. All detected regions are fillable, including the background, which remains transparent until painted. Older projects retain their old region maps; recalculating removes old locks but clears coloring. Silhouette inset removed because it depends on a locked background. Serve over HTTP or HTTPS; GitHub Pages supports installation.

## 0.1.6.1
Smooth gradient interpolation (toggle per gradient) and deterministic dithering. Export page or Export all prepares full-resolution transparent PNGs for the iOS share sheet; select Save Images if offered. Uncolored pages skipped. Individual downloads and image previews are fallback options. Photos permissions and transparency preservation need device testing.

## 0.1.6.1
Independent persistent gradient start/end colors, simplified stop controls, two-finger tap undo, resizable persistent side panels and browser zoom suppression. Existing opacity values in saved gradients are retained. Physical iPad gesture testing is pending.

## 0.1.6.1
Correction brush (B) and eraser (R) edit the color layer independently of region detection. Strokes are replayed over fills and gradients, retained per page and in .bcs projects, and included in PNG export. Undo/redo works per stroke. Recalculating regions clears corrections as well. Fixed-size round brush in image pixels.

0.1.6.1: Custom HSV disc picker for fill and gradient colors; rounded previews; frame-coalesced correction redraws.
