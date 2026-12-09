# รวม Figma tokens กับ SDK Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** รวม `design-system` กับ `yakginbuffet` เป็น repo เดียว ให้ค่าจาก Figma ไหลไปถึง MUI และ React Native ผ่าน SDK ทางเดียว

**Architecture:** ใช้ monorepo ของ SDK เป็นโครงหลัก ย้าย `tokens/` ไปเป็น `packages/figma-tokens` ตัวแปลงอ่านค่าที่ Style Dictionary resolve แล้ว รวมกับไฟล์ base ที่เขียนมือ แล้วเขียน `configs/design-system.bbl.json` ให้ compiler ของ SDK ใช้

**Tech Stack:** Node 22.18+ (22.x), pnpm 10.34.2, Nx 22, Style Dictionary 5.8, MUI 9.6, React Native 0.85.3, `node --test`

**Spec:** `docs/superpowers/specs/2026-12-08-merge-figma-tokens-and-sdk-design.md`

## Global Constraints

- ข้อมูล BBL ห้ามไปถึง `bigstth/yakginbuffet` (public) ห้ามเพิ่ม repo นั้นเป็น remote
- ทำบน branch `merge-sdk` ใน `~/work/design-system` ห้าม push หรือ merge เข้า `main` จนกว่าเจ้าของจะสั่ง
- ห้ามแก้ `configs/design-system.json` เพราะ test ของ SDK อ้างค่าในไฟล์นี้
- ห้ามแก้ `configs/design-system.bbl.json` ด้วยมือ ต้องมาจากตัวแปลงเท่านั้น
- core, compiler และ adapter ห้ามรู้จัก Figma
- Primitive Token ของ Figma ห้ามอยู่ใน output
- Commit message และ comment เป็นภาษาอังกฤษ comment เฉพาะเหตุผลที่โค้ดบอกเองไม่ได้
- เครื่องนี้มี pnpm 9.15.0 แต่ repo ล็อก 10.34.2 ให้รันผ่าน `corepack pnpm` ทุกคำสั่งข้างล่างที่เขียน `pnpm` หมายถึงตัวนี้

## Review Focus

1. Figma เพิ่มค่าชนิดใหม่ที่ไม่ใช่สี, px หรือ typography: ต้อง error พร้อมบอก path ห้ามทิ้งเงียบๆ (Task 3)
2. Token มีแค่ใน light หรือแค่ใน dark: ต้อง error พร้อมบอก path (Task 3)
3. Designer ลบหรือเปลี่ยนชื่อสีที่ใช้ผสมสีปุ่มตอนกด: ต้อง error บอกชื่อ token ที่หาย (Task 3)
4. `letterSpacing` ติดลบ เช่น `-0.5px`: ต้องแปลงได้ถูก (Task 3)
5. Designer เปลี่ยนชื่อ token ที่ไฟล์ base อ้างถึง: validate ต้องไม่ผ่าน (Task 4)

---

### Task 1: รวม repo โดยยังไม่เปลี่ยนพฤติกรรม

**Files:**
- Move: `tokens/` → `packages/figma-tokens/`
- Merge: `.gitignore`, `GLOSSARY.md`
- Modify: `eslint.config.mjs`, `packages/figma-tokens/package.json`, `pnpm-lock.yaml`
- Delete: `packages/figma-tokens/pnpm-lock.yaml`, `.scratch/design-system/experiments/token-demo/`

**Interfaces:**
- Produces: workspace package `@ds/tokens` ที่ `packages/figma-tokens` มี script `fetch`, `tokens`, `build`, `test` เหมือนเดิม

- [ ] **Step 1: เก็บผลก่อนรวม** ใน `~/work/yakginbuffet` รันตามลำดับใน `.github/workflows/ci.yml` และจดว่าตัวไหนผ่านหรือไม่ผ่าน

