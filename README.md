# Art Butler 0.1.13.1 — Seam-free adaptive stroke

Adaptive stroke now behaves as a color-matched backing layer behind the refined artwork. It extends inward across the partially transparent edge as well as outward by the requested width. The engine uses source-over alpha compositing, rather than replacing only exterior pixels, to prevent a translucent seam between art and stroke. It uses nearby surviving solid pixels for the backing color when needed, retains local hue and darkening, and does not change the fully opaque foreground. Only the outermost stroke edge is antialiased. The marked-area mask, original-size export, preview and saved project format are unchanged. The overlap width is automatic; there is no new control.

Regression tests reproduce the old transparency leak on soft edges, verify both sides of the boundary are backed, check compositing and mask behavior, and test combined trim, smoothing, defringe, darkening and stroke on a rotated synthetic shape. Actual iPad behavior still needs verification. Start with trim and defringe set to zero and test the stroke alone. Existing projects remain compatible; save a backup before upgrading.

---

# Art Butler 0.1.13 — Edge trim & standalone Divider Pen

- **Edge trim** is an inward silhouette trim, in original canvas pixels (0–40; 0 disables it). It removes the outer pixels before smoothing, defringe, inward darkening and adaptive stroke. Stroke samples the surviving pixels rather than the discarded rim. Start with 2–4 px and disable stroke while judging the trim, then add stroke as needed. High trim values can remove fine hair tips or other narrow shapes. On smaller previews, subpixel widths are approximated; original-size export uses full resolution.
- Trim works on All edges or Painted edge areas, with the existing mark brush and eraser. It is non-destructive, adjustable with the usual debounced live preview, undoable, and saved per part. Copy settings and Reset edge effects also include trim.
- **Show marks** is now a pink on/off button directly beside the marking controls. Turning it off hides only the pink overlay; the mask and effects remain active. Show original is separate and bypasses the effects for comparison.
- **Divider Pen** works immediately after importing artwork, without Suggest part boundaries. Tap to start and place anchors; tap-drag for Bézier handles. Open paths persist, but only enclosed faces become extractable parts. Tap the start, an existing point, or connect/cross existing lines; shared intersections are generated. Finish line ends the current chain without deleting it. You can run Suggest part boundaries later to combine manual geometry with automatic suggestions; this can rebuild grouping, so use Undo if needed.
- The separate legacy Cut path controls have been removed. Saved legacy cut paths are converted into the vector network when you first activate Divider Pen on that part. Existing art, marks, vectors and settings remain stored in the same .abparts format. Projects from older versions default to trim 0. Save a backup before upgrading; undo history is session-only.
- Manual shapes select geometrically enclosed pixels, including opaque background if it is part of your source image. They do not synthesize hidden art. Extract selected parts or Extract all parts creates full-size transparent PNG layers at their original positions.
- Color Studio is unchanged apart from the version/cache update. The vector-coloring integration is still planned.

## Update and verification
Save your .abparts project, replace files in your existing GitHub repository (keep .git), commit/push, then reopen once GitHub Pages has deployed. The top bar should say 0.1.13. Open your saved project.

Node tests cover trim before stroke, local color extension, selected-only trimming, fractional widths, fully eroded thin pieces, open and closed standalone geometry, splits, combining with auto trace, legacy cut path conversion, project format and existing regressions. Actual iPad Safari/Apple Pencil behavior and your own artwork still need testing.

---

# Art Butler 0.1.12 — Clean edge colors & simpler tools

- Removed the redundant View button. Toggle any active editing tool off to navigate; finger pan/pinch/rotate still works. The original manual Cut path is available under the collapsed Manual cutout (legacy) section.
- Mark brush and Mark eraser replace Mark area and Unmark, with the same pink exclusive toggles, reversible marks and live preview after a stroke. Clear all marks removes only the effect mask.
- **Defringe width** (original image pixels) sets the inner band to treat; **Defringe strength** blends the correction. Width 0 disables it. The engine finds nearby solid pixels within the part and samples along a short inward ray, favoring the darker local pencil color over a bright fringe. Existing darker colors and alpha coverage are preserved. The adaptive stroke uses these corrected colors before extending them. The original image remains unchanged.
- Start with width 3–6px, strength 100%, and disable adaptive stroke while checking the result. Increase width only if the pale pixels remain. Use Painted edge areas to protect intentional highlights. Show original and a dark background help compare. Original size preview and PNG exports use full resolution; smaller previews approximate widths.
- Small/narrow parts without a nearby reliable interior sample may retain some fringe. Intentional bright rim lighting may also be softened; reduce strength, width, or mark a smaller area. The tool cannot distinguish artistic highlights perfectly. No flat black outline is imposed.
- Existing .abparts files are compatible: older projects load Defringe width 0 and strength 100% as defaults and retain artwork, vectors, marks and previous settings. Save the current project before updating, and keep that backup. New refinement settings save with the project. Color Studio unchanged.
- Update by replacing app files in the same GitHub repository (keep .git), commit/push and refresh after deployment. Top bar should read 0.1.12.

