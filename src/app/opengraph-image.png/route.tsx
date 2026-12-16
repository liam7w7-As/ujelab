import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { brandImages, ShieldImage } from "../../brand-image";
export const dynamic = "force-static";
const fonts = await Promise.all(
  ([400, 700] as const).map(async (weight) => ({
    name: "Montserrat",
    data: new Uint8Array(
      await readFile(
        join(
          process.cwd(),
          `node_modules/@fontsource/montserrat/files/montserrat-latin-${weight}-normal.woff`,
        ),
      ),
    ).buffer,
    weight,
    style: "normal" as const,
  })),
);
export async function GET() {
  const brands = await brandImages();
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        background: "#102e52",
        color: "#ffffff",
        fontFamily: "Montserrat",
        padding: "54px 66px",
        position: "relative",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <img src={brands.inela} alt="INELA" width={100} height={100} />
        <div
          style={{
            display: "flex",
            height: 80,
            width: 1,
            background: "#ffffff44",
          }}
        />
        <ShieldImage src={brands.ujelab} size={106} />
        <div
          style={{ display: "flex", flexDirection: "column", marginLeft: 10 }}
        >
          <span style={{ fontSize: 39, fontWeight: 700 }}>UJELAB</span>
          <span style={{ fontSize: 19, color: "#d1b878", marginTop: 7 }}>
            Juventud Los Amigos · Bolivia
          </span>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 48,
          fontSize: 67,
          fontWeight: 700,
          letterSpacing: -2,
          lineHeight: 1.1,
          maxWidth: 1000,
        }}
      >
        Una fe. Una juventud.
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 67,
          fontWeight: 700,
          letterSpacing: -2,
          color: "#e2c581",
          marginTop: 7,
        }}
      >
        Toda Bolivia.
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 30,
          fontSize: 25,
          color: "#d8e3ee",
        }}
      >
        Conectados para servir.
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 66,
          bottom: 43,
          right: 66,
          borderTop: "1px solid #ffffff33",
          paddingTop: 22,
          fontSize: 19,
          color: "#d4e0ed",
        }}
      >
        Nuestra comunidad · Observatorio juvenil · Iglesias · Shop · Talentos
      </div>
    </div>,
    { width: 1200, height: 630, fonts },
  );
}
