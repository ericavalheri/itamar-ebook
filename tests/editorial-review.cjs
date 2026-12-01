const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
let identity, failure = false, reads = [];
const load = Module._load;
const ext = Module._extensions[".ts"];
try {
  Module._extensions[".ts"] = (module, filename) => module._compile(
    ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: {module:ts.ModuleKind.CommonJS} }).outputText, filename);
  Module._load = function(name, parent, ...args) {
    if (name === "@/lib/admin-accounts") return {adminIdentity:async () => identity};
    if (name === "@/lib/reader-content") return {readPrivateManuscript:async file => {
      reads.push(file);
      return failure ? null : `<html><body><h1>${file}</h1><script>0</script></body></html>`;
    }};
    if (name.startsWith("@/")) name = path.resolve(__dirname, "..", name.slice(2) + ".ts");
    return load.call(this,name,parent,...args);
  };
  var {GET} = require("../app/admin/revisao/[slug]/route.ts");
} finally {
  Module._load = load;
  Module._extensions[".ts"] = ext;
}
const request = new Request("https://example.invalid/admin/revisao");
const get = slug => GET(request, {params:Promise.resolve({slug})});

test("editorial titles require admin authentication before reading any content", async () => {
  identity = null;
  reads = [];
  for (const slug of ["adicional-periculosidade","adicional-insalubridade"]) {
    const r = await get(slug);
    assert.equal(r.status,303);
    assert.equal(r.headers.get("location"),"/admin/login");
    assert.equal(r.headers.get("cache-control"),"private, no-store");
  }
  assert.deepEqual(reads,[]);
});

test("authorized team can view only the two catalog manuscripts privately without orders", async () => {
  identity = {role:"operator"};
  reads = [];
  for (const slug of ["adicional-periculosidade","adicional-insalubridade"]) {
    const r = await get(slug);
    assert.equal(r.status,200);
    assert.equal(r.headers.get("cache-control"),"private, no-store");
    const nonce = r.headers.get("content-security-policy").match(/'nonce-([A-Za-z0-9_-]+)'/)[1];
    const html = await r.text();
    assert.ok(html.includes(`<h1>${slug}.html</h1>`));
    assert.ok(html.includes(`<script nonce="${nonce}">`));
    assert.ok(html.includes("Voltar aos volumes em revisão"));
  }
  assert.deepEqual(reads,["adicional-periculosidade.html","adicional-insalubridade.html"]);
  assert.equal((await get("outro")).status,404);
  assert.equal(reads.length,2);
  failure = true;
  assert.equal((await get("adicional-insalubridade")).status,503);
});
