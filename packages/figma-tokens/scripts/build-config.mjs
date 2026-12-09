// dist/json/ + configs/design-system.bbl.base.json -> configs/design-system.bbl.json, the input of the SDK compiler.

import { readFile, writeFile } from "node:fs/promises";
import { mergeConfig, toUniversal } from "./universal.mjs";

const CONFIGS = new URL("../../../configs/", import.meta.url);
const readJson = async (url) => JSON.parse(await readFile(url, "utf8"));

const light = await readJson(new URL("../dist/json/light.json", import.meta.url));
const dark = await readJson(new URL("../dist/json/dark.json", import.meta.url));
const base = await readJson(new URL("design-system.bbl.base.json", CONFIGS));

const config = mergeConfig(base, toUniversal(light, dark));
await writeFile(new URL("design-system.bbl.json", CONFIGS), JSON.stringify(config, null, 2) + "\n");
console.log("Wrote configs/design-system.bbl.json");