```bash
pnpm install --frozen-lockfile
pnpm lint && pnpm typecheck && pnpm validate:config && pnpm compile:design-system
pnpm test && pnpm test:integration
pnpm --filter @design-system/native exec jest --runInBand
pnpm build && node --test tests/native/bundle.test.mjs
pnpm exec playwright install chromium --only-shell
node --test tests/web/browser.test.mjs tests/web/declarations.test.mjs
pnpm package:verify
```

ตัวที่ไม่ผ่านตรงนี้คือของที่พังอยู่ก่อน หรือเครื่องนี้รันไม่ได้ ให้รายงาน ห้ามแก้ใน task นี้

- [ ] **Step 2: สร้าง branch และ commit เอกสาร**

```bash
cd ~/work/design-system && git switch -c merge-sdk
git add docs/superpowers && git commit -m "Add design and plan for merging the SDK"
```

- [ ] **Step 3: ย้าย package และลบ demo**

```bash
rm -rf tokens/node_modules && mkdir packages && git mv tokens packages/figma-tokens
git rm packages/figma-tokens/pnpm-lock.yaml
git rm -r .scratch/design-system/experiments/token-demo && rm -rf .scratch/design-system/experiments/token-demo
ls packages/figma-tokens/figma/variables.json
```

คาดว่า: เห็น `variables.json` ไฟล์นี้ไม่อยู่ใน git ถ้าหายต้องใช้ Figma token ดึงใหม่

- [ ] **Step 4: เปลี่ยน path ใน `.gitignore`** จาก `tokens/figma/` เป็น `packages/figma-tokens/figma/` และลบ 2 บรรทัดของ token-demo แล้ว commit `Move tokens into packages/figma-tokens` ต้องทำก่อน `git add` ไม่งั้นไฟล์ดิบจาก Figma จะติดไปด้วย

- [ ] **Step 5: Merge SDK**

```bash
git fetch https://github.com/bigstth/yakginbuffet main
git rev-parse FETCH_HEAD   # a55574e832ab681931b8e465a05bc356ebf83fcb
git merge --allow-unrelated-histories FETCH_HEAD
```

คาดว่า conflict แค่ 2 ไฟล์:
- `.gitignore`: เก็บทุกบรรทัดของทั้งสองฝั่ง
- `GLOSSARY.md`: ใช้หัวเรื่องและคำของเรา รวม **Token** ของ SDK เข้ากับ **Design Token** แล้วต่อด้วย **Theme mode**, **Component recipe**, **Slot** และ **Normalized design system**

ถ้า `FETCH_HEAD` ไม่ใช่ commit ข้างบน แปลว่าเพื่อน push เพิ่ม ให้ดู diff และรัน Step 1 ใหม่ก่อน

- [ ] **Step 6: ตั้งค่า workspace**
  - `packages/figma-tokens/package.json`: เพิ่ม `"nx": { "tags": ["layer:figma-tokens"] }`
  - `eslint.config.mjs`: เพิ่ม `'.scratch/**'` ใน `ignores` และ `['layer:figma-tokens', [], native]` ใน `constraints`
  - รัน `pnpm install` ให้ lockfile ที่ root รวม package ใหม่

- [ ] **Step 7: ตรวจ** รันคำสั่งของ Step 1 อีกรอบใน `~/work/design-system` แล้วรัน `pnpm --filter @ds/tokens build && pnpm --filter @ds/tokens test`

คาดว่า: ผลตรงกับ Step 1 และ test ของ `@ds/tokens` ผ่าน

- [ ] **Step 8: ตรวจว่าไม่มีข้อมูลหลุดไปผิดที่**

```bash
git remote -v                                             # ThanawutPanthong/design-system only
git ls-files packages/figma-tokens/figma                  # empty
git log --oneline -- packages/compiler/src/index.ts       # shows the SDK history
```

- [ ] **Step 9: Commit** `Register figma-tokens in the workspace`

---

### Task 2: แก้ text style ชื่อชนกัน