## Validation
Synthetic edge tests include fully opaque and partially transparent bright rims, independently colored contours, adaptive stroke, strength, masks, preservation of dark lines/interior, reduced preview and no-op. Existing vector and project tests retained. Real iPad/Safari visuals and performance remain to be verified.

---

# Art Butler 0.1.11 — Connected vector pen & editable Parts projects

## Parts Studio
- **Divider pen** replaces the freehand divider gesture. Tap an empty space or existing anchor to start. Tap a second point to create a straight segment, or press and drag to create symmetric Bézier handles. Each segment is committed on release and can be edited later.
- Continue placing points. Connecting to an existing point or curve ends the current pen chain; tap Finish line (or toggle the tool off) to end a chain without closing it. The unfinished lines remain in the network. Tap the starting anchor to close a loop. There is no need to select a region first.
- Crossings are automatically intersected with shared vertices, including a loop crossing multiple parts. A closed face inside the artwork becomes a highlighted part; an open line that does not enclose a face remains a visible vector without creating a part. Existing transparent holes/background aren't turned into artwork.
- **Edit curves**: taps insert exact anchors, double taps remove editable anchors, drag anchors/handles. Drag one anchor onto an anchor on a different visible path to weld them into a shared point on release. Degree-two ordinary joins become editable interior anchors. Protected intersection junctions remain protected from the point eraser.
- Coincident and tangent contacts are approximated numerically; exact and simple overlapping segments are deduplicated. Extremely close, complex tangencies or near-coincident curves may need manual correction/undo. Group boundaries touched by a new segment are dissolved into the vector network; Undo restores their pre-edit grouping. The merge brush and selection/extraction remain available.
- **Save project** downloads a portable editable .abparts file containing all original image bytes, layer names, inclusion flags, vector graph (including open lines), manual cut paths, refinement settings/marks, reference image and current view. **Open project** restores that workspace. Undo/redo history is not saved. Save before refreshing, updating or closing; this is manual, not automatic backup. Original PNG exports still work as before.
- The old 0.1.10.1 Parts Studio had no editable save. Do NOT refresh an unsaved old session until you export existing PNGs or recover the project. On desktop, see RECOVER_OPEN_OLD_SESSION.txt for a local recovery command while the old tab remains open. The old session cannot be recovered if already reloaded/closed. Test the recovered file in the updated app before closing the original.

## Update
Extract the ZIP into the existing GitHub repository, keeping .git. Commit/push, refresh after Pages deploys. The version should read 0.1.11. Save editable projects to Files before each future update. Color Studio behavior is unchanged; its existing .bcs save/open is separate.

## Tests
Synthetic Canvas geometry tests cover open curves, interior closed loops, straight and cubic loops across multiple regions, coincidence deduplication, endpoint welding, prior point tools, merges, masks and edge effects. Binary project codec round-trip checked. Physical iPad Safari/Pencil, large real artwork and actual file-picker/download integration are not verified. Automatic tracing itself is unchanged.

---

# Art Butler 0.1.10.1 — Direct divider and merge gestures

