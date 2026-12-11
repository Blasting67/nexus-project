import React, { useMemo, useRef } from 'react'
import { MemberCard, initialsOf } from '../components/about/MemberCard'
import { MemberFloatingCard } from '../components/about/MemberFloatingCard'
import { LEAD, MEMBERS, TEAM } from '../components/about/members'
import { AboutSphereCanvas } from '../components/about/scene/AboutSphereCanvas'
import { CAREER } from '../components/about/types'
import type { TeamMember } from '../components/about/types'
import { useAboutScene } from '../components/about/useAboutScene'
import { usePlatform } from '../context/PlatformContext'
import '../components/about/about.css'

/**
 * Returns a clean short label for each 3D cube (first name, or "First L." when two people share a first name).
 */
function buildShortLabels(members: TeamMember[]): string[] {
  const firstCounts = new Map<string, number>()
  const partsList = members.map((m) => m.name.trim().split(/\s+/))
  for (const parts of partsList) {
    const first = (parts[0] || '').toLowerCase()
    firstCounts.set(first, (firstCounts.get(first) ?? 0) + 1)
  }

  return partsList.map((parts) => {
    const first = parts[0] || ''
    if ((firstCounts.get(first.toLowerCase()) ?? 0) > 1 && parts[1]) {
      return `${first} ${parts[1][0].toUpperCase()}.`
    }
    return first
  })
}

export const AboutPage: React.FC = () => {
  const cardRef = useRef<HTMLDivElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([])
  const { user } = usePlatform()
  const themeKey = `${user.theme || 'light'}:${user.accentColor || ''}`
  const shortLabels = useMemo(() => buildShortLabels(MEMBERS), [])

  const {
    selectedIndex,
    selectedMember,
    hoveredMember,
    webglAvailable,
    isMobile,
    reducedMotion,
    selectMember,
    setHoveredIndex,
    clearSelection,
    selectNext,
    selectPrev,
    handleWebGLUnavailable,
  } = useAboutScene(MEMBERS)

  if (!webglAvailable) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <section aria-label="Equipo de CleverKor">
          <div className="ab-lead">
            <MemberCard member={LEAD} />
          </div>
          <div className="ab-grid">
            {TEAM.map((member) => (
              <MemberCard key={member.slug} member={member} />
            ))}
          </div>
        </section>
      </div>
    )
  }

  return (
    <section
      aria-label="Constelación interactiva del equipo de Cleverkor"
      className="ab-fullscreen"
    >
      <AboutSphereCanvas
        members={MEMBERS}
        leadSlug={LEAD.slug}
        themeKey={themeKey}
        selectedIndex={selectedIndex}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
        cardRef={cardRef}
        tooltipRef={tooltipRef}
        labelRefs={labelRefs}
        onSelect={selectMember}
        onHover={setHoveredIndex}
        onWebGLUnavailable={handleWebGLUnavailable}
      />

      {/* Depth-attenuated 3D-projected first-name labels (positioned directly via refs) */}
      <div className="ab-node-labels" aria-hidden="true">
        {MEMBERS.map((member, index) => (
          <span
            key={member.slug}
            ref={(el) => {
              labelRefs.current[index] = el
            }}
            style={{ '--m': member.color } as React.CSSProperties}
            className={member.slug === LEAD.slug ? 'ab-node-label ab-node-label-lead' : 'ab-node-label'}
          >
            <span className="ab-node-label-dot" />
            {shortLabels[index]}
          </span>
        ))}
      </div>

      {/* Left Developer Sidebar */}
      <aside aria-label="Integrantes del equipo" className="ab-sidebar">
        <div className="ab-sidebar-head">
          <span className="ab-sidebar-label">Equipo</span>
          <span className="ab-sidebar-count">{MEMBERS.length}</span>
        </div>

        <nav aria-label="Acceso rápido a integrantes del equipo" className="ab-sidebar-list">
          {MEMBERS.map((member, index) => {
            const active = selectedIndex === index
            const isLead = member.slug === LEAD.slug
            return (
              <button
                key={member.slug}
                type="button"
                aria-pressed={active}
                onClick={() => selectMember(active ? null : index)}
                style={{ '--m': member.color } as React.CSSProperties}
                className={active ? 'ab-sidebar-item ab-sidebar-item-active' : 'ab-sidebar-item'}
                title={member.name}
              >
                <span className="ab-chip-dot" aria-hidden="true">
                  {initialsOf(member.name)}
                </span>
                <span className="ab-sidebar-item-text">
                  <span className="ab-sidebar-item-name">{member.name}</span>
                  {isLead && <span className="ab-sidebar-item-tag">Lead</span>}
                </span>
              </button>
            )
          })}
        </nav>
      </aside>

      {/* Top-Right Return Control when focused */}
      {selectedMember && (
        <div className="ab-stage-hud">
          <button type="button" onClick={clearSelection} className="ab-stage-back">
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
            Volver a la esfera
          </button>
        </div>
      )}

      {/* Hover Tooltip (Desktop) */}
      {!isMobile && (
        <div ref={tooltipRef} className="ab-tooltip" aria-hidden="true">
          {hoveredMember && (
            <>
              <strong>{hoveredMember.name}</strong>
              <small>
                {hoveredMember.slug === LEAD.slug ? 'Lead · ' : ''}
                {hoveredMember.career || CAREER}
              </small>
            </>
          )}
        </div>
      )}

      {/* 3D-Anchored Card (Desktop) / Bottom Sheet (Mobile) */}
      <MemberFloatingCard
        member={selectedMember}
        isLead={selectedMember?.slug === LEAD.slug}
        currentIndex={selectedIndex}
        total={MEMBERS.length}
        isMobile={isMobile}
        cardRef={cardRef}
        onClose={clearSelection}
        onPrev={selectPrev}
        onNext={selectNext}
      />
    </section>
  )
}