**Files:**
- Modify: `packages/figma-tokens/scripts/figma-to-dtcg.mjs` (ช่วงที่สร้าง `typography`), `packages/figma-tokens/package.json`
- Regenerate: `packages/figma-tokens/dtcg/typography.json`
- Test: `packages/figma-tokens/test/tokens.test.js`

**Interfaces:**
- Produces: `dist/json/{light,dark}.json` มี `typography` 31 ตัว กลุ่ม `onCard` ขึ้นต้นด้วย `onCard` เช่น `onCardTitleSmall`

- [ ] **Step 1: ย้าย test เดิมเป็น `node:test` + `node:assert/strict`** โดยเช็กเหมือนเดิมทุกข้อ เปลี่ยน script เป็น `"test": "node scripts/build.mjs && node --test test/*.test.js"` และเอา `vitest` ออก รันแล้วต้องผ่าน

- [ ] **Step 2: เขียน test ที่ยังไม่ผ่าน**

```js
test('text styles from different groups keep their own size', () => {
  assert.equal(Object.keys(light.typography).length, 31);
  assert.equal(light.typography.titleSmall.fontSize, '16px');
  assert.equal(light.typography.onCardTitleSmall.fontSize, '8px');
  assert.equal(light.typography.labelLarge.fontSize, '18px');
  assert.equal(light.typography.onCardLabelLarge.fontSize, '6px');
  assert.equal(light.typography.onCardTitleLarge.fontSize, '12px');
});
```

- [ ] **Step 3: รัน `pnpm --filter @ds/tokens test`** คาดว่า FAIL: `28 !== 31`

- [ ] **Step 4: แก้ script** ให้กลุ่ม `onCard` ใช้ชื่อ `onCard` + ชื่อ style ที่ขึ้นต้นตัวใหญ่ กลุ่มอื่นใช้ชื่อเดิม ถ้าชื่อยังซ้ำให้ `throw new Error(...)` ที่บอกชื่อ style นั้น

- [ ] **Step 5: สร้างใหม่และตรวจ** รัน `pnpm --filter @ds/tokens tokens && pnpm --filter @ds/tokens test`

คาดว่า: PASS และ `git diff --stat packages/figma-tokens/dtcg` เปลี่ยนแค่ `typography.json` ถ้าไฟล์อื่นเปลี่ยนด้วย ให้หยุดและรายงาน

- [ ] **Step 6: Commit** `Fix text styles overwritten by onCard styles with the same name`

---

### Task 3: ตัวแปลงเป็น Universal JSON

**Files:**
- Create: `packages/figma-tokens/scripts/universal.mjs`
- Test: `packages/figma-tokens/test/universal.test.js`

**Interfaces:**
- Consumes: รูปแบบของ `dist/json/light.json` และ `dark.json`
- Produces:
  - `toToken(value, path: string): { $type, $value }`
  - `blend(base: string, overlay: string): string` รับและคืน hex
  - `toUniversal(light, dark): { tokens: { semantic, component }, darkOverrides: Record<string, { $value }> }`
  - `mergeConfig(base, universal): config` ไม่แก้ object ที่รับเข้ามา

- [ ] **Step 1: เขียน test ที่ยังไม่ผ่าน** `tree(extra)` ใน test คืน object เล็กๆ ที่มีสีสองตัวที่ `blend` ต้องใช้ แล้วรวมกับ `extra`

