import { ImageResponse } from "next/og";
import { brandImages, ShieldImage } from "../../brand-image";
export const dynamic = "force-static";
export async function GET() {
  const brands = await brandImages();
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        background: "#102e52",
        borderRadius: 12,
      }}
    >
      <ShieldImage src={brands.ujelab} size={54} />
    </div>,
    { width: 64, height: 64 },
  );
}
