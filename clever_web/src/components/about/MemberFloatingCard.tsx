import React, { useRef } from 'react'
import { Link } from 'react-router-dom'
import { initialsOf } from './MemberCard'
import { warmMember } from './preload'
import { CAREER } from './types'
import type { TeamMember } from './types'

export interface MemberFloatingCardProps {
  member: TeamMember | null
  isLead: boolean
  currentIndex: number | null
  total: number
  isMobile: boolean
  cardRef: React.RefObject<HTMLDivElement | null>
  onClose: () => void
  onPrev: () => void
  onNext: () => void
}

const DEFAULT_DESCRIPTION = 'Integrante y contribuidor activo del ecosistema Cleverkor.'

export const MemberFloatingCard: React.FC<MemberFloatingCardProps> = ({
  member,
  isLead,
  currentIndex,
  total,
  isMobile,
  cardRef,
  onClose,
  onPrev,
  onNext,
}) => {
  const touchStartYRef = useRef<number | null>(null)

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isMobile || e.touches.length !== 1) return
    touchStartYRef.current = e.touches[0].clientY
  }

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isMobile || touchStartYRef.current === null || e.changedTouches.length === 0) return
    const deltaY = e.changedTouches[0].clientY - touchStartYRef.current
    touchStartYRef.current = null
    if (deltaY > 56) {
      onClose()
    }
  }

  // On mobile, unmount cleanly when no member is selected; on desktop keep DOM node mounted for ref positioning
  if (isMobile && !member) {
    return null
  }

  const initials = member ? initialsOf(member.name) : ''
  const avatarPhoto = member?.detailPhoto || member?.photo
  const accent = member?.color || '#38bdf8'
  const description = member?.description?.trim() || DEFAULT_DESCRIPTION

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-modal={isMobile ? true : undefined}
      aria-label={member ? `Perfil de ${member.name}` : 'Detalle del integrante'}
      aria-hidden={!member}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ '--m': accent } as React.CSSProperties}
      className={isMobile ? 'ab-sheet' : 'ab-float-card'}
    >
      {isMobile && <div className="ab-sheet-handle" aria-hidden="true" />}

      {member && (
        <>
          <div className="ab-float-head">
            <div className="ab-float-avatar" aria-hidden={!avatarPhoto}>
              {avatarPhoto ? (
                <img
                  src={avatarPhoto}
                  alt={member.name}
                  decoding="async"
                  className="ab-float-avatar-img"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>

            <div className="ab-float-ident">
              <div className="ab-float-badges">
                <span className={isLead ? 'ab-badge ab-badge-lead' : 'ab-badge'}>
                  {isLead ? 'Lead' : 'Contribuidor'}
                </span>
                {currentIndex !== null && (
                  <span className="ab-float-counter">
                    {currentIndex + 1} / {total}
                  </span>
                )}
              </div>
              <h2 className="ab-float-name">{member.name}</h2>
              <p className="ab-float-career">{member.career || CAREER}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="ab-float-close"
              aria-label="Cerrar y volver a la esfera"
              title="Volver a la esfera (Esc)"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>

          <p className="ab-float-desc">{description}</p>

          <div className="ab-float-links">
            {member.email ? (
              <a href={`mailto:${member.email}`} className="ab-float-link">
                <i className="fa-solid fa-envelope" aria-hidden="true" />
                <span>Correo</span>
              </a>
            ) : (
              <span className="ab-float-link ab-float-link-disabled" aria-disabled="true">
                <i className="fa-solid fa-envelope" aria-hidden="true" />
                <span>Sin correo</span>
              </span>
            )}

            {member.linkedin ? (
              <a
                href={member.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="ab-float-link"
              >
                <i className="fa-brands fa-linkedin" aria-hidden="true" />
                <span>LinkedIn</span>
              </a>
            ) : (
              <span className="ab-float-link ab-float-link-disabled" aria-disabled="true">
                <i className="fa-brands fa-linkedin" aria-hidden="true" />
                <span>Sin LinkedIn</span>
              </span>
            )}

            <Link
              to={`/conocenos/${member.slug}`}
              onPointerEnter={() => warmMember(member)}
              onFocus={() => warmMember(member)}
              className="ab-float-link ab-float-link-primary"
            >
              <span>Ver perfil</span>
              <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </Link>
          </div>

          <div className="ab-float-nav">
            <button type="button" onClick={onPrev} className="ab-float-nav-btn">
              <i className="fa-solid fa-chevron-left" aria-hidden="true" />
              <span>Anterior</span>
            </button>
            <button type="button" onClick={onNext} className="ab-float-nav-btn">
              <span>Siguiente</span>
              <i className="fa-solid fa-chevron-right" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
