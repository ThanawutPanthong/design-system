// Fails with renewal steps when FIGMA_TOKEN is missing or Figma no longer accepts it. The Figma pull workflow runs it
// first, because personal access tokens expire after at most 90 days.
// Run: FIGMA_TOKEN=<token> node scripts/check-figma-token.mjs

import { API, FILE_KEY } from "./figma-file.mjs";

const RENEW = `To renew it:
  1. In Figma, open Settings > Security > Personal access tokens and generate a token with the scopes
     file_variables:read, file_content:read, library_content:read.
  2. In GitHub, open the repository's Settings > Secrets and variables > Actions and set FIGMA_TOKEN to the new token.
     On your own machine, export FIGMA_TOKEN instead.`;

const token = process.env.FIGMA_TOKEN;
if (!token) fail("FIGMA_TOKEN is missing.");

// The same request the fetch starts with, so it also checks the variables scope and access to the file.
const res = await fetch(`${API}/files/${FILE_KEY}/variables/local`, { headers: { "X-Figma-Token": token } });
if (res.status === 401 || res.status === 403) fail(`Figma rejected FIGMA_TOKEN (${res.status}: ${await res.text()}). It has probably expired.`);
if (!res.ok) {
  console.error(`Figma API ${res.status}: ${await res.text()}`);
  process.exit(1);
}
console.log("FIGMA_TOKEN works.");

function fail(message) {
  console.error(`${message}\n${RENEW}`);
  process.exit(1);
}
