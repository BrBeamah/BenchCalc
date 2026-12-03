import { ChevronRight, Clock, Pin, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSessionState } from '../state/useSessionState'
import {
  ALL_TOOLS,
  CNC_TOOLS,
  CONVERTER_TOOLS,
  CUSTOM_TOOLS,
  DOMAIN_LABELS,
  DOMAIN_ORDER,
  REFERENCE_TOOLS,
  SIMPLE_TOOLS,
  TOOL_MAP,
  type ToolRegistryItem,
} from '../tools/registry'
import { ToolIcon } from './ToolIcon'

interface DashboardProps {
  pinnedToolIds: string[]
  recentToolIds: string[]
  onOpenTool: (toolId: string) => void
  onTogglePinTool: (toolId: string) => void
}

function groupByDomain(tools: ToolRegistryItem[]) {
  return DOMAIN_ORDER.map((domain) => ({
    domain,
    label: DOMAIN_LABELS[domain],
    items: tools.filter((t) => t.domain === domain),
  })).filter((g) => g.items.length > 0)
}

export function Dashboard({
  pinnedToolIds,
  recentToolIds,
  onOpenTool,
  onTogglePinTool,
}: DashboardProps) {
  const [query, setQuery] = useState('')
  // Collapsible sections default to collapsed when first opening the app
  const [openConverters, setOpenConverters] = useSessionState('dash:open:converters', false)
  const [openSimple, setOpenSimple] = useSessionState('dash:open:simple', false)
  const [openEngineering, setOpenEngineering] = useSessionState('dash:open:engineering', false)
  const [openCnc, setOpenCnc] = useSessionState('dash:open:cnc', false)
  const [openReference, setOpenReference] = useSessionState('dash:open:reference', false)

  const trimmed = query.trim().toLowerCase()

  const searchResults = useMemo(() => {
    if (!trimmed) return null
    const terms = trimmed.split(/\s+/)
    return ALL_TOOLS.filter((tool) => {
      const haystack = `${tool.name} ${tool.shortName} ${tool.subtitle} ${tool.badge} ${DOMAIN_LABELS[tool.domain]} ${tool.keywords.join(' ')}`.toLowerCase()
      return terms.every((t) => haystack.includes(t))
    })
  }, [trimmed])

  const pinnedTools = useMemo(
    () => pinnedToolIds.map((id) => TOOL_MAP[id]).filter(Boolean),
    [pinnedToolIds],
  )

  const recentTools = useMemo(
    () => recentToolIds.map((id) => TOOL_MAP[id]).filter(Boolean),
    [recentToolIds],
  )

  const converterGroups = useMemo(() => groupByDomain(CONVERTER_TOOLS), [])
  const simpleGroups = useMemo(() => groupByDomain(SIMPLE_TOOLS), [])
  const customGroups = useMemo(() => groupByDomain(CUSTOM_TOOLS), [])
  const cncGroups = useMemo(() => groupByDomain(CNC_TOOLS), [])
  const referenceGroups = useMemo(() => groupByDomain(REFERENCE_TOOLS), [])

  const renderTile = (tool: ToolRegistryItem) => {
    const isPinned = pinnedToolIds.includes(tool.id)
    return (
      <div
        key={tool.id}
        id={`tool-tile-${tool.id}`}
        className={`nav-tile domain-${tool.domain}`}
        role="button"
        tabIndex={0}
        onClick={() => onOpenTool(tool.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onOpenTool(tool.id)
          }
        }}
      >
        <div className="nav-tile-top">
          <span className={`nav-tile-icon domain-${tool.domain}`}>
            <ToolIcon iconId={tool.iconId} size={16} />
          </span>
          <button
            type="button"
            className={`pin-mini-btn tile-pin ${isPinned ? 'pinned' : ''}`}
            aria-label={isPinned ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
            onClick={(e) => {
              e.stopPropagation()
              onTogglePinTool(tool.id)
            }}
          >
            <Pin size={14} fill={isPinned ? 'currentColor' : 'none'} />
          </button>
        </div>
        <span className="nav-tile-title">{tool.name}</span>
      </div>
    )
  }

  const renderCollapsibleCategory = (
    id: string,
    title: string,
    count: number,
    isOpen: boolean,
    onToggle: () => void,
    groups: ReturnType<typeof groupByDomain>,
  ) => (
    <section className="collapsible-section" aria-label={title}>
      <button
        id={`section-toggle-${id}`}
        type="button"
        className={`collapsible-header ${isOpen ? 'open' : ''}`}
        aria-expanded={isOpen}
        onClick={onToggle}
      >
        <div className="collapsible-header-left">
          <ChevronRight size={17} className={`collapsible-chevron ${isOpen ? 'open' : ''}`} />
          <span className="collapsible-title">{title}</span>
        </div>
        <span className="collapsible-count">{count}</span>
      </button>

      {isOpen && (
        <div className="collapsible-body">
          {groups.map((group) => (
            <div key={group.domain} className="domain-group">
              <div className={`domain-group-label domain-${group.domain}`}>{group.label}</div>
              <div className="tile-grid-2">{group.items.map(renderTile)}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  )

  return (
    <main className="page-body">
      {/* Instant Search */}
      <div className="search-wrap">
        <Search size={18} className="search-icon" />
        <input
          id="dashboard-search"
          type="search"
          className="search-input"
          placeholder="Search tools, units, or tables (psi, o-ring, slpm…)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && searchResults && searchResults.length > 0) {
              onOpenTool(searchResults[0].id)
            }
          }}
        />
        {query && (
          <button
            type="button"
            className="search-clear"
            aria-label="Clear search"
            onClick={() => setQuery('')}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Search Results Mode */}
      {searchResults ? (
        <section>
          <div className="section-header">
            <h2 className="section-label">Matches ({searchResults.length})</h2>
          </div>
          {searchResults.length > 0 ? (
            <div className="tile-grid-2">{searchResults.map(renderTile)}</div>
          ) : (
            <div className="panel" style={{ color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.88rem' }}>
              No tools or tables match "{query}".
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Pinned Favorites */}
          {pinnedTools.length > 0 && (
            <section>
              <div className="section-header">
                <h2 className="section-label">Pinned Favorites</h2>
              </div>
              <div className="tile-grid-2">{pinnedTools.map(renderTile)}</div>
            </section>
          )}

          {/* Recently Used */}
          {recentTools.length > 0 && (
            <section>
              <div className="section-header">
                <h2 className="section-label">Recently Used</h2>
              </div>
              <div className="recent-strip">
                {recentTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    className={`recent-chip domain-${tool.domain}`}
                    onClick={() => onOpenTool(tool.id)}
                  >
                    <span className={`recent-chip-icon domain-${tool.domain}`}>
                      <ToolIcon iconId={tool.iconId} size={13} />
                    </span>
                    <span>{tool.shortName}</span>
                    <Clock size={11} style={{ color: 'var(--text-muted)', marginLeft: 1 }} />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 4 Collapsible Categories (Default Collapsed) */}
          <div className="collapsible-stack">
            {renderCollapsibleCategory(
              'converters',
              'Unit Converters',
              CONVERTER_TOOLS.length,
              openConverters,
              () => setOpenConverters((v) => !v),
              converterGroups,
            )}
            {renderCollapsibleCategory(
              'simple',
              'Simple Calculators',
              SIMPLE_TOOLS.length,
              openSimple,
              () => setOpenSimple((v) => !v),
              simpleGroups,
            )}
            {renderCollapsibleCategory(
              'engineering',
              'Engineering Tools',
              CUSTOM_TOOLS.length,
              openEngineering,
              () => setOpenEngineering((v) => !v),
              customGroups,
            )}
            {renderCollapsibleCategory(
              'cnc',
              'CNC / G-Code (VF-1)',
              CNC_TOOLS.length,
              openCnc,
              () => setOpenCnc((v) => !v),
              cncGroups,
            )}
            {renderCollapsibleCategory(
              'reference',
              'Reference Tables',
              REFERENCE_TOOLS.length,
              openReference,
              () => setOpenReference((v) => !v),
              referenceGroups,
            )}
          </div>
        </>
      )}
    </main>
  )
}
