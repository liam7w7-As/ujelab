import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import { publicEnvironment } from "./public-env.mjs";
const pages = [
  {
    file: "Talentos",
    component: "talentos/Directory",
    title: "Red de talentos | UJELAB",
  },
  {
    file: "Talentos-demo",
    component: "talentos/Directory",
    named: "DemoTalentDirectory",
    title: "Red de talentos · Demostración",
  },
  {
    file: "Mi-talento",
    component: "talentos/Mine",
    title: "Mi perfil de talento | UJELAB",
  },
  {
    file: "Mi-talento-demo",
    component: "talentos/Mine",
    named: "DemoMyTalent",
    title: "Mi perfil de talento · Demostración",
  },
  {
    file: "Solicitudes-talentos",
    component: "talentos/Requests",
    title: "Mis solicitudes | UJELAB",
  },
  {
    file: "Solicitudes-talentos-demo",
    component: "talentos/Requests",
    named: "DemoTalentRequests",
    title: "Mis solicitudes · Demostración",
  },
  { file: "UJELAB-Shop", component: "shop/Shop", title: "UJELAB Shop" },
  {
    file: "UJELAB-Shop-demo",
    component: "shop/Shop",
    named: "DemoShop",
    title: "UJELAB Shop · Demostración",
  },
  {
    file: "Mis-pedidos",
    component: "shop/Orders",
    title: "Mis pedidos | UJELAB Shop",
  },
  {
    file: "Mis-pedidos-demo",
    component: "shop/Orders",
    named: "DemoOrders",
    title: "Mis pedidos · Demostración",
  },
  {
    file: "UJELAB",
    component: "Landing",
    title: "UJELAB | Juventud Los Amigos de Bolivia",
  },
  {
    file: "Observatorio",
    component: "Portal",
    title: "Observatorio Juvenil | UJELAB",
  },
  {
    file: "Iglesias",
    component: "iglesias/Directory",
    title: "Iglesias Los Amigos en Bolivia | UJELAB",
  },
  {
    file: "Iglesias-demo",
    component: "iglesias/Directory",
    named: "DemoChurchDirectory",
    title: "Demostración de iglesias | UJELAB",
  },
  {
    file: "Acceso",
    component: "auth/AuthPages",
    named: "AuthPage",
    props: 'mode="login"',
    title: "Iniciar sesión | UJELAB",
  },
  {
    file: "Registro",
    component: "auth/AuthPages",
    named: "AuthPage",
    props: 'mode="registro"',
    title: "Crear cuenta | UJELAB",
  },
  {
    file: "Mi-cuenta",
    component: "auth/AuthPages",
    named: "AccountPage",
    title: "Mi cuenta | UJELAB",
  },
  {
    file: "Recuperar",
    component: "auth/AuthPages",
    named: "AuthPage",
    props: 'mode="recuperar"',
    title: "Recuperar acceso | UJELAB",
  },
  {
    file: "Confirmar",
    component: "auth/AuthPages",
    named: "ConfirmPage",
    title: "Confirmar acceso | UJELAB",
  },
  {
    file: "Administracion",
    component: "admin/AdminPages",
    title: "Administración | UJELAB",
  },
  {
    file: "Administracion-demo",
    component: "admin/AdminPages",
    named: "DemoAdminPage",
    title: "Demostración de administración | UJELAB",
  },
];
const define = {
  "process.env.NODE_ENV": '"production"',
  ...publicEnvironment(),
};
await mkdir("vista-previa", { recursive: true });
for (const page of pages) {
  const imported = page.named ? "{" + page.named + " as App}" : "App";
  const bundle = await build({
    stdin: {
      contents: `import {createRoot} from 'react-dom/client';import ${imported} from './src/${page.component}';import SessionProvider from './src/auth/SessionProvider';import SkipToContent from './src/components/SkipToContent';import './src/app/portal.css';import './src/app/home.css';import './src/app/observatory.css';import './src/app/account.css';import './src/app/admin.css';import 'leaflet/dist/leaflet.css';import './src/app/churches.css';import './src/app/shop.css';import './src/app/talents.css';import './src/app/status.css';import './src/app/gallery.css';import './src/app/charts.css';import './src/app/presentation.css';import './src/app/organization.css';createRoot(document.getElementById('app')).render(<SessionProvider><SkipToContent/><App ${page.props ?? ""}/></SessionProvider>);`,
      loader: "tsx",
      resolveDir: process.cwd(),
    },
    define,
    jsx: "automatic",
    bundle: true,
    minify: true,
    write: false,
    outfile: "bundle.js",
    loader: {
      ".png": "dataurl",
      ".jpg": "dataurl",
      ".webp": "dataurl",
      ".woff2": "dataurl",
    },
  });
  const get = (ext) =>
    bundle.outputFiles.find((x) => x.path.endsWith(ext)).text;
  const html =
    '<!doctype html><html lang="es-BO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#102e52"><title>' +
    page.title +
    "</title><style>" +
    get(".css") +
    '</style></head><body><div id="app"></div><script>' +
    get(".js").replaceAll(
      "</script",
      "<" + String.fromCharCode(92) + "/script",
    ) +
    "</script></body></html>";
  await writeFile("vista-previa/" + page.file + ".html", html);
}
console.log(pages.length + " vistas de revisión generadas.");
