import { useId } from 'react'
import inela from '../assets/inela.png'
import ujelab from '../assets/ujelab-escudo.png'
import { assetUrl, pageHref } from '../navigation'

export function UjelabMark({
  className = '',
  decorative = false,
}: {
  className?: string
  decorative?: boolean
}) {
  const title = useId()
  // El encuadre retira solo margen transparente. El escudo se conserva entero.
  return (
    <svg
      className={className}
      viewBox="-6 225 464 505"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-labelledby={decorative ? undefined : title}
    >
      {!decorative && <title id={title}>Escudo de UJELAB</title>}
      <image href={assetUrl(ujelab)} x="0" y="0" width="744" height="1052" />
    </svg>
  )
}

export function InstitutionBrand() {
  return (
    <a className="institution-brand" href={pageHref('inicio')} aria-label="INELA y UJELAB. Ir al inicio">
      <span className="institution-emblems">
        <img src={assetUrl(inela)} width="56" height="56" alt="INELA" />
        <span className="emblem-divider" aria-hidden="true" />
        <UjelabMark className="emblem-uje" />
      </span>
      <span className="institution-name">
        <strong>UJELAB</strong>
        <small>Juventud Los Amigos · Bolivia</small>
      </span>
    </a>
  )
}

export function InelaMark({ className = '' }: { className?: string }) {
  return (
    <img
      className={className}
      src={assetUrl(inela)}
      width="70"
      height="70"
      alt="Escudo de INELA"
      loading="lazy"
    />
  )
}
