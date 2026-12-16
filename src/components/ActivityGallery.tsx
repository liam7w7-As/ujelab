'use client'

import { useRef, useState } from 'react'
import { ArrowUpRight, Camera, ChevronLeft, ChevronRight, Church, HandHeart, UsersRound, X } from 'lucide-react'
import { activities } from '../content/actividades'

const icons = [UsersRound, Church, HandHeart]

export default function ActivityGallery() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(0)
  const photos = activities.filter((a) => a.src)
  const photo = photos[index]
  const show = (src: string) => {
    setIndex(photos.findIndex((a) => a.src === src))
    dialog.current?.showModal()
  }
  const move = (step: number) => setIndex((i) => (i + step + photos.length) % photos.length)
  return (
    <>
      <div className="activity-grid">
        {activities.map((activity, i) => {
          const Icon = icons[i % icons.length]
          const art = (
            <>
              <div className={'activity-art art-' + i}>
                {activity.src ? (
                  <img src={activity.src} alt={activity.alt} loading="lazy" width="640" height="480" />
                ) : (
                  <>
                    <div className="art-disc" />
                    <div className="art-line" />
                    <div className="art-dots" />
                    <Icon className="art-icon" size={72} strokeWidth={1.2} />
                    <span className="art-word">{['JUNTOS', 'CRECEMOS', 'SERVIMOS'][i % 3]}</span>
                  </>
                )}
                {activity.src && (
                  <span className="photo-open">
                    <ArrowUpRight size={20} />
                  </span>
                )}
              </div>
              <div className="activity-caption">
                <span className="activity-number">0{i + 1}</span>
                <div>
                  <h3>{activity.title}</h3>
                  <p>{activity.description}</p>
                </div>
              </div>
            </>
          )
          return activity.src ? (
            <button
              className="activity-card has-photo"
              key={activity.id}
              onClick={() => show(activity.src!)}
              aria-label={'Ver fotografía. ' + activity.title}
            >
              {art}
            </button>
          ) : (
            <article className="activity-card" key={activity.id}>
              {art}
            </article>
          )
        })}
      </div>
      {!photos.length && (
        <p className="gallery-soon">
          <Camera size={17} />
          Pronto compartiremos fotografías de nuestras actividades.
        </p>
      )}
      <dialog
        className="photo-dialog"
        ref={dialog}
        aria-label="Fotografías de actividades de UJELAB"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1)
          if (e.key === 'ArrowLeft') move(-1)
        }}
      >
        {photo && (
          <div className="photo-view">
            <button
              className="photo-close"
              aria-label="Cerrar fotografía"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
            <img src={photo.src!} alt={photo.alt} />
            <div>
              <h3>{photo.title}</h3>
              {photos.length > 1 && (
                <span>
                  <button aria-label="Foto anterior" onClick={() => move(-1)}>
                    <ChevronLeft />
                  </button>
                  {index + 1} / {photos.length}
                  <button aria-label="Foto siguiente" onClick={() => move(1)}>
                    <ChevronRight />
                  </button>
                </span>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}
