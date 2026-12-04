# Figma REST API: sync trigger, published vs. current values, text/effect styles

Researched 2026-12-04 for [issues/07-token-pipeline.md](../issues/07-token-pipeline.md).

## สรุปสั้นๆ (Thai)

- **`/variables/local` ให้ค่าปัจจุบันในไฟล์** ไม่ใช่ค่าที่ publish ล่าสุด ไม่มี param ให้เลือกว่าเอา published หรือเอาเวอร์ชันไหน เพราะงั้นถ้าดีไซเนอร์แก้ค้างไว้ยังไม่ publish ก็จะติดมาด้วย (docs ไม่ได้เขียนว่า "รวม unpublished" ตรงๆ อันนี้อนุมานจาก docs + มีคนใน forum เจอแบบนี้)
- **`/variables/published` ไม่มีค่า** มีแค่ id, `subscribed_id`, key, name, type, collection, `updatedAt` ไม่มี `valuesByMode` และไม่มี modes ด้วย docs บอกเองว่าถ้าจะดูค่าให้ไปเรียก `/local`
- **ดึงค่า variables "ตอน publish ล่าสุด" ผ่าน REST ไม่ได้** endpoint ของ variables ไม่มี `version` param ส่วน `GET /files/:key?version=` กับ `/nodes?version=` ให้แค่ node tree (เอามาใช้กับ styles ได้ แต่ใช้กับ variables ไม่ได้)
- **มี webhook `LIBRARY_PUBLISH`** ยิงตอน publish library ใน payload บอกชื่อกับ key ของ variables/styles/components ที่ถูก created/modified/deleted แต่ไม่มีค่า และ publish ครั้งเดียวอาจโดนแตกเป็นหลาย event (แยกตามประเภท asset + แยกอีกถ้า asset เยอะ)
- **Webhook ผูกกับไฟล์เดียวได้** (`context=file`) มีตั้งแต่ Professional ขึ้นไป ต้องใช้ scope `webhooks:write` ตาม docs plan access token ใช้ได้ทุก endpoint ยกเว้นพวก write ของ variables, code connect, comments กับ `/v1/me`, `/v1/oembed` ซึ่ง webhooks ไม่อยู่ในลิสต์ยกเว้น เลย**น่าจะ**สร้าง webhook ด้วย plan token ได้ แต่ docs ไม่ได้ยืนยันตรงๆ ต้องลองเอง
- **`FILE_VERSION_UPDATE` มีจริง** แต่ยิงเฉพาะตอนมีคน "สร้าง named version" เองใน version history ไม่ได้ยิงตอน publish
- **Text/effect styles:** `GET /v1/files/:key/styles` ได้แค่ลิสต์ styles ที่ publish แล้ว พร้อม `node_id` (ไม่มีค่า) จากนั้นค่อยเอา `node_id` ไปเรียก `GET /v1/files/:key/nodes?ids=...` เพื่อเอาค่าจริง (font, size, weight, line height, letter spacing / shadow color, offset, radius, spread) วิธีนี้มาจาก forum ไม่ได้อยู่ใน docs ทางการ
- **`boundVariables`:** docs บอกว่ามีทั้งบน node, บน `TypeStyle` และบน `Effect` เลยน่าจะ map style กลับไปหา variable id ได้ แต่ docs ไม่ได้พูดถึง node ของ style โดยเฉพาะ ต้องลองเรียกจริงดู
- **Rate limit (Enterprise, Dev/Full seat):** Tier 1 (`GET file`, `GET file nodes`) = 20/นาที, Tier 2 (variables GET, versions, webhooks) = 100/นาที, Tier 3 (`GET file styles`) = 150/นาที plan token นับ limit แยกต่อ token ถ้า CI เรียกแค่ไม่กี่ครั้งต่อรันก็สบายๆ แต่ docs ไม่ได้บอกว่า plan token นับเป็น seat แบบไหน

## 1. `variables/local` vs. `variables/published`

Source: https://developers.figma.com/docs/rest-api/variables-endpoints/

### `GET /v1/files/:file_key/variables/local`

