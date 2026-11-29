import { Clock, Pin, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ALL_TOOLS, CALCULATOR_TOOL, CONVERTER_TOOLS, CUSTOM_TOOLS, TOOL_MAP, type ToolRegistryItem } from '../tools/registry'

interface DashboardProps {
  pinnedToolIds: string[]
  recentToolIds: string[]
  onOpenTool: (toolId: string) => void
  onTogglePinTool: (toolId: string) => void
}

function badgeClass(kind: ToolRegistryItem['kind']) {
  if (kind === 'calculator') return 'tool-badge math'
  if (kind === 'custom') return 'tool-badge custom'
  return 'tool-badge'
}

export function Dashboard({
  pinnedToolIds,
  recentToolIds,
  onOpenTool,
  onTogglePinTool,
}: DashboardProps) {
  const [query, setQuery] = useState('')

  const trimmed = query.trim().toLowerCase()

  const searchResults = useMemo(() => {
    if (!trimmed) return null
    const terms = trimmed.split(/\s+/)
    return ALL_TOOLS.filter((tool) => {
      const haystack = `${tool.name} ${tool.shortName} ${tool.subtitle} ${tool.badge} ${tool.keywords.join(' ')}`.toLowerCase()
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

  const renderToolRow = (tool: ToolRegistryItem) => {
    const isPinned = pinnedToolIds.includes(tool.id)
    return (
      <div
        key={tool.id}
        id={`tool-row-${tool.id}`}
        className="tool-row"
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
        <div className="tool-row-main">
          <div className="tool-row-title">
            <span>{tool.name}</span>
            <span className={badgeClass(tool.kind)}>{tool.badge}</span>
          </div>
        </div>
        <button
          type="button"
          className={`pin-mini-btn ${isPinned ? 'pinned' : ''}`}
          aria-label={isPinned ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
          onClick={(e) => {
            e.stopPropagation()
            onTogglePinTool(tool.id)
          }}
        >
          <Pin size={16} fill={isPinned ? 'currentColor' : 'none'} />
        </button>
      </div>
    )
  }

  return (
    <main className="page-body">
      {/* Instant Search */}
      <div className="search-wrap">
        <Search size={18} className="search-icon" />
        <input
          id="dashboard-search"
          type="search"
          className="search-input"
          placeholder="Search tools or units (psi, gpm, thou, reynolds…)"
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
            <h2 className="section-label">
              Matches ({searchResults.length})
            </h2>
          </div>
          {searchResults.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              No tools or units match &ldquo;{query}&rdquo;
            </div>
          ) : (
            <div className="tool-list">{searchResults.map(renderToolRow)}</div>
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
              <div className="pinned-grid">
                {pinnedTools.map((tool) => (
                  <button
                    key={tool.id}
                    id={`pinned-card-${tool.id}`}
                    type="button"
                    className="tool-card"
                    onClick={() => onOpenTool(tool.id)}
                  >
                    <div className="tool-card-top">
                      <span className={badgeClass(tool.kind)}>{tool.badge}</span>
                      <Pin size={13} color="var(--accent-amber)" fill="var(--accent-amber)" />
                    </div>
                    <div className="tool-card-name">{tool.shortName}</div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Recent Strip */}
          {recentTools.length > 0 && (
            <section>
              <div className="section-header">
                <h2 className="section-label">Recent</h2>
              </div>
              <div className="recent-strip">
                {recentTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    className="recent-chip"
                    onClick={() => onOpenTool(tool.id)}
                  >
                    <Clock size={13} color="var(--text-muted)" />
                    <span>{tool.shortName}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Unit Converters */}
          <section>
            <div className="section-header">
              <h2 className="section-label">Unit Converters</h2>
            </div>
            <div className="tool-list">{CONVERTER_TOOLS.map(renderToolRow)}</div>
          </section>

          {/* Custom R&D & Manufacturing Tools */}
          <section>
            <div className="section-header">
              <h2 className="section-label">Engineering Tools</h2>
            </div>
            <div className="tool-list">
              {renderToolRow(CALCULATOR_TOOL)}
              {CUSTOM_TOOLS.map(renderToolRow)}
            </div>
          </section>
        </>
      )}
    </main>
  )
}
