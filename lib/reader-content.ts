import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { open, realpath } from "node:fs/promises";
import path from "node:path";

const allowed = new Map([
  ["adicional-periculosidade.html","f785503d634ea8e42f104fc9ad051bd88ed31f4e4e7684b7116f164edf6325ca"],
  ["adicional-insalubridade.html","77447df82036612af92a6e69f96a02944e322bf678f3b1c22140473d9662fb16"],
]);
const approved = new Map([
  ["adicional-periculosidade.html", ["Honestamente_Itamar_Volume_01_Revisao_08-12.html", "d505f294240a4df481126c4d04e95d42e3ece9c110874ccb042fddc383cfe5eb"]],
  ["adicional-insalubridade.html", ["Honestamente_Itamar_Volume_02_Revisao_08-12.html", "a7a736971ba490bdfe5bf50440b55d3fae15ec6b1167ddd86990c7086c05c891"]],
] as const);
// Outside the web root. Original manuscripts remain untouched for rollback.
const editorialRoot = "/home/u563920743/domains/honestamenteitamar.com.br/itamar-editorial-20261206";
const limit = 2 * 1024 * 1024;
const disallowed = /(?:^|\/)(?:public_html|public|hbuilds|\.next|nodejs)(?:\/|$)/i;

export async function readPrivateManuscript(name: string): Promise<string | null> {
  const revision = approved.get(name as "adicional-periculosidade.html" | "adicional-insalubridade.html");
  const onProductionHost = process.platform === "linux" &&
    (process.env.ASAAS_ENV === "production" ||
      process.cwd().startsWith("/home/u563920743/domains/honestamenteitamar.com.br/"));
  const fileName = onProductionHost && revision ? revision[0] : name;
  const expected = onProductionHost && revision ? revision[1] : allowed.get(name);
  // The hosted Node runtime can read its configured private directory across deployments.
  // Revised files have their own names and checksums; leave original files untouched.
  const dir = process.env.READER_CONTENT_DIR || (onProductionHost ? editorialRoot : undefined);
  if (!expected || !dir || !path.isAbsolute(dir) || disallowed.test(dir)) return null;
  try {
    const root = await realpath(dir);
    if (root === path.parse(root).root || disallowed.test(root)) return null;
    const file = path.join(root, fileName);
    const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.size < 1 || info.size > limit) return null;
      const bytes = Buffer.alloc(info.size);
      let size = 0;
      while (size < bytes.length) {
        const {bytesRead} = await handle.read(bytes,size,bytes.length-size,size);
        if (!bytesRead) return null;
        size += bytesRead;
      }
      if ((await handle.stat()).size !== size) return null;
      const html = bytes.toString("utf8");
      const rawHash = createHash("sha256").update(bytes).digest("hex");
      // The provider's editor can store the exact approved revision with CRLF.
      // Accept only the pinned checksum, allowing that line-ending conversion on approved revisions.
      const matchesApproved = onProductionHost && Boolean(revision) &&
        createHash("sha256").update(html.replace(/\r\n/g, "\n"), "utf8").digest("hex") === expected;
      if (rawHash !== expected && !matchesApproved) return null;
      return /<\/body\s*>/i.test(html) ? html : null;
    } finally { await handle.close(); }
  } catch { return null; }
}