- Verbatim: "The `GET /v1/files/:file_key/variables/local` endpoint lets you enumerate local variables created in the file and remote variables used in the file. Remote variables are referenced by their subscribed_id."
- The response includes, per variable, `valuesByMode: { [modeId]: Boolean | Number | String | Color | VariableAlias | VariableComposedColor }`, plus `hiddenFromPublishing`, `scopes`, `codeSyntax`, `description`, `remote`. Collections include `modes`, `defaultModeId`, `variableIds`, and the extended-collection fields.
- Only one parameter is documented, the `file_key` path param, and "This can be a file key or branch key." There is no `version`, `published`, or similar query param.
- "This is a Tier 2 endpoint and requires the file_variables:read scope." "This API is available to full members of Enterprise orgs."
- **Current or last-published values?** The docs never say outright. **Inference:** it returns the file's current state, including edits the designer hasn't published yet. Reasons:
  - the endpoint is defined as "local variables created in the file" and has no published/version switch;
  - it accepts branch keys, and branches can't be published at all (the published endpoint says "it is not possible to publish from branches"), so it clearly reads live file content;
  - the help center says library edits "will only appear in the current file until you publish them" (https://help.figma.com/hc/en-us/articles/360025508373-Publish-a-library), meaning the source file itself holds the unpublished state.
- Forum (secondary, user report, not staff, Jun 2025): "i get all the variables and collections but i cannot import the unpublished ones in my working file". So `/local` returned unpublished variables. https://forum.figma.com/ask-the-community-7/cannot-access-unpublished-variables-and-modes-in-a-figma-plugin-even-when-using-rest-api-41561
- Changelog note: `/local` also returns variables "deleted in the editor, but may still be referenced", flagged `deletedButReferenced: true`. The pipeline should filter these out. https://developers.figma.com/docs/rest-api/changelog/

### `GET /v1/files/:file_key/variables/published`

- Verbatim: "returns the variables that are published from the given file." Differences from `/local`: "Each variable and variable collection contains a subscribed_id." and "Modes are omitted for published variable collections".
- Response fields per variable: `id`, `subscribed_id`, `name`, `key`, `variableCollectionId`, `resolvedType`, `updatedAt`. Per collection: `id`, `subscribed_id`, `name`, `key`, `updatedAt`. **No `valuesByMode`, no modes.** So it's metadata only.
- "Note that GET /v1/files/:file_key/variables/published does not return modes. Instead, you will need to use the GET /v1/files/:file_key/variables/local endpoint, in the same file, to examine the mode values."
- IDs: "The id and key are stable over the lifetime of the variable. The subscribed_id changes every time the variable is modified and published."
- `updatedAt`: "ISO 8601 timestamps that indicate the last time that a change to a variable was published. For variable collections, this timestamp will change any time a variable in the collection is changed."
- File key "must be a main file key, not a branch key". Tier 2, `file_variables:read`, Enterprise.

**Practical meaning:** `/published` tells you *which* variables are published and *when* each last changed on publish, but not their values. Values only come from `/local`, which is live state.

## 2. Reading values as of the last library publish

**Short answer: the docs don't offer a way to do this for variables.**

- Neither variables endpoint documents a `version` param (see section 1).
- Version-aware reads exist only for the node tree. `GET /v1/files/:key` and `GET /v1/files/:key/nodes` take `version`: "A specific version ID to get. Omitting this will get the current version of the file." (https://developers.figma.com/docs/rest-api/file-endpoints/). The file JSON exposes `boundVariables` (variable ids) but not variable definitions or values, so it can't rebuild variable values.
- `GET /v1/files/:key/versions` (Tier 2, `file_versions:read`) returns `Version` objects with `id`, `created_at`, `label`, `description`, `user`. There's no field that marks a version as a library publish. https://developers.figma.com/docs/rest-api/version-history-types/
- Help center: version history "includes versions you create when you publish changes to a library." https://help.figma.com/hc/en-us/articles/360038006754-View-a-file-s-version-history . So publishes do appear as versions, but the API can't flag them except by timestamp/label matching (inference).
- Partial publishes are possible: in the publish modal you can "uncheck any assets you don't want to publish" (https://help.figma.com/hc/en-us/articles/360025508373-Publish-a-library). So even right after a publish, `/local` can contain edits that were deliberately left unpublished.

**Inference / possible workarounds (not documented, untested):**
- *Variables:* call `/local` and cross-check with `/published` (drop variables not in the published set; compare `updatedAt`). That filters out never-published variables, but it can't detect an unpublished value change on a variable that *was* published before. It narrows the gap without closing it.
- *Styles:* since `/nodes` takes `version`, you could find the publish version via `/versions` (by `created_at` near the `LIBRARY_PUBLISH` timestamp) and read style nodes at that version.
- Process fix: agree that designers don't leave edits unpublished in the token file, or have CI run only on `LIBRARY_PUBLISH` and accept the small race.

## 3. Webhooks

Sources:
- Getting started: https://developers.figma.com/docs/rest-api/webhooks/
- Events: https://developers.figma.com/docs/rest-api/webhooks-events/
- Types: https://developers.figma.com/docs/rest-api/webhooks-types/
- Endpoints: https://developers.figma.com/docs/rest-api/webhooks-endpoints/
- Plan access tokens: https://developers.figma.com/docs/rest-api/plan-access-tokens/

### Version

Webhooks V2 is the only version in the docs. The changelog's latest webhook change (May 28, 2025) added file/project contexts and `DEV_MODE_STATUS_UPDATE`. I found no newer webhook system as of the Oct 2026 changelog.

### Events relevant here

| Event | Trigger (verbatim) |
|---|---|
| `LIBRARY_PUBLISH` | "Triggers whenever a library file is published." |
| `FILE_VERSION_UPDATE` | "Triggers whenever a user creates a named version in the version history of a file." |
| `FILE_UPDATE` | "Triggers within 30 minutes of editing inactivity in a file." |

Others: `PING`, `FILE_DELETE`, `FILE_COMMENT`, `DEV_MODE_STATUS_UPDATE`.

### `LIBRARY_PUBLISH` payload

- Fields: `event_type`, `file_key`, `file_name`, `description`, `created_components`, `created_styles`, `created_variables`, `modified_components`, `modified_styles`, `modified_variables`, `deleted_components`, `deleted_styles`, `deleted_variables`, `passcode`, `timestamp`, `triggered_by`, `webhook_id`.
- Each list item is `LibraryItemData` = `{ key, name }` only. **No values, no node ids.**
- Variables support was added Oct 18, 2023 ("Support variables in LIBRARY_PUBLISH webhook events").
- Splitting, verbatim: "a single publication may be delivered via multiple, separate LIBRARY_PUBLISH webhook events. There will be a separate LIBRARY_PUBLISH event for each type of published library asset (components, styles, and/or variables). Additionally, publications with a large number of assets (typically hundreds) will also be split into multiple separate events."
  - Inference: the CI trigger should debounce (e.g. wait a short time, or collapse events with the same `file_key` and close `timestamp`) so one publish doesn't fire several builds.
- The `key` values match the `key` field from `/variables/published` and `/styles` (stable per the variables docs). Mapping payload keys to those endpoints is inference, but the field names line up.

### `FILE_VERSION_UPDATE` payload

`file_key`, `file_name`, `created_at`, `version_id`, `label`, `description`, `triggered_by`, plus the common fields. It fires on a manually named version, not on publish. Figma's own example use case is "have a member of the team tag that version in the version history and then use this webhook event to generate and deploy your new asset version." The `version_id` can be passed to `GET /nodes?version=` (useful for styles, not variables).

### Contexts and who can create them

- "Webhook contexts include teams, folders, and files." So **file scope is supported**: `context: "file"`, `context_id: <file key>`. The API string for folders is still `project`.
- Verbatim:
  - "Team context: Team admins can create webhooks for a team"
  - "Folder context: Any user with Can edit permission on a folder can create webhooks for that folder."
  - "File context: Any user with Can edit permission on a file can create webhooks for that file"
- Limits: team 20, folder 5, file 3 webhooks per context. Total file webhooks per plan: "Professional: 150 webhooks / Organization: 300 webhooks / Enterprise: 600 webhooks".
- No UI: "you must create, modify, and delete webhooks through the Webhooks API."
- Delivery: the receiver must return 200; Figma retries 3 times (5 min, 30 min, 3 h).
- Inference: the receiver has to be a public HTTPS endpoint, so a CI system needs a small relay (e.g. a function that calls the CI's dispatch API).

### Plans

The docs list file-webhook quotas for Professional, Organization and Enterprise. Starter isn't mentioned anywhere on the page. Inference: Professional and up. Not an issue for Enterprise.

### Token type and scope

- `POST /v2/webhooks`: "This is a Tier 2 endpoint and requires the webhooks:write scope." Scopes page: "webhooks:write — Create and manage webhooks." (https://developers.figma.com/docs/rest-api/scopes/)
- Plan access tokens: "REST API tokens can be used with REST API endpoints, with the following exceptions":
  - endpoints that require `file_code_connect:write`
  - endpoints that require `file_variables:write`
  - endpoints that require `file_comments:write`
  - `/v1/me`
  - `/v1/oembed`

  Webhooks are **not** in that list. Plan access tokens are "available for Organization and Enterprise plans" (GA July 23, 2026).
- **Inference:** a plan access token with `webhooks:write` should be able to create a file-context webhook. Not confirmed:
  - The docs don't show the scope list in the token-creation dialog.
  - The create-permission rules ("user with Can edit permission") are written for users, and a plan token has no user. It's unclear how Figma checks that rule for plan tokens. Probably through the token's resource allowlist, but that's a guess.
  - The `WebhookV2` object has `client_id` "of the OAuth application that registered this webhook" but no field for plan tokens.

  Test this before relying on it; the fallback is a PAT or OAuth token from someone with edit access.
- Forum (secondary, not staff, Dec 2025): an OAuth user could create and list webhooks but got 403 on GET-by-id and DELETE. Unresolved. https://forum.figma.com/report-a-problem-6/can-t-delete-webhooks-via-api-getting-403-48250

## 4. Text styles and effect styles

Sources:
- Components & styles endpoints: https://developers.figma.com/docs/rest-api/component-endpoints/
- File endpoints: https://developers.figma.com/docs/rest-api/file-endpoints/
- Property types: https://developers.figma.com/docs/rest-api/file-property-types/
- Global node properties: https://developers.figma.com/docs/rest-api/files/

### Step 1: list styles, `GET /v1/files/:file_key/styles`

- "Get a list of published styles within a file library." Tier 3, scope `library_content:read`. Main file key only.
- Each item has `key`, `file_key`, `node_id`, `style_type`, `thumbnail_url`, `name`, `description`, `updated_at`, `created_at`, `sort_position`, `user`. **Metadata only, no values.**
- `style_type` enum (from the `Style` type): `FILL`, `TEXT`, `EFFECT`, `GRID`.
- Only **published** styles are listed. Unpublished local styles won't appear here.
- `GET /v1/styles/:key` (Tier 3, `library_assets:read`) returns the same metadata for one style.

### Step 2: values, `GET /v1/files/:key/nodes?ids=<node_id,...>`

- Tier 1, `file_content:read`. Takes `ids`, `version`, `depth`, `geometry`, `plugin_data`. Accepts branch keys.
- **Not documented by Figma:** the docs never say "pass a style's `node_id` to `/nodes` to get its values". This route comes from forum answers (secondary, community members, not staff):
  - "You then do files/<key>/nodes?ids=<node_id-1>,<node_id-2>,<node_id-n> … From the node you should be able to get the fills, effects, etc." (Dec 2021, https://forum.figma.com/t/get-values-associated-with-styles-with-files-styles-api-call/1778). A reply in that thread claims it "requires the style to be use on a node". I couldn't confirm that.
  - OP's update: "I can get style properties with" `v1/files/{file_key}/nodes?ids=…` using `node_id` (Oct 2024, https://forum.figma.com/ask-the-community-7/how-to-get-text-style-properties-with-restful-api-or-plugin-api-20752).
- What the node should contain, from the documented types (inference that the style node uses them):
  - **Text style** → node `style: TypeStyle`. `TypeStyle` fields:
    - `fontFamily`, `fontPostScriptName`, `fontStyle`, `fontWeight`, `fontSize`, `italic`
    - `lineHeightPx`, `lineHeightPercentFontSize`, `lineHeightUnit` (`PIXELS` | `FONT_SIZE_%` | `INTRINSIC_%`); `lineHeightPercent` is deprecated
    - `letterSpacing` ("Space between characters in px"), `paragraphSpacing`, `textCase`, `textDecoration`, `openTypeFlags`
  - **Effect style** → node `effects: Effect[]`. For shadows (`DROP_SHADOW` / `INNER_SHADOW`):
    - `color`, `offset` (Vector x/y), `radius` ("Radius of the blur, shadow, or texture effect"; this is the blur), `spread` (default 0), `blendMode`, `showShadowBehindNode`, `visible`
- Note `letterSpacing` is always in px in REST, even if the designer set %. Inference from the field description; check against a real response.

### `boundVariables`

- On every node (global property): "boundVariables `Map<String, VariableAlias | VariableAlias[] | Map<String, VariableAlias>>` A mapping of field to the variables applied to this field." (https://developers.figma.com/docs/rest-api/files/)
- On `TypeStyle`: "boundVariables `Map<String, VariableAlias>` A mapping of field to the VariableAlias of the bound variable."
- On `Effect` (shadows): same `boundVariables` field. Changelog: "Ability to get boundVariables on LayoutGrid and Effect properties."
- `VariableAlias.id`: "The id of the variable that the current variable is aliased to. This variable can be a local or remote variable, and both can be retrieved via the Variables endpoints."
- Changelog also added `VariableScope` values for typography fields (font family, style/weight, size, etc.), so binding text properties to variables is supported.
- **Not confirmed:** whether a style's own node in the `/nodes` response carries `boundVariables` for its bound fields. The types say the field exists on `TypeStyle`, `Effect` and nodes, so it should. I didn't find a doc or forum post that shows it for a style node. Call it on a real text style with bound size/line height to check.

## 5. Rate limits

Source: https://developers.figma.com/docs/rest-api/rate-limits/ (updated limits in effect since Nov 17, 2025)

| Endpoint | Tier | Enterprise, Dev/Full seat | View/Collab seat |
|---|---|---|---|
| `GET /v1/files/:key/variables/local` | 2 | 100/min | up to 5/min |
| `GET /v1/files/:key/variables/published` | 2 | 100/min | up to 5/min |
| `GET /v1/files/:key/versions` | 2 | 100/min | up to 5/min |
| Webhooks (`/v2/webhooks*`) | 2 | 100/min | up to 5/min |
| `GET /v1/files/:key/styles`, `GET /v1/styles/:key` | 3 ("Components & Styles") | 150/min | up to 10/min |
| `GET /v1/files/:key/meta` | 3 | 150/min | up to 10/min |
| `GET /v1/files/:key`, `GET /v1/files/:key/nodes` | 1 | 20/min | up to 20/**month** |

- "Rate limits apply to both OAuth apps, plan access tokens, and personal access tokens."
- "For plan access tokens, rate limits are tracked on a per-token, per-plan basis. The usage of each token is tracked separately."
- Limits depend on seat type, tier, and the plan the file lives in. **The docs don't say which seat type a plan access token counts as.** Inference: probably the high (Dev/Full) bucket, but unconfirmed. You can tell after a 429 from `X-Figma-Rate-Limit-Type` (`low` / `high`).
- Algorithm: leaky bucket; 429 with `Retry-After` (seconds), `X-Figma-Plan-Tier`, `X-Figma-Rate-Limit-Type`.
- For a CI run of about 4 calls (`/variables/local`, `/variables/published`, `/styles`, one batched `/nodes?ids=...`), this is far below any limit, provided all style node ids go in **one** `/nodes` call (Tier 1 is the tightest).

## Not verified / open

1. That `/variables/local` includes unpublished edits. Strongly implied by the docs, and one forum user saw it, but there's no explicit doc statement.
2. That a plan access token can create webhooks, and how the "Can edit" rule applies to a tokenless-user plan token. The docs only imply it, by not excluding webhooks.
3. That passing a style `node_id` to `/nodes` returns the style's values. Forum-only, not in official docs.
4. Whether a style node's `TypeStyle` / `Effect` actually includes `boundVariables` in practice.
5. Which seat bucket plan access tokens use for rate limits.
6. Whether `LIBRARY_PUBLISH` `key` values exactly equal the `key` from `/variables/published` and `/styles`. Same field name; not explicitly stated.
7. How to reliably identify the publish version in `/versions`. There's no publish flag, only timestamp/label.
