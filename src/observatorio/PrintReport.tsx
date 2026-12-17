import {
  census,
  Filters,
  Result,
  filterDescriptions,
  pct,
  onlyUnreported,
  unreportedNames,
} from "./engine";
import { themes, fields } from "./schema";
import { Compared } from "./Comparison";
import DistrictDataNotice from "./DistrictDataNotice";

export default function PrintReport({
  result,
  filters,
  query,
  comparisons,
  metric,
}: {
  result: Result;
  filters: Filters;
  query: string;
  comparisons?: Compared[];
  metric: number;
}) {
  const descriptions = filterDescriptions(
    comparisons ? { ...filters, 2: [] } : filters,
    query,
  );
  const groups = comparisons ?? [
    {
      id: -1,
      name: "Consulta seleccionada",
      result,
      unreported: onlyUnreported(filters),
    },
  ];
  return (
    <div className="print-report">
      {groups.map((group) => (
        <div key={group.id} className="print-group">
          <div className="print-heading">
            <b>INELA · UJELAB</b>
            <span>Observatorio Juvenil</span>
          </div>
          <h1>
            {comparisons
              ? "Comparativa distrital · " + group.name
              : "Resultados del censo"}
          </h1>
          <p className="print-base">
            {group.unreported
              ? "Información del distrito pendiente de recepción."
              : `${group.result.total} respuestas en el grupo · Censo nacional de ${census.total} respuestas.`}
          </p>
          <p className="print-filters">
            {descriptions.length
              ? descriptions.join(" · ")
              : "Todos los registros del censo."}
          </p>
          {(group.unreported ||
            (!comparisons && unreportedNames(filters).length > 0)) && (
            <DistrictDataNotice
              names={comparisons ? [group.name] : unreportedNames(filters)}
            />
          )}
          {!group.unreported &&
            (comparisons
              ? [
                  {
                    key: "comparacion",
                    label: fields[metric].label,
                    fields: [metric],
                  },
                ]
              : themes
            ).map((theme) => (
              <section className="print-section" key={theme.key}>
                <h2>{theme.label}</h2>
                <div className="print-distributions">
                  {theme.fields.map((field) => {
                    const bins = group.result.distributions[field],
                      visible = bins.slice(0, 10),
                      rest = bins.slice(10).reduce((s, b) => s + b.n, 0);
                    return (
                      <article key={field}>
                        <h3>{fields[field].label}</h3>
                        <table>
                          <thead>
                            <tr>
                              <th>Respuesta</th>
                              <th>Total</th>
                              <th>%</th>
                            </tr>
                          </thead>
                          <tbody>
                            {visible.map((b) => (
                              <tr key={b.id}>
                                <td>{b.name}</td>
                                <td>{b.n}</td>
                                <td>{pct(b.n, group.result.total)}</td>
                              </tr>
                            ))}
                            {rest > 0 && (
                              <tr>
                                <td>
                                  Otras respuestas ({bins.length - 10}{" "}
                                  categorías)
                                </td>
                                <td>{rest}</td>
                                <td>{pct(rest, group.result.total)}</td>
                              </tr>
                            )}
                            {!bins.length && (
                              <tr>
                                <td>Sin coincidencias</td>
                                <td>0</td>
                                <td>—</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          <p className="print-source">
            Fuente · Censo físico anónimo de UJELAB. Porcentajes sobre la base
            de cada grupo, redondeados a un decimal. El CSV conserva todas las
            categorías.
          </p>
        </div>
      ))}
    </div>
  );
}
