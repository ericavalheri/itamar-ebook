import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { open, realpath } from "node:fs/promises";
import path from "node:path";

const allowed = new Map([
  ["adicional-periculosidade.html","f785503d634ea8e42f104fc9ad051bd88ed31f4e4e7684b7116f164edf6325ca"],
  ["adicional-insalubridade.html","77447df82036612af92a6e69f96a02944e322bf678f3b1c22140473d9662fb16"],
]);
const approved = new Map([
  ["adicional-periculosidade.html", ["Honestamente_Itamar_Volume_01_Revisao_06-12.html", "7159655f25a729dda8708096492e10144f98e7ad017330eb6500568e0baa0933"]],
  ["adicional-insalubridade.html", ["Honestamente_Itamar_Volume_02_Revisao_06-12.html", "9647d72f35e6400bd8e052393f165ca7c2ecee49add62ff480c0989b8c1fbbae"]],
] as const);
// Outside the web root. Original manuscripts remain untouched for rollback.
const editorialRoot = "/home/u563920743/domains/honestamenteitamar.com.br/itamar-editorial-20261206";
const limit = 2 * 1024 * 1024;
const disallowed = /(?:^|\/)(?:public_html|public|hbuilds|\.next|nodejs)(?:\/|$)/i;

export async function readPrivateManuscript(name: string): Promise<string | null> {
  const revision = approved.get(name as "adicional-periculosidade.html" | "adicional-insalubridade.html");
  const onProductionHost = process.platform === "linux" &&
    process.cwd().startsWith("/home/u563920743/domains/honestamenteitamar.com.br/");
  const fileName = onProductionHost && revision ? revision[0] : name;
  const expected = onProductionHost && revision ? revision[1] : allowed.get(name);
  const dir = onProductionHost ? editorialRoot : process.env.READER_CONTENT_DIR;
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
      if ((await handle.stat()).size !== size || createHash("sha256").update(bytes).digest("hex") !== expected) return null;
      const html = bytes.toString("utf8");
      return /<\/body\s*>/i.test(html) ? html : null;
    } finally { await handle.close(); }
  } catch { return null; }
}
