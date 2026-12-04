# Figma plans vs. token export and code linking

Researched 2026-12-03 for [issues/01-figma-plan-capabilities.md](../issues/01-figma-plan-capabilities.md).

## สรุปสั้นๆ (Thai)

- **Variables REST API (อ่าน+เขียน) ใช้ได้แค่ Enterprise** อ่านได้ทุกคนที่เป็นสมาชิก org (ไม่ใช่ guest) เขียนต้อง Full seat
- **Code Connect ใช้ได้ตั้งแต่ Professional** (ต้อง Dev หรือ Full seat) แต่ Professional ได้แค่ 1 library + 1 framework ที่ active ส่วน Organization/Enterprise ได้หลายอัน ถ้าจะทำทั้ง React และ React Native ต้องเช็กให้ดีว่าโดนนับเป็น 2 framework ไหม (docs ไม่ได้บอก)
- React/React Native ใช้ได้: ทาง CLI ตอนนี้แนะนำ "template files" ที่ไม่ผูก framework ส่วน React parser แบบเก่า (รองรับ RN ด้วย) เลิกพัฒนาแล้ว
- **ทางที่ไม่ผูกแพลน:** Figma เองมี export/import variables เป็น JSON ในตัวแล้ว (Professional ขึ้นไป) โดย import ใช้ DTCG แน่ๆ แต่ export docs ไม่ได้ยืนยันว่าเป็น DTCG / plugin TokensBrücke (MIT, ฟรี) export เป็น DTCG 2025.10 และ push ขึ้น GitHub/GitLab ได้ / Tokens Studio: sync Git แบบไฟล์เดียวใช้ฟรีได้ แต่ multi-file, branch, themes ต้องเสียเงิน (Team €39/เดือน)
- **Style Dictionary v4+ อ่าน DTCG ได้เลย** (ล่าสุด v5.8.0) แต่ยังไม่รองรับ DTCG 2025.10 ครบ ถ้าใช้ Tokens Studio ต้องเสียบ `@tokens-studio/sd-transforms` (v2 ต้องใช้กับ SD v5)

## 1. Variables REST API

Source: https://developers.figma.com/docs/rest-api/variables/

| | GET (local + published variables) | POST (create/update/delete) |
|---|---|---|
| Plan | Enterprise | Enterprise |
| Account | Any organization member | Full seats, admins |
| File permission | View | Edit |
| OAuth / PAT scope | `file_variables:read` | `file_variables:write` |

- Verbatim: "To use this API, you must have a Full seat in an Enterprise org; guests cannot use the API."
- The plan comparison table on the help center has a "REST API for variables" row ticked only for Enterprise: https://help.figma.com/hc/en-us/articles/360040328273
- Variables changed through POST must still be published before other files can use them.
- Figma's own sample sync repo (https://github.com/figma/variables-github-action-example) does Figma <-> code sync through GitHub Actions on top of this API. Its README says the JSON follows the "draft W3C spec for Design Tokens", with deviations listed in `src/token_types.ts`, and it writes one file per collection and mode. The README does not mention Style Dictionary. Enterprise only.

**Practical meaning:** on Professional or Organization there is no REST way to pull variables. You need a plugin, the built-in export, or the Plugin API.

## 2. Code Connect

Sources:
- Help center: https://help.figma.com/hc/en-us/articles/23920389749655
- Dev docs: https://developers.figma.com/docs/code-connect/
- Plan table: https://help.figma.com/hc/en-us/articles/360040328273

### Plan and seat

- Help center "Who can use this feature": "Professional, Education, Organization, Government, and Enterprise plans" and "Requires a Full or Dev seat". The dev docs say the same thing, and the plan table ticks Code Connect for Professional, Organization and Enterprise. Starter gets nothing.
- **Professional limit:** "Professional plans can have one active library and one active framework." The first library and framework you publish become active. Connections for other libraries or frameworks are kept, but they get a "Deactivated" badge and the MCP server does not return them. A team admin can switch the active pair (Admin -> Settings -> Resources -> Code Connect).
- Organization and Enterprise: multiple libraries and frameworks.
- Figma for Government: CLI only.

### Caveat: older material and forum reports disagree

