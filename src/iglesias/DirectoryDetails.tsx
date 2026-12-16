import { useEffect, useRef } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  Church,
  Compass,
  MapPin,
  Navigation,
  ShieldCheck,
  X,
} from "lucide-react";
import { pageHref } from "../navigation";
import {
  CensusReference,
  PublicChurch,
  googleDirectionsUrl,
  googlePlaceUrl,
  kindNames,
} from "./model";
import { writeQuery } from "../observatorio/engine";
export function referenceObservatoryLink(r: CensusReference) {
  const districtId = (r.key.match(/-d(\d+)-i/) ?? [])[1];
  return pageHref(
    "observatorio",
    "?" +
      writeQuery(
        {
          2: districtId === undefined ? [] : [Number(districtId)],
          6: [r.field_id],
        },
        "",
        1,
        "tabla",
      ),
  );
}
export default function DirectoryDetails({
  church,
  reference,
  onClose,
  adminLink,
}: {
  church?: PublicChurch;
  reference?: CensusReference;
  onClose: () => void;
  adminLink: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const name = church?.name ?? reference!.label;
  return (
    <dialog
      ref={dialog}
      className="church-detail-dialog"
      aria-labelledby="church-detail-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <span className="church-detail-icon">
          <Church size={26} />
        </span>
        <button onClick={onClose} aria-label="Cerrar ficha">
          <X size={21} />
        </button>
        <span className="church-eyebrow">
          {church ? "IGLESIAS LOS AMIGOS" : "REFERENCIA DEL CENSO"}
        </span>
        <h2 id="church-detail-title">{name}</h2>
        <p>
          {church?.district_name ?? reference?.district_name}
          {church?.society_name ? " · " + church.society_name : ""}
        </p>
      </header>
      <div className="church-detail-body">
        {church ? (
          <>
            <div className="church-detail-verified">
              <ShieldCheck size={17} />
              Ubicación confirmada
              {church.reviewed_at && (
                <span>
                  ·{" "}
                  {new Date(church.reviewed_at).toLocaleDateString("es-BO", {
                    timeZone: "America/La_Paz",
                    dateStyle: "medium",
                  })}
                </span>
              )}
            </div>
            <dl className="church-detail-facts">
              <div>
                <dt>
                  <Church size={16} />
                  Organización
                </dt>
                <dd>{kindNames[church.kind]}</dd>
              </div>
              <div>
                <dt>
                  <MapPin size={16} />
                  Dónde estamos
                </dt>
                <dd>
                  {[church.address, church.municipality, church.department]
                    .filter(Boolean)
                    .join(" · ") || "Dirección por completar"}
                </dd>
              </div>
              {church.schedule && (
                <div>
                  <dt>
                    <CalendarClock size={16} />
                    Reuniones y horarios
                  </dt>
                  <dd>{church.schedule}</dd>
                </div>
              )}
              <div>
                <dt>
                  <Compass size={16} />
                  Coordenadas del punto
                </dt>
                <dd>
                  {church.latitude?.toFixed(6)}, {church.longitude?.toFixed(6)}
                </dd>
              </div>
            </dl>
            {church.description && (
              <p className="church-detail-description">{church.description}</p>
            )}
            <div className="church-detail-actions">
              <a
                href={googleDirectionsUrl(church)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Navigation size={17} />
                Cómo llegar
                <ArrowUpRight size={16} />
              </a>
              <a
                href={googlePlaceUrl(church)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir Google Maps
                <ArrowUpRight size={16} />
              </a>
            </div>
          </>
        ) : (
          reference && (
            <>
              <div className="church-reference-note">
                <MapPin size={20} />
                <div>
                  <strong>Ubicación pendiente de confirmar</strong>
                  <p>
                    Este nombre procede del censo y puede incluir el de una
                    sociedad de jóvenes. Su nombre institucional, dirección y
                    punto en el mapa deben verificarse con el distrito.
                  </p>
                </div>
              </div>
              <dl className="church-detail-facts">
                <div>
                  <dt>Distrito del censo</dt>
                  <dd>{reference.district_name}</dd>
                </div>
                <div>
                  <dt>Departamento declarado</dt>
                  <dd>{reference.departments.join(" / ")}</dd>
                </div>
                <div>
                  <dt>Tipo declarado</dt>
                  <dd>{reference.types.join(" / ")}</dd>
                </div>
              </dl>
              <a
                className="church-reference-census"
                href={referenceObservatoryLink(reference)}
              >
                Consultar esta referencia en el censo
                <ArrowUpRight size={15} />
              </a>
            </>
          )
        )}
        <p className="church-detail-help">
          Los responsables distritales pueden{" "}
          <a href={adminLink}>actualizar las fichas desde la administración</a>.
        </p>
      </div>
    </dialog>
  );
}