```js
test('converts colors, dimensions and typography', () => {
  assert.deepEqual(toToken('#0064ff', 'a'), { $type: 'color', $value: { colorSpace: 'srgb', components: [0, 0.3922, 1] } });
  assert.deepEqual(toToken('#0064ff33', 'a').$value, { colorSpace: 'srgb', components: [0, 0.3922, 1], alpha: 0.2 });
  assert.deepEqual(toToken('8px', 'a'), { $type: 'dimension', $value: { value: 8, unit: 'px' } });
  assert.deepEqual(
    toToken({ fontFamily: "'BBL Sans', sans-serif", fontSize: '14px', fontWeight: 400, lineHeight: '20px', letterSpacing: '-0.5px' }, 'a'),
    { $type: 'typography', $value: {
      fontFamily: ['BBL Sans', 'sans-serif'], fontSize: { value: 14, unit: 'px' }, fontWeight: 400,
      lineHeight: 1.4286, letterSpacing: { value: -0.5, unit: 'px' } } });
});

test('rejects values it cannot convert', () => {
  assert.throws(() => toToken('auto', 'spacing.general.fill'), /spacing\.general\.fill/);
});

test('blends the pressed overlay into an opaque color', () => {
  assert.equal(blend('#0064ff', '#0048b71a'), '#0061f8');
  assert.equal(blend('#357ef8', '#0048b729'), '#2c75ee');
});

test('places collections by tier and keeps only dark differences', () => {
  const { tokens, darkOverrides } = toUniversal(
    tree({ radius: { radius2: '8px' }, componentColor: { x: '#ffffff' } }),
    tree({ radius: { radius2: '8px' }, componentColor: { x: '#000000' } }));
  assert.equal(tokens.semantic.radius.radius2.$value.value, 8);
  assert.ok(tokens.component.componentColor.x);
  assert.ok(tokens.semantic.color.actionPressed);
  assert.deepEqual(Object.keys(darkOverrides), ['component.componentColor.x']);
});

test('rejects a token that exists in one mode only', () => {
  assert.throws(() => toUniversal(tree({ radius: { a: '1px' } }), tree({})), /radius\.a/);
  assert.throws(() => toUniversal(tree({}), tree({ radius: { a: '1px' } })), /radius\.a/);
});

test('names the missing token when the pressed color cannot be built', () => {
  const broken = tree({});
  delete broken.semanticColor.overlaySurface.action.actionPrimaryPressed;
  assert.throws(() => toUniversal(broken, broken), /actionPrimaryPressed/);
});

test('rejects a base token that a Figma token would overwrite', () => {
  const token = { $type: 'number', $value: 1 };
  const base = { tokens: { primitive: {}, semantic: { radius: { radius2: token } }, component: {} }, themes: { modes: { dark: { overrides: {} } } } };
  const universal = toUniversal(tree({ radius: { radius2: '8px' } }), tree({ radius: { radius2: '8px' } }));
  assert.throws(() => mergeConfig(base, universal), /semantic\.radius\.radius2/);
});
```

- [ ] **Step 2: รัน `pnpm --filter @ds/tokens test`** คาดว่า FAIL: หา `universal.mjs` ไม่เจอ

- [ ] **Step 3: เขียน `universal.mjs`**
  - ปัด component, alpha และ line-height เป็นทศนิยม 4 ตำแหน่ง ไม่ใส่ `alpha` ถ้าทึบ
  - `componentColor` อยู่ใต้ `component` collection อื่นทั้งหมดอยู่ใต้ `semantic` ใช้ชื่อ collection เดิม
  - `blend`: แต่ละช่องสี `round(base * (1 - a) + overlay * a)`
  - `semantic.color.actionPressed` มาจาก `semanticColor.surface.action.actionPrimary` ผสมกับ `semanticColor.overlaySurface.action.actionPrimaryPressed` ของแต่ละ mode ใส่ comment ว่าทำไมต้องผสม: SDK แทนสีพื้นปุ่มทั้งสี แต่ Figma วางสีโปร่งใสทับ
  - `mergeConfig` ใส่ค่าใน `themes.modes.dark.overrides` และ error ถ้า token ชนกัน หรือ token ไปชนกับ group

- [ ] **Step 4: รัน test** คาดว่า PASS

- [ ] **Step 5: Commit** `Add Figma token to Universal JSON converter`

---

### Task 4: สร้าง config ของ BBL

**Files:**
- Create: `configs/design-system.bbl.base.json`, `packages/figma-tokens/scripts/build-config.mjs`
- Generate: `configs/design-system.bbl.json`
- Modify: `configs/design-system.schema.json` (`$defs.tokenOverrides.maxProperties`), `scripts/validate-config.ts`, `packages/figma-tokens/package.json`, `package.json`, `.github/workflows/ci.yml`
- Test: `tests/schema/bbl.test.mjs`

