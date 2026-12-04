import { useState } from 'react'
import { Link } from 'react-router-dom'
import { loginRedirect, useSession } from '../data/session'
import { useWorkspaces } from '../data/workspaces'

const PLACED = [
  { pageKey: 'dev', x: 76, y: 24 },
  { pageKey: 'ux', x: 46, y: 48 },
  { pageKey: 'logistics', x: 22, y: 64 },
  { pageKey: 'branding', x: 74, y: 74 },
]

const DOTS: [number, number][] = [
  [12, 22], [30, 14], [50, 20], [70, 12], [88, 26],
  [18, 42], [38, 36], [58, 40], [80, 46],
  [26, 62], [48, 68], [68, 72], [88, 78],
]

const WEB: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [1, 6], [2, 6], [2, 7], [3, 7], [4, 8],
  [5, 9], [6, 9], [6, 10], [7, 10], [7, 11], [8, 11], [8, 12],
]

const TIES: [string, string][] = [
  ['ux', 'dev'],
  ['ux', 'logistics'],
  ['ux', 'branding'],
]

function WorkspaceListPage() {
  const session = useSession()
  const workspaces = useWorkspaces()
  const parent = workspaces.find((row) => row.pageKey === 'organization') ?? workspaces[0]
  const [openSite, setOpenSite] = useState('ida')
  const placed = PLACED.flatMap((spot) => {
    const node = workspaces.find((row) => row.pageKey === spot.pageKey)
    return node ? [{ node, ...spot }] : []
  })
  const at = (pageKey: string) => placed.find((row) => row.node.pageKey === pageKey)

  return (
    <section className="doc-library workspace-network-page">
      <header className="doc-library-head">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <span className="breadcrumb-item">
            <img src="/house0.svg" alt="" width={12} height={12} />
            <span aria-current="page">Workspace Home</span>
          </span>
        </nav>
        <div className="title-row">
          <div>
            <h1>My Workspaces</h1>
            <p className="description">3 workspaces · All your teams and shared work, together in one place.</p>
          </div>
          <Link className="button-solid" to="/workspaces">
            + Create workspace
          </Link>
        </div>
      </header>

      {session.status === 'signed-out' || session.status === 'error' ? (
        <div className="signed-out-panel">
          <p>Log in to open your workspaces and the meetings, documents, and discussions in them.</p>
          <button className="button-light" type="button" onClick={loginRedirect}>
            Log in
          </button>
        </div>
      ) : null}

      <article className={`network-site${openSite === 'ida' ? ' is-open' : ''}`}>
        <button className="network-site-head" type="button" onClick={() => setOpenSite((id) => (id === 'ida' ? '' : 'ida'))}>
          <span className="workspace-avatar" aria-hidden="true">{parent?.code || 'DA'}</span>
          <span>
            <strong>{parent?.name || 'Fall 2026 Integrated Digital Agency'}</strong>
            <small>Active · Last updated 15 hours ago</small>
          </span>
          <span className="network-chevron" aria-hidden="true">{openSite === 'ida' ? '⌃' : '⌄'}</span>
        </button>
        {openSite === 'ida' ? (
          <div className="network-board">
            <svg className="network-mesh" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {WEB.map(([from, to]) => (
                <line key={`${from}-${to}`} x1={DOTS[from][0]} y1={DOTS[from][1]} x2={DOTS[to][0]} y2={DOTS[to][1]} />
              ))}
              {TIES.map(([fromKey, toKey]) => {
                const from = at(fromKey)
                const to = at(toKey)
                if (!from || !to) {
                  return null
                }
                return (
                  <line key={`${fromKey}-${toKey}`} className="network-link" x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
                )
              })}
            </svg>
            {DOTS.map(([x, y]) => (
              <span key={`${x}-${y}`} className="network-dot" style={{ left: `${x}%`, top: `${y}%` }} />
            ))}
            {placed.map(({ node, x, y, pageKey }) => (
              <Link
                key={node.id}
                className={`network-node${pageKey === 'ux' ? ' is-focus' : ''}${pageKey === 'branding' ? ' is-wide' : ''}`}
                to={node.path}
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                <span className="workspace-avatar sm" aria-hidden="true">{node.code}</span>
                {node.name}
              </Link>
            ))}
          </div>
        ) : null}
      </article>

      {[
        ['garden', 'Gardening Tips Workspace', 'Active · Last updated 1 week ago'],
        ['trip', 'Trip Planning Workspace', 'Active · Last updated 3 months ago'],
      ].map(([id, title, detail]) => (
        <article key={id} className={`network-site${openSite === id ? ' is-open' : ''}`}>
          <button className="network-site-head" type="button" onClick={() => setOpenSite((current) => (current === id ? '' : id))}>
            <span className="workspace-avatar" aria-hidden="true">{title.slice(0, 2).toUpperCase()}</span>
            <span>
              <strong>{title}</strong>
              <small>{detail}</small>
            </span>
            <span className="network-chevron" aria-hidden="true">{openSite === id ? '⌃' : '⌄'}</span>
          </button>
          {openSite === id ? <p className="network-empty">This workspace does not have circles in the demo yet.</p> : null}
        </article>
      ))}
    </section>
  )
}

export default WorkspaceListPage
