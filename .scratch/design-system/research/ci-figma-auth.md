# CI credential for the Figma Variables REST API

Researched 2026-12-04 for [issues/08-ci-figma-auth.md](../issues/08-ci-figma-auth.md). Builds on [figma-plan-capabilities.md](figma-plan-capabilities.md), which covers what the Variables API can do and which plan it needs.

## สรุปสั้นๆ (Thai)

- **ใช้ "plan access token"** มันเป็น token ระดับ org ที่ไม่ผูกกับ account ของใคร admin เป็นคนสร้างและดูแล ใช้ได้บน Organization และ Enterprise และ GA ตั้งแต่ 23 ก.ค. 2026
- อายุนานสุด 365 วัน กด refresh ได้ก่อนหมดอายุ ตอน refresh secret เก่ายังใช้ต่อได้อีก 24 ชม. เลยสลับใน CI ได้ไม่สะดุด
- ล็อกให้เข้าได้เฉพาะไฟล์/folder/team ที่เลือกได้ ใส่ใน header `X-Figma-Token` แบบเดียวกับ PAT เลยใช้กับโค้ดตัวอย่างของ Figma ได้โดยไม่ต้องแก้
- `file_variables:read` ไม่อยู่ในรายการ scope ที่ห้ามใช้ (ส่วน `file_variables:write` ห้าม) **แต่ docs ไม่ได้เขียนตรงๆ ว่า GET variables ใช้ plan token ได้** ต้องลองยิงจริงก่อน
- **PAT ไม่เหมาะกับ CI:** ตั้งแต่ เม.ย. 2025 อายุนานสุด 90 วันและสร้างแบบไม่หมดอายุไม่ได้แล้ว แถมทำงานในนามเจ้าของ คนนั้นออกจาก org เมื่อไหร่ก็เข้าไฟล์ไม่ได้
- Figma ไม่มี service account / bot user จริงๆ ส่วน OAuth app ก็ต้องมี user กด authorize เสมอ และถ้าจะเปิด account ไว้เป็น bot ให้หลายคนใช้ ToS ห้ามแชร์ credential

## 1. Options compared