- Older pricing material (2024) said Professional got Code Connect only "for UI Kits", and a Figma staff forum reply once said custom mappings were Org/Enterprise only. The current help center and dev docs both say Professional is supported (with the 1+1 limit), so treat the old claim as superseded.
- Forum thread from Oct 2026 (https://forum.figma.com/ask-the-community-7/code-connect-on-the-professional-plan-docs-say-it-s-supported-but-there-s-no-code-connect-token-scope-and-mappings-are-rejected-59258): a Professional Dev-seat user could not find a Code Connect PAT scope for `figma connect publish`, and MCP `send_code_connect_mappings` was rejected. The answer marked as the solution (relayed from Figma's Technical Quality team): "On the Professional plan, creating Code Connect connections with MCP is not supported at this time." You can still create connections through the UI or the CLI, and MCP can read them. The missing PAT scope went to a support ticket, with no public resolution.

### UI vs CLI

- **Code Connect UI:** runs inside Figma and is language-agnostic, with a GitHub integration. One design component can map to several code implementations. Per the help center, UI-made connections show only the file and component name in Dev Mode Inspect, not a code snippet.
- **Code Connect CLI** (`@figma/code-connect`, npm latest 2.1.1, 2026-11-23): shows real code snippets in Dev Mode.
  - Template files (`.figma.ts` / `.figma.js`) are "now the only actively maintained way of using Code Connect". They are framework-agnostic, and you set `label` / `language` in `figma.config.json` (example: `"label": "React", "language": "jsx"`). Source: https://developers.figma.com/docs/code-connect/template-files/
  - The legacy framework parsers (React, HTML/Web Components/Angular/Vue, SwiftUI, Compose, Storybook) "will no longer receive updates or support".

### React / React Native

- The legacy React guide explicitly covers React Native: "connect your React (or React Native) components". Source: https://developers.figma.com/docs/code-connect/react/
- The template-files page does not mention React Native by name. Because template files are framework-agnostic, RN should work as a label with `jsx`/`tsx` snippets, but I'm inferring that; the docs don't say it.
- **Open question for Professional:** the docs don't define "framework". If React web and React Native count as two frameworks, a Professional team can only keep one active. Not verified.

## 3. Plan-independent routes

### 3a. Built-in variable import/export (native Figma)

Source: https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables

- Available on "Professional, Education, Organization, Government, and Enterprise plans".
- **Import:** the JSON must "follow the Design Tokens Community Group (DTCG) format". You import one file per mode. Type limits:
  - Color: sRGB/HSL only.
  - Dimension: px only, imported as Number.
  - fontFamily: a single name, imported as String.
  - Duration: seconds only, imported as Number.
  - String is accepted even though it isn't an official DTCG type.
- **Export:** right-click a mode -> "Export mode", or right-click a collection -> "Export modes". The article does **not** say the export is DTCG, which types it covers, or how files are split.
- Background: Figma announced native DTCG import/export at Schema 2025 and rolled it out from late Nov to Dec 2025 (forum: https://forum.figma.com/ask-the-community-7/native-variable-export-feature-47831). Forum users reported the early export dropped `description`. I didn't verify that.
- It's manual: a person clicks export, so there's no automatic sync to Git.

### 3b. Plugin API (any plan)

- Plugins read variables through `figma.variables.*`. The only plan restriction the docs mention is that extended collections are Enterprise-only. Source: https://developers.figma.com/docs/plugins/working-with-variables/
- This is why the token plugins below work on any plan.

### 3c. Tokens Studio for Figma

Sources:
- Pricing: https://tokens.studio/pricing
- GitHub sync: https://docs.tokens.studio/token-storage/remote/sync-git-github
- Remote storage: https://docs.tokens.studio/token-storage/remote
- Token format: https://docs.tokens.studio/manage-settings/token-format

**Sync providers:** GitHub, GitLab, Bitbucket, Azure DevOps, JSONBin, URL, Supernova, Tokens Studio Platform, and Generic Versioned Storage.

**Free vs paid:**
- **Single-file Git sync works on the free plugin.** The GitHub doc says single-file storage "might work for you if: You are using the free version of Tokens Studio."
- **Multi-file (folder) sync is "a pro feature".** Team members without a paid plan get read-only access to folder storage. Branch switching and Themes are also marked Pro.
- The pricing page puts "direct Git-sync, multi-dimensional theming in Figma, on-canvas documentation" under paid plugin features. That reads as if all Git sync is paid, which conflicts with the free single-file note in the docs. Unverified which is current; test it in the plugin.
- Plans: Team €39/mo per editor (billed annually; it absorbed the old Starter Plus/Pro/Essential tiers), Organization €499/mo. The free tier "Does not include Pro in Tokens Studio for Figma."

**Format:**
- Setting: "Legacy" (`value`/`type`, the default per the docs) or "W3C DTCG" (`$value`/`$type`/`$description`).
- The plugin converts existing files for you. With Git sync it pushes the converted files to a new branch.
- The docs don't say which DTCG version they follow. Some DTCG types aren't supported yet ("we will support in future releases").
- Tokens Studio-only features (math expressions, composition tokens, `$themes.json`) are not plain DTCG.

**Style Dictionary:** not plug-and-play. You need `@tokens-studio/sd-transforms`, which:
- converts Tokens Studio types to DTCG types,
- resolves math,
- handles typography and fontWeight quirks,
- ships `permutateThemes` to turn `$themes.json` into one build per theme.

Current version 2.0.3 has peerDependency `style-dictionary ^5.0.0` (checked with `npm view`). Source: https://github.com/tokens-studio/sd-transforms

### 3d. Variable-export plugins (example: TokensBrücke)

Source: https://github.com/tokens-bruecke/figma-plugin (npm `tokens-bruecke` 3.32.1, 2026-11-25)

- MIT licensed, installed from Figma Community. The README doesn't mention pricing; it's free as far as I can tell.
- Exports "design tokens JSON compatible with the DTCG 2025.10 specification" from Figma variables and styles.
- Targets: download, JSONBin, GitHub, GitHub PR, GitLab, GitLab MR, or a custom endpoint. It can also import tokens back into variables.
- The CLI mode that calls the REST API needs Enterprise. The plugin and local-snapshot routes work on any plan.
- The README doesn't mention Style Dictionary. Since the output is DTCG 2025.10, see the SD caveat below (2025.10 color and dimension objects may not be fully handled).

Other plugins exist, but I didn't check them one by one.

## 4. Style Dictionary and DTCG

Source: https://styledictionary.com/info/dtcg/

- First-class DTCG support "As of version 4". npm latest is **5.8.0** (2026-11-03).
- "the latest format 2025.10 does not have full support yet in Style Dictionary", described as "a work in progress in v5".
- Practical risk: newer exporters that emit 2025.10-style values may need a custom transform or preprocessor in SD. Examples are color objects (`{colorSpace, components}`) and dimension objects (`{value, unit}`). I didn't test which 2025.10 shapes SD 5.8 actually handles.
- SD also ships a converter from its old v3 format to DTCG.

## 5. Summary table

| Route | Min plan | Automatable? | Output format | Into Style Dictionary |
|---|---|---|---|---|
| Variables REST API | Enterprise (read: org member; write: Full seat) | Yes (CI) | Raw Figma JSON; Figma's sample repo maps it to draft-W3C token files | Needs your own mapping script |
| Native export (Export mode/s) | Professional | No (manual click) | JSON; import is DTCG, export format not stated in docs | Probably, if DTCG; unverified |
| Tokens Studio (free) | Any (plugin) | Push from plugin to Git (single file) | Legacy or DTCG (setting) | Via `@tokens-studio/sd-transforms` (SD v5) |
| Tokens Studio (Team, paid) | Any | Multi-file Git, branches, themes | Same | Same, plus `permutateThemes` |
| TokensBrücke | Any (plugin) | Push to GitHub/GitLab/PR/MR | DTCG 2025.10 | Mostly; watch the 2025.10 gaps in SD |
| Code Connect | Professional (1 library + 1 framework), Org/Ent unlimited; Dev or Full seat | CLI publish from CI | n/a (component <-> code mapping) | n/a |

## Not verified / open

1. Whether native "Export modes" output is DTCG, and which types it includes. The help article doesn't say.
2. Whether Tokens Studio's free plugin still allows single-file Git sync. The docs say yes, but the pricing page lists "direct Git-sync" as paid.
3. Whether React and React Native count as one "framework" or two under Code Connect's Professional limit.
4. Whether the Code Connect PAT scope is actually available on Professional. There's an open Oct 2026 forum report with no public resolution.
5. React Native with template files isn't explicitly documented (inferred from "framework-agnostic").
6. How well Style Dictionary 5.8 handles DTCG 2025.10 value shapes. Not tested.
7. Exact Figma seat prices weren't collected; that's out of scope here.