**Interfaces:**
- Consumes: `toUniversal`, `mergeConfig` จาก Task 3
- Produces: `pnpm tokens:build` ที่ root สร้าง `dist/` และ `configs/design-system.bbl.json`

- [ ] **Step 1: เขียน test ที่ยังไม่ผ่าน** และเพิ่มไฟล์นี้ใน script `test` ของ root

```js
test('the BBL config is valid and maps SDK names to Figma tokens', () => {
  const config = read('design-system.bbl.json');
  assert.equal(validateDesignSystem(config).ok, true);
  assert.equal(config.tokens.semantic.color.action.$value, '{semantic.semanticColor.surface.action.actionPrimary}');
  assert.deepEqual(Object.keys(config.themes.modes), ['light', 'dark']);
  assert.equal(JSON.stringify(config).includes('bblPrimative'), false);
});

test('renaming a mapped Figma token fails validation', () => {
  const config = read('design-system.bbl.json');
  const action = config.tokens.semantic.semanticColor.surface.action;
  action.renamed = action.actionPrimary;
  delete action.actionPrimary;
  assert.ok(validateDesignSystem(config).diagnostics.some((item) => item.code === 'TOKEN_REFERENCE_NOT_FOUND'));
});

test('a mode accepts more than 256 overrides', () => {
  const config = read('design-system.json');
  const token = config.tokens.primitive.color.blue;
  config.tokens.primitive.many = {};
  for (const group of ['a', 'b']) {
    config.tokens.primitive.many[group] = Object.fromEntries(Array.from({ length: 150 }, (_, i) => [`c${i}`, token]));
    for (let i = 0; i < 150; i++) config.themes.modes.dark.overrides[`primitive.many.${group}.c${i}`] = { $value: token.$value };
  }
  assert.equal(validateDesignSystem(config).ok, true);
});
```

- [ ] **Step 2: รัน `node --test tests/schema/bbl.test.mjs`** คาดว่า FAIL ทั้ง 3 ตัว

- [ ] **Step 3: แก้ `tokenOverrides.maxProperties` เป็น `1024`** ไม่แตะ `maxProperties` ตัวอื่น

- [ ] **Step 4: สร้างไฟล์ base** จากสำเนา `configs/design-system.json` แล้วแก้ตามนี้

| ส่วน | เปลี่ยนเป็น |
|---|---|
| `metadata` | name `bbl`, version `0.1.0` และแก้ description ให้ตรง |
| `primitive.color` | เหลือแค่ `transparent` |
| `primitive.font`, `primitive.breakpoint` | ลบ ฟอนต์ของ MUI จะมาจาก `typography.body` |
| `primitive.spacing`, `primitive.radius`, `semantic.color`, `semantic.typography`, `component.button.minHeight` | alias ตามตารางในหัวข้อ 4 ของ spec ไม่ใส่ `actionPressed` เพราะตัวแปลงสร้างให้ |
| สีใน `semantic.shadow` | `{semantic.semanticColor.utilities.shadow.shadow}` |
| `themes.modes` | `light` และ `dark` ที่มี `overrides: {}` |
| `breakpoints` | `sm`, `md`, `lg` → `{semantic.breakpoint.*}` และ `tablet` → `{semantic.breakpoint.md}` เพราะ playground ที่ใช้ร่วมกันยังเรียกชื่อ `tablet` |
| ปุ่ม: `base.label.typography` | `{semantic.typography.button}` |
| ปุ่ม: `responsive[].at` | `md` |
| ปุ่ม: compound ของ solid + neutral | พื้น `{semantic.semanticColor.surface.action.actionSecondary}` สี `label` และ `indicator` เป็น `{semantic.semanticColor.content.action.onActionSecondary}` |