- **Edit curves:** tap a visible boundary to insert an exact Bézier anchor, drag anchors/handles, double-tap an anchor to delete it. Shared junctions and minimum point counts are protected.
- **Divider pencil:** tap to add points, double-tap an existing point to remove it, or draw a freehand line from one boundary to another. The stroke automatically finds its target region and creates a smooth editable dividing curve; no part selection or Apply button. It stays active for the next cut.
- **Point eraser:** rub over anchors to remove them. The radius is in screen pixels.
- **Merge parts:** tap to activate, scrub across the desired highlighted regions, lift the Pencil to join them. Each scrub is one undo action. The tool stays active until tapped again or another tool is selected. Select parts is retained for extraction and unmerge, not required for cut or merge.
- Tool modes are mutually exclusive, pink only when active, and tap again to turn off. Fingers still navigate (including two-finger tap undo); Pencil/mouse edit.
- Freehand cut processes one valid crossing per stroke, choosing the longest valid region crossing, with both ends attached to the same outer ring. It can split previously merged regions, but dissolves their internal boundaries in the resulting graph; Undo restores them, not Unmerge. Self-crossing strokes, cuts through holes and strokes without two suitable attachments are rejected without modifying the trace. Smooth curves are validated against the part and fall back to less smoothing if necessary.
- Full-resolution source previews and existing edge tools retained. No changes to Color Studio functionality.

## Future Color Studio vector workflow
Color using normal bucket/gradient tools first, then show/edit the vector boundaries to correct the existing colors without refilling. Keep source color assignments and regenerate masks automatically after changes. Aim for live affected-region preview while dragging; if performance suffers, update the full-resolution output on release or Apply. This is planned, not implemented here.

## Install/update
Replace the existing app files in the same repository, preserving .git. Commit/push as usual. Refresh after GitHub Pages deployment; the top bar should show 0.1.10.1. Parts Studio remains session-only: export before closing.

## Validation
Node tests cover geometry, exact insertion, protected erasing, freehand divider and merge gestures, one history entry per operation, merged-region splitting and previous edge regressions. Physical iPad/browser gesture and performance testing remain pending (local Chromium binary unavailable).

---

# Art Butler 0.1.10 — Point tools and new dividing curves

## What's new
- **Point pencil:** in Parts Studio, choose Edit curves, then Point pencil. Tap along any visible boundary repeatedly; inserted Bézier nodes preserve the original curve exactly. No need to select a path first or toggle the tool again.
- **Point eraser:** choose Point eraser, then scrub along any visible boundary. Its screen-space radius is adjustable. It removes the nodes, not any artwork pixels; shared junctions and the minimum number of nodes are protected. One stroke is one undo action. Removing nodes may change the curve geometry.
- **Move points:** return to ordinary anchor and handle editing when needed.
- **New dividing curve:** first select exactly one unmerged candidate in Select parts. Tap New dividing curve, then tap its outer boundary, optionally tap intermediate points inside, and tap the same outer boundary to finish. The new line initially uses straight Bézier segments; edit its anchors/handles and Smooth point to round it. The shared boundary graph is updated on both sides; selection and extraction now treat the two resulting regions separately. Existing curves are preserved (split at the attachment points). Remove last point or Cancel divider before finishing. Undo reverses the completed split.
- Supports simple non-self-crossing cuts inside one unmerged region, with both endpoints on the same outer ring. It can preserve holes on either side but cannot cut through a hole or cross several regions in one action. For merged parts, unmerge first.
- **Crisper workspace:** active source art and imported reference display directly from original-resolution image bitmaps instead of the previous 1000px thumbnails. Only the active original and reference are retained at full size. The workspace uses display pixel density up to 3x with an 8MP backing-canvas limit. Other layers in ghosted composite view still use thumbnails for memory.
- Edge preview quality: High (default, up to 2000px long side), Fast (1000px), or Original size (slower and more memory-intensive). The Show original toggle always shows the full-resolution source. The final exported PNGs have always retained original size and placement.
- Automatic tracing still analyzes up to 1600px long side; the higher-resolution display improves visibility, not the accuracy of automatic segmentation. Color Studio remains unchanged.

## Update
Extract the ZIP into your existing Art Butler GitHub Pages repository, replacing app files and preserving .git. Include the new trace-cut.js file. Commit, push and reopen the app after Pages deploys. The top bar should say 0.1.10.

## Testing
All JavaScript parsed successfully. Automated tests cover exact cubic point insertion, eraser sweeps and protected endpoints, one undo snapshot per stroke, split topology and shared-edge updates, preservation of holes and coverage, mask extraction and previous edge effects. No physical iPad or live browser test; local Chromium executable is unavailable. Full-resolution previews may use considerable memory on older devices. The Parts workspace is still session-only.

---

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
