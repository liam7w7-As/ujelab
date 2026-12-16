import { readFile } from "node:fs/promises";
import { join } from "node:path";
export async function brandImages() {
  const [inela, ujelab] = await Promise.all(
    ["inela.png", "ujelab-escudo.png"].map((name) =>
      readFile(join(process.cwd(), "src/assets", name)),
    ),
  );
  return {
    inela: "data:image/png;base64," + inela.toString("base64"),
    ujelab: "data:image/png;base64," + ujelab.toString("base64"),
  };
}
export function ShieldImage({
  src,
  size = 120,
}: {
  src: string;
  size?: number;
}) {
  const scale = size / 505;
  return (
    <div
      style={{
        display: "flex",
        width: 464 * scale,
        height: size,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <img
        src={src}
        alt="UJELAB"
        width={744 * scale}
        height={1052 * scale}
        style={{ position: "absolute", left: 6 * scale, top: -225 * scale }}
      />
    </div>
  );
}