- [ ] **Step 5: เขียน `build-config.mjs`** อ่าน `dist/json/*.json` กับไฟล์ base แล้วเขียน `configs/design-system.bbl.json` (JSON ย่อหน้า 2 ช่อง มีบรรทัดใหม่ท้ายไฟล์) จากนั้นตั้ง script
  - `@ds/tokens`: `"build": "node scripts/build.mjs && node scripts/build-config.mjs"`
  - root: `"tokens:build": "pnpm --filter @ds/tokens build"`
  - เพิ่ม `configs/design-system.bbl.json` ในรายการของ `scripts/validate-config.ts`

- [ ] **Step 6: ตรวจ**

```bash
pnpm tokens:build && pnpm validate:config
node --test tests/schema/bbl.test.mjs && pnpm test
node -e 'const c=require("./configs/design-system.bbl.json");console.log(Object.keys(c.themes.modes.dark.overrides).length)'   # 252
out=$(mktemp -d)
pnpm compile:design-system --web configs/design-system.bbl.json "$out/web"
pnpm compile:design-system --native configs/design-system.bbl.json "$out/native"
```

คาดว่า: ผ่านหมด และ compile ได้ครบ web, iOS, Android อ่าน warning ทุกตัวเทียบกับของ `design-system.json` แล้วรายงานตัวที่เพิ่มมา

- [ ] **Step 7: เพิ่มใน CI** ก่อน `pnpm validate:config`

```yaml
      - run: pnpm --filter @ds/tokens test
      - run: pnpm tokens:build
      - run: git diff --exit-code configs/design-system.bbl.json
```

- [ ] **Step 8: Commit** `Generate the BBL design system config from Figma tokens`

---

### Task 5: ต่อเข้า playground และลองสร้าง package

**Files:**
- Modify: `package.json`

**Interfaces:**
- Consumes: `pnpm tokens:build` จาก Task 4
- Produces: `pnpm dev:bbl`

- [ ] **Step 1: เพิ่ม script** `"dev:bbl": "pnpm tokens:build && pnpm compile:design-system --web configs/design-system.bbl.json && pnpm --filter playground-web dev --open /"`

- [ ] **Step 2: ตรวจในเบราว์เซอร์** รัน `pnpm dev:bbl` แล้วอ่าน computed style

| จุดที่ดู | Light | Dark |
|---|---|---|
| พื้นปุ่ม contained | `rgb(0, 100, 255)` | `rgb(53, 126, 248)` |
| พื้นปุ่มตอนกด | `rgb(0, 97, 248)` | `rgb(44, 117, 238)` |
| ฟอนต์ของปุ่ม | BBL Sans, 16px | เหมือนกัน |

ดูด้วยว่าปุ่ม neutral อ่านออก, console ไม่มี error และเก็บ screenshot ของทั้งสอง mode ให้เจ้าของดู ถ้าเครื่องไม่มีฟอนต์ BBL Sans หน้าจอจะใช้ sans-serif แทน ให้บอกในรายงาน

- [ ] **Step 3: ลองเปลี่ยนสีตั้งแต่ต้นทาง** แก้ `surface.action.actionPrimary` ใน `packages/figma-tokens/dtcg/semanticColor.Light.json` เป็น `#ff0000` รัน `pnpm dev:bbl` ใหม่ ปุ่มต้องเป็นสีแดง แล้วคืนค่าด้วย `git restore packages/figma-tokens/dtcg` และ `pnpm tokens:build` สุดท้าย `git status` ต้องเหลือแค่ `package.json`

- [ ] **Step 4: ลองสร้าง package** `pnpm package:build --config configs/design-system.bbl.json --version 0.1.0 --out-dir "$(mktemp -d)"` คาดว่าได้ไฟล์ `.tgz` และไม่มี error

- [ ] **Step 5: Commit** `Add a playground command for the BBL config`

---

### Task 6: ถอด MUI/RN ตัวเก่าและอัปเดตเอกสาร

