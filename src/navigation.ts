export type SitePage =
  | "inicio"
  | "observatorio"
  | "iglesias"
  | "demo-iglesias"
  | "shop"
  | "demo-shop"
  | "pedidos"
  | "demo-pedidos"
  | "talentos"
  | "demo-talentos"
  | "mi-talento"
  | "demo-mi-talento"
  | "solicitudes-talento"
  | "demo-solicitudes-talento"
  | "login"
  | "registro"
  | "cuenta"
  | "recuperar"
  | "confirmar"
  | "admin"
  | "demo";
const pages: Record<SitePage, [string, string]> = {
  inicio: ["/", "UJELAB.html"],
  observatorio: ["/observatorio/", "Observatorio.html"],
  iglesias: ["/iglesias/", "Iglesias.html"],
  "demo-iglesias": ["/demo/iglesias/", "Iglesias-demo.html"],
  shop: ["/shop/", "UJELAB-Shop.html"],
  "demo-shop": ["/demo/shop/", "UJELAB-Shop-demo.html"],
  pedidos: ["/shop/pedidos/", "Mis-pedidos.html"],
  "demo-pedidos": ["/demo/shop/pedidos/", "Mis-pedidos-demo.html"],
  talentos: ["/talentos/", "Talentos.html"],
  "demo-talentos": ["/demo/talentos/", "Talentos-demo.html"],
  "mi-talento": ["/talentos/mi-perfil/", "Mi-talento.html"],
  "demo-mi-talento": ["/demo/talentos/mi-perfil/", "Mi-talento-demo.html"],
  "solicitudes-talento": [
    "/talentos/solicitudes/",
    "Solicitudes-talentos.html",
  ],
  "demo-solicitudes-talento": [
    "/demo/talentos/solicitudes/",
    "Solicitudes-talentos-demo.html",
  ],
  login: ["/login/", "Acceso.html"],
  registro: ["/registro/", "Registro.html"],
  cuenta: ["/cuenta/", "Mi-cuenta.html"],
  recuperar: ["/recuperar/", "Recuperar.html"],
  confirmar: ["/auth/confirmar/", "Confirmar.html"],
  admin: ["/admin/", "Administracion.html"],
  demo: ["/demo/administracion/", "Administracion-demo.html"],
};
export function pageHref(page: SitePage, suffix = "") {
  const local =
    typeof window !== "undefined" && window.location.protocol === "file:";
  return pages[page][local ? 1 : 0] + suffix;
}
export function assetUrl(asset: string | { src: string }) {
  return typeof asset === "string" ? asset : asset.src;
}
export function afterLoginHref() {
  try {
    const allowed: Record<string, SitePage> = {
      shop: "shop",
      talentos: "talentos",
      "talento-perfil": "mi-talento",
      "talento-solicitudes": "solicitudes-talento",
    };
    const target = allowed[sessionStorage.getItem("ujelab-return") ?? ""];
    if (target) {
      sessionStorage.removeItem("ujelab-return");
      return pageHref(target);
    }
  } catch {}
  return pageHref("cuenta");
}