| Credential | Tied to a person? | Max lifetime | Works for GET local variables? | Who manages it |
|---|---|---|---|---|
| **Plan access token** (REST API type) | No | 365 days, refreshable | Very likely (see 2c), not tested | Org admins |
| Personal access token (PAT) | Yes, acts as the user | 90 days, no non-expiring option | Yes (Figma's own sample uses one) | The user |
| OAuth app (private) | Yes, every token is on behalf of a user who authorized it | Access token 90 days, plus refresh token | Yes, with scope `file_variables:read` | App owner; admins can reassign it |
| Dedicated "bot" user + PAT | Yes, a fake person | 90 days | Yes, if it has a seat that qualifies | Whoever holds the bot's login |

## 2. Plan access tokens (recommended)

Source: https://developers.figma.com/docs/rest-api/plan-access-tokens/ (plus the authentication overview https://developers.figma.com/docs/rest-api/authentication/ and the changelog https://developers.figma.com/docs/rest-api/changelog)

### 2a. What they are

- "A plan access token provides API access scoped to an organization or enterprise plan." "Unlike personal access tokens and OAuth apps, plan access tokens are not tied to an individual user account. They are managed by plan administrators."
- "Plan access tokens are available for Organization and Enterprise plans."
- Changelog, 2026-07-23: "Plan access tokens are now generally available." An older search-index snippet of the docs page said "currently in beta ... governed by Figma's Beta Terms". The current page doesn't say that, so treat it as GA.
- The page warns that "Figma reserves the right to change how we support plan access tokens, which may affect pricing and usage". It is free today, but that could change.
- There are two kinds: **REST API tokens** (general purpose) and **Figma CLI tokens** (fixed scope set for CLI workflows such as Code Connect and codebase uploads). For variables sync you want a REST API token.

### 2b. Lifetime

- Expiry can be set "up to 365 days".
- **Refresh:** an active token that isn't revoked or expired can be refreshed. The new expiry is today plus the original lifetime, and "The previous secret continues to work for 24 hours". That 24-hour window lets you swap the CI secret without downtime.
- **Revoke:** "The plan access token is immediately revoked. This action cannot be undone." You would then create a new token with the same scopes and resources.
- Admins can edit the name, description, scopes and resources of an existing REST API token.

### 2c. Does it cover the Variables GET endpoint?

- REST API plan tokens work with REST endpoints **except** endpoints that need `file_code_connect:write`, `file_variables:write` or `file_comments:write`, plus `/v1/me` and `/v1/oembed`.
- `file_variables:read` is **not** on the exclusion list. That means `GET /v1/files/:file_key/variables/local` should work, and writing variables back (Figma <- code) will **not**.
- Caveats:
  - The Variables API page (https://developers.figma.com/docs/rest-api/variables/) still describes access only in user terms ("must have a Full seat in an Enterprise org"). It doesn't mention plan tokens.
  - The scopes page (https://developers.figma.com/docs/rest-api/scopes/) only talks about PAT and OAuth scopes. It lists `file_variables:read` as "Enterprise plan only", which we have.
  - So read support is inferred from the exclusion list, not stated outright. **Test with a real token before committing to this.**
- Header: plan tokens go in `X-Figma-Token`. Figma's sample repo (`src/figma_api.ts` in https://github.com/figma/variables-github-action-example) sends exactly that header, so a plan token should drop in without code changes.

### 2d. What an admin has to do

Steps from the plan access tokens page:

1. Must be an **organization admin**. The page names "Organization administrators" and doesn't mention workspace or billing-group admins, so assume it has to be an org admin.
2. Must have MFA: Figma 2FA turned on, unless the org enforces "Members must log in with SSO".
3. Go to https://www.figma.com/developers/tokens and click "Generate REST API token".
4. Fill in a name, a description and an expiry (365 days max). A clear name helps, e.g. `ci-design-tokens-sync`.
5. Scopes: pick `file_variables:read` only. Add `file_content:read` only if the job also needs to read the file tree.
6. Resources: choose "Only selected resources" and paste the link to the design-system library file, or its folder or team. Allowed resource types are "files, folders, teams, and workspaces".
7. Copy the secret (shown once) into the CI secret store, e.g. a GitHub Actions secret.
8. Put a reminder on the calendar to refresh before expiry. Our team of 2 are not org admins, so **every refresh needs an org admin**, about once a year.

### 2e. Seat

- The page says nothing about the token using a seat. Since it isn't a user, it shouldn't need one, but that's not stated, so it's **unverified**.

## 3. Personal access tokens (fallback, not recommended)

Sources:
- https://developers.figma.com/docs/rest-api/personal-access-tokens/
- https://help.figma.com/hc/en-us/articles/8085703771159-Manage-personal-access-tokens
- https://developers.figma.com/docs/rest-api/changelog

**Expiry:**
- Changelog: "Users can now create PATs with a maximum expiry of 90 days. Non-expiring PATs can no longer be created." It's dated 2025-04-28 on the changelog page I read. A search snippet showed 2025-12-11 instead, but Figma staff were already confirming the change on the forum on 2025-05-22 (https://forum.figma.com/suggest-a-feature-11/extended-no-expiration-personal-access-tokens-40595), so April 2025 fits.
- Forum support replies list the expiry choices as 1, 7, 30 or 90 days. That comes from the forum, not the docs.
- Existing non-expiring PATs made before the change: the docs don't say whether they were grandfathered.

**Renewal:**
- You can't renew a PAT. You generate a new one in Settings -> Security -> "Generate new token" and replace the CI secret, so with a 90-day max that's at least 4 swaps a year. Figma staff turned the request for longer-lived PATs into a feature request with "no available timeline" (forum, 2025-09-29).

**Scope and identity:**
- "A personal access token gives the holder access to an account through the API as if they were the user who generated the token."
- The help center adds: "It's not possible to restrict access when using a personal access token". You can't limit a PAT to particular files, so a leaked CI secret exposes every file that person can see.

**Owner leaves the org or loses their seat:**
- Not documented. Neither the PAT pages nor "Remove people from an organization" (https://help.figma.com/hc/en-us/articles/360040453453) mention tokens.
- What is documented: removal "prevents them from accessing any teams, folders, files, libraries, and other resources in the organization", and their Figma account itself keeps existing outside the org.
- **Inference:** the token may stay technically valid, but it acts as that user, and that user can no longer reach org files, so the CI call would fail on the design-system file.
- On seat downgrade: the Variables API page says GET is open to "Any organization member", but also says "you must have a Full seat in an Enterprise org". Whether a Dev or View seat owner's PAT keeps working is **unverified**. The map says the user has a Dev seat, so that's worth one quick test.
- Figma's own sample repo uses a PAT (`GH_ACTION_VARIABLES_SYNC_FIGMA_TOKEN`, "at least the Read-only Variables scope"), and its README says "you must be a full member of an Enterprise org". The repo's last commit is 2024-07-23, before plan tokens existed, so the PAT choice reflects its age, not a current recommendation.

## 4. OAuth apps

Sources:
- https://developers.figma.com/docs/rest-api/oauth-apps/
- https://developers.figma.com/docs/rest-api/authentication/

**Always on behalf of a user:**
- The only grant type is `authorization_code`, so there's no client-credentials or machine flow. "Because you're acting on behalf of the user".
- Using OAuth in CI would still mean a person authorizes once and the job stores their refresh token. It's still tied to a person, with more moving parts.

**Token lifetimes:**
- Access tokens expire after 90 days by default.
- Refresh tokens "can be reused as many times as necessary". Their own expiry isn't documented.

**App types:**
- Private OAuth apps are tied to a team or org, "don't require review by Figma", and serve "users in team or organization".
- Since 2025-11-17 every app has to have gone through the new publishing flow (changelog 2025-09-23).

**Ownership:**
- The auth overview says "if for some reason you leave a company or team, OAuth apps are able to be reassigned by team or organization admins". The app survives its owner leaving, but tokens issued for the departed user are a separate matter.

**When you need it:** only for APIs that require OAuth (Activity Logs, Discovery) or for acting as many users. That's overkill for one read-only sync job.

## 5. Service accounts, bot users, org tokens

- Figma docs have **no "service account" or "bot user" concept**. The only org-level, non-user credential is the plan access token (section 2). SCIM tokens exist, but they are for user provisioning, not file content.
- **Making a fake "bot" user** (e.g. `figma-ci@company`) and giving it a seat:
  - Figma's ToS (https://www.figma.com/legal/tos/, section 2.4(b)) says "Each Authorized User's account is personal to the Authorized User to which it is issued" and "Account credentials may not be shared or used by anyone other than the individual to whom they were provisioned."
  - A shared bot login used by several people sits badly with that. Check with the Figma account rep before going this way.
  - Seat for such a bot: the safe pick per the docs is a **Full seat** (the Variables page wording). Dev or View might be enough for GET ("Any organization member"), but that's unverified.
  - Seat types: Full, Dev, Collab, View (View is free). Source: https://help.figma.com/hc/en-us/articles/360039960434
  - It would still carry the 90-day PAT rotation.
- **With plan access tokens available on Enterprise, there's no reason to create a bot user** for read-only sync.

## 6. Recommendation for this project

1. Ask an org admin to create a **REST API plan access token**:
   - scope `file_variables:read`,
   - resources limited to the design-system library file (or its folder),
   - expiry 365 days.
2. Before building the pipeline, run one test with it: `curl -H "X-Figma-Token: $TOKEN" https://api.figma.com/v1/files/<key>/variables/local`. Expect 200 with `meta.variables`.
   - If it fails with 403, fall back to a PAT from one of the 2 owners (90-day rotation). File a Figma support ticket at the same time.
3. Store it as a CI secret and keep the sample repo's header as is.
4. Name a person who reminds the admin to refresh it every year (the 24-hour overlap covers the swap).
5. Code -> Figma write-back (`file_variables:write`) is **not possible** with plan tokens. That fits the map: Figma is the source, and code changes go through PR.
6. Later, for Code Connect publish from CI, there's a separate **Figma CLI** plan token category. I didn't research it in depth.

## Not verified / open

1. Whether a plan access token actually works on `GET /v1/files/:key/variables/local`. It's inferred from the exclusion list, and the Variables docs only describe user-seat access. **Test it.**
2. Whether a plan token uses a seat or costs money. Nothing is stated, and Figma reserves the right to change pricing.
3. Exactly which admin roles can create plan tokens on Enterprise. The docs say "Organization administrators"; workspace admins aren't mentioned.
4. What happens to a PAT when its owner is removed from the org or downgraded: is the token revoked, or does it just lose file access? Undocumented, and the 403 is inferred.
5. Whether a Dev or View seat is enough for GET variables. The Variables docs contradict themselves ("Any organization member" vs "must have a Full seat").
6. The exact date of the PAT 90-day policy: 2025-04-28 per the changelog I read, with a 2025-12-11 date seen in a search snippet.
7. Refresh-token lifetime for OAuth apps. Not documented.
8. Rate limits for plan tokens. Not stated on the page.