**Files:**
- Delete: `packages/figma-tokens/src/`
- Modify: `packages/figma-tokens/{package.json,README.md,scripts/build.mjs,test/tokens.test.js}`, `eslint.config.mjs`
- Modify: `AGENTS.md`, `PROJECT_SPEC.md`, `README.md`, `docs/requirements/functional-requirements.md`, `docs/architecture/dependency-boundaries.md`, `.scratch/design-system/map.md`
- Create: `docs/architecture/decisions/0013-figma-token-source.md`

**Interfaces:**
- Produces: `@ds/tokens` export แค่ `.`, `./css/light.css` และ `./css/dark.css`

- [ ] **Step 1: ถอดโค้ด** ลบ `src/`, `toNative` และ output `dist/rn`, export `./mui` กับ `./rn`, test ของสองตัวนี้, `src` ใน `files`, peer dependency และ devDependency ของ MUI, Emotion, React ให้ `build.mjs` ลบ `dist/` ก่อนสร้าง จะได้ไม่มีไฟล์ RN เก่าค้าง

- [ ] **Step 2: เปลี่ยน constraint** ของ `layer:figma-tokens` ใน ESLint จาก `native` เป็น `framework` แล้วรัน `pnpm install`

- [ ] **Step 3: แก้กฎเรื่อง Figma** ใน `AGENTS.md` (ข้อ 1 และข้อสุดท้ายของหมวด 3), `PROJECT_SPEC.md` (หมวด 4.2, แผนภาพหมวด 5 และบรรทัด `Do not implement Figma integration.`) และ `functional-requirements.md` ให้ตรงกัน:
  - อยู่ใน scope: ดึง Figma variables และแปลงเป็น Universal JSON เฉพาะใน `packages/figma-tokens`
  - ยังอยู่นอก scope: Figma plugin, ดึง component จาก Figma, sync อัตโนมัติ
  - core, compiler และ adapter ห้ามพึ่ง Figma

- [ ] **Step 4: เขียน ADR 0013 และอัปเดตเอกสารที่เหลือ**
  - ADR: Figma เป็นต้นทางของค่า, ไฟล์ base เป็นเจ้าของ recipe และการจับคู่ชื่อ, ไฟล์ที่สร้างต้อง commit, limit ของ override เป็น 1024
  - README ของ root: `tokens:build`, `dev:bbl` และวิธีอัปเดตจาก Figma
  - README ของ `figma-tokens`: ตัดวิธีใช้ MUI/RN แล้วชี้ไปที่ SDK
  - `dependency-boundaries.md`: เพิ่มแถว Figma tokens ที่ไม่พึ่ง project อื่น
  - `map.md`: บันทึกว่ารวม repo แล้ว และแก้ path `tokens/`

- [ ] **Step 5: ตรวจทั้งหมด** รันคำสั่งของ Task 1 Step 1 อีกรอบ ตามด้วย `pnpm --filter @ds/tokens test`, `pnpm tokens:build` และ `git diff --exit-code configs/design-system.bbl.json` แล้วรัน `grep -rnE "ds/tokens/(mui|rn)|createDsTheme" --include=*.{md,js,mjs,ts,tsx,json} packages apps docs README.md AGENTS.md --exclude-dir=node_modules --exclude-dir=superpowers`

คาดว่า: ผลตรงกับก่อนรวม และ grep ไม่เจออะไร

- [ ] **Step 6: Commit** `Drop the old MUI and React Native token outputs`

---

## ส่งงาน

รายงานผลเทียบก่อน/หลังรวม, warning ใหม่ตอน compile, screenshot และสิ่งที่ยังไม่ได้ทดสอบ (มือถือจริง, ฟอนต์ BBL Sans) จากนั้นรอเจ้าของสั่ง push

เรื่องที่ต้องถาม designer อยู่ในหัวข้อสุดท้ายของ spec มีเพิ่มอีกข้อ: ตัวอักษรขาวบนปุ่มหลักใน dark (`#357ef8`) มี contrast ราว 3.8:1 ต่ำกว่าเกณฑ์ WCAG AA ที่ 4.5:1
