# Art Butler 0.1.9 — Smart Parts

The new tracing mode proposes **likely part boundaries**, not every line in the drawing. It uses local dark-line ridges, gap closure, major connected regions and size-based detail suppression. It does not semantically understand anatomy, hair or objects. All tracing runs on-device.

## Workflow
1. Open Parts Studio and import the original finished art. Prefer transparent PNG; border-connected near-white background is optionally excluded on opaque images. Optionally import a matching lineart reference.
2. Tap **Suggest part boundaries**. Each candidate is highlighted in a translucent color. Lines are shared cubic Bézier curves, not redrawn onto the illustration.
3. **Select parts** lets you tap one or several candidates. **Merge selected** gives them one mask; **Unmerge** restores original regions. Merge removes the boundary from the displayed graph, without destroying the underlying geometry.
4. **Edit curves**: tap a boundary, tap/drag a point to move it, drag the white control handles, insert a point using Add point then tap the selected curve, or delete points. Corner / Smooth point changes handles. Junction endpoints are shared and cannot be deleted. Undo/redo supports tracing and edits.
5. **Extract selected parts** or **Extract all suggested parts** creates separate transparent layers using full-canvas Bézier clips. The source remains intact, but is unchecked for batch export. Select an extracted layer, refine its edges, then export all checked parts as full-size PNGs.
6. For a new cut not proposed by the tracer, use the existing manual Cut path. Adding a new dividing seam to the shared region graph is not implemented yet.

### Settings
Higher Ink contrast = fewer faint lines. Higher Minimum part % = fewer small detail regions (small disconnected silhouettes remain separately selectable). Close gaps and Curve simplification affect detection and curve precision. These are analysis-space settings, not original-pixel widths. Adjust and run Suggest again; this replaces prior edits. The default is deliberately conservative (32 contrast, 1.5% minimum).
The tracing analysis uses up to 1600 pixels on the long side; the editable vectors use original canvas coordinates and the exported PNGs retain original resolution. Very thin features may need manual correction. The original pixels are used in extraction; no hidden/occluded art is synthesized. The workspace remains session-only. Layer creation itself is not undoable.

## Update
Extract the ZIP and replace all app files inside your **existing Art Butler GitHub repository**, including the engine folder and trace-ui.js. Do not replace or remove .git. Commit and push. Once GitHub Pages deploys, refresh/reopen Safari. The top bar should show 0.1.9. Color Studio behavior remains unchanged; editable vector coloring boundaries are planned, not yet integrated.

## Validation
JS syntax, edge regression tests, synthetic smart segmentation and random boundary topology, Canvas Path2D masks/merging and full-size coordinate mapping tested. A user-provided 4079×4492 transparent sample was analyzed at reduced resolution; conservative settings grouped the two main disconnected shapes and kept one detached fragment. Full UI interaction on physical iPad/Safari remains untested. Tests/trace-ui.test.js optionally uses @napi-rs/canvas for Node validation; the web app requires no dependencies.

---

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

## 0.1.8 roadmap (historical)
The current edge tools do not automatically infer which edges were newly cut; use painted marks to choose.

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
