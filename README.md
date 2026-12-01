# Integration Lab 4.0 · SAP BTP Implementation Casebook

An independent educational website focusing on SAP Integration Suite and Cloud Integration (CPI). Built with plain HTML, CSS and JavaScript. No framework, backend, API keys, CDN, npm installation or build process required.

## V4 implementation casebook

All 39 topics include a new practical business scenario, prerequisites, sample input and expected output, four detailed implementation stages with state snapshots, failure/recovery guidance, and acceptance tests. Play or step through each scripted walkthrough; download input/output fixtures or a Markdown runbook. Case review checkboxes are stored locally and separate from original quiz mastery. Search indexes case content. All prior V3 arcade, simulation, advisor, posters and local runner files remain. These are authored educational walkthroughs, not live SAP executions; exact adapter configuration, entitlement, API fields, WSDLs and service availability must be verified in the target landscape.

## Run locally

Extract the entire ZIP, then open `index.html` in a browser. If the browser restricts local-file behavior, run `python -m http.server 8000` in the extracted folder and visit `http://localhost:8000`. All assets are relative. Browser local storage retains progress and theme where available.

## GitHub Pages deployment

1. Create a repository on GitHub (public if you want a public website and your plan requires it).
2. Upload **all files and folders inside the ZIP** into the repository root, including `assets/` and `.nojekyll`. Preserve the directory hierarchy.
3. Open **Settings → Pages**.
4. Under Build and deployment, select **Deploy from a branch**, choose `main` and `/ (root)`, then Save.
5. Open the published Pages URL after GitHub finishes deployment. Hash routing works on project repositories, so no rewrites are needed.

Using Git from the extracted folder:

```bash
git init
git add .
git commit -m "Publish Integration Lab"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

Replace the placeholder repository with your own. Follow GitHub authentication requirements. Do not commit customer payloads, credentials, private keys or real production endpoints.

## What is included

- 7 learning paths, 39 topics, 78 technical lessons and 78 printable revision posters.
- 39 practical exercises with acceptance evidence, 39 knowledge checks, 11 technical recipes.
- 8 browser simulations with 38 scenario options, animated processing stages, state dashboards, logs and input/output inspectors.
- Transformation Arcade: six randomized Groovy missions, five graphical mapping missions, four routing scenarios, eight iFlow builder scenarios, and a twelve-question architecture advisor. Searchable poster library and local progress export.
- Responsive dark/light themes, reduced-motion support and relative links.

## Content boundaries

All simulations are deterministic educational models, not live SAP runtimes. Payloads, status codes, identifiers and timings are illustrative. Validate actual tenant entitlements, adapter settings, released API contracts, WSDLs, business validation, security requirements and supported runtime behavior using official SAP documentation. The original PNG posters are retained as revision references; the website adds practical exercises, recipes, quizzes and simulations rather than redesigning all 78 image files. No affiliation with SAP is implied.

## Edit the site

- `index.html`: page shell
- `style.css`: responsive visual design
- `app.js`: client-side routing, components, simulations and learning tools
- `data.js`: curriculum and quiz data
- `recipes.js`: technical examples
- `assets/posters/`: original visual references

## Verification

JavaScript syntax checked. Browser DOM tests exercised all 39 topics, 38 simulation options, progress interaction, JSON mapping validation, flow-builder solution, search and main routes, and checked home layout at a mobile viewport. Test environment blocked normal URL navigation, so browser testing used inline-loaded HTML/CSS/JS; poster file paths and archive integrity were checked separately. Not deployed to GitHub or tested against a live SAP tenant.

## New in Studio 3.0

- **Groovy Studio:** three-column input/script/output editors, editable headers and properties, six mission contracts, randomized sample data, hint and scoring. Browser execution supports a deliberately restricted subset, not arbitrary Groovy. It parses expressions without JavaScript eval. Unsupported syntax reports an error. It uses JS numeric semantics and does not emulate SAP libraries.
- **Mapping Arena:** drag a field from source to target or click source then target. Live JSON previews, animated SVG connections, seven transformation choices and custom target paths. Arrays are treated as whole values; no array context/queue or full SAP graphical mapping semantics.
- **Router Challenge:** four generated scenarios, two ordered conditions, default route, trace, branch counters, threshold/boundary cases and randomized batches.
- **iFlow Builder:** eight reference scenarios with shuffled toolboxes, distractors, reorder buttons and drag-and-drop, sequential dependency checks and animated feedback. A reference sequence is not the only valid real-world solution.
- **Design Advisor:** twelve constraints, four starter cases, generated topology, control recommendations, conflict warnings, recovery quiz and exportable Markdown design brief. Heuristic advice, not certified architecture.
- **Sound:** click the speaker in the top bar to opt in to synthesized progress, success and failure tones. Sound defaults off and preference is saved locally where storage is permitted.

### Optional local JVM Groovy mode

GitHub Pages is static. The default browser mode works offline and has no server calls. To use arbitrary **trusted** Groovy syntax locally, install a supported Java JDK, Apache Groovy (the `groovy` command must be on PATH), and Python 3. From the extracted site folder run:

```bash
python local-runner/server.py --trust-local-scripts
```

Open `http://127.0.0.1:8765/#playground`, then select **Local Groovy JVM** in Groovy Studio. The runner binds to loopback only, rejects foreign origins, runs one script at a time, and has a 15-second subprocess timeout. **It is not a security sandbox.** Trusted scripts execute with your operating-system permissions and may access files, network or processes. Do not run untrusted scripts, expose the runner to a network, or deploy it as a public service. Stop it with Ctrl+C when finished. The `Message` class is a minimal mock, not the SAP CPI class implementation; messageLogFactory, SecureStoreService and other tenant APIs are not included. The local JVM runner is optional and was not runtime-tested because Groovy was unavailable in the build environment.

### Build verification

Browser checks used inline-loaded source because the test environment blocks local URL navigation. All six reference Groovy missions, five mapping missions, an actual drag-and-drop operation, four router missions, eight builder missions, four advisor presets, the synchronous/outage warning and a sound-enabled payment simulation were exercised. Browser navigation and local JVM execution must be verified on your own machine. No live SAP tenant or GitHub deployment was tested.
