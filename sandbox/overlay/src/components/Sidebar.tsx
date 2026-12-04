import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { documentsPath } from '../data/documents'
import { useDiscussions } from '../data/discussions'
import { useNotices } from '../data/notices'
import { loginRedirect, useSession } from '../data/session'
import { switcherTree, useWorkspaces, workspaceFromLocation, type SwitcherEntry } from '../data/workspaces'

type SidebarProps = {
  menuOpen: boolean
  collapsed: boolean
  closeMenu: () => void
  onToggleCollapsed: () => void
}

type NavItem = {
  to: string
  label: string
  icon: string
  invert?: boolean
  end?: boolean
  count?: number
}

const circleLinks: NavItem[] = [
  { to: '/meetings', label: 'Meetings', icon: '/slides0.svg' },
  { to: '/meetings/all', label: 'Calendar', icon: '/calendar0.svg' },
  { to: '/tasks', label: 'Tasks', icon: '/square-check0.svg' },
  { to: '/discussions', label: 'Discussions', icon: '/msg0.svg' },
]

const organizationLinks: NavItem[] = [
  { to: '/notifications', label: 'Notifications', icon: '/bell0.svg' },
  { to: '/emails', label: 'Emails', icon: '/mail0.svg' },
  { to: '/documents', label: 'Documents', icon: '/file0.svg' },
]

function navClassName(isActive: boolean) {
  return `nav-item${isActive ? ' current' : ''}`
}

function Sidebar({ menuOpen, collapsed, closeMenu, onToggleCollapsed }: SidebarProps) {
  const location = useLocation()
  const session = useSession()
  useWorkspaces()
  const workspace = workspaceFromLocation(location.pathname, location.search)
  const user = session.status === 'signed-in' ? session.user : null
  const discussionCount = useDiscussions().filter(
    (row) => !workspace.id || row.workspaceId === workspace.id,
  ).length
  const notices = useNotices()
  const noticeCount = notices.fromPeople.length + notices.workspace.length
  const taskCount = workspace.actionItems.length
  const tree = switcherTree(workspace)
  const [switcherOpen, setSwitcherOpen] = useState(false)

  function onSwitcherClick() {
    if (collapsed) {
      onToggleCollapsed()
      setSwitcherOpen(true)
      return
    }
    setSwitcherOpen((open) => !open)
  }

  return (
    <aside className={`sidebar${menuOpen ? ' sidebar-open' : ''}`}>
      <div className="sidebar-top">
        {user ? (
          <Link className="sidebar-user" to={`/profile/${user.key}`}>
            <strong>{user.name}</strong>
            <span>Steward</span>
          </Link>
        ) : (
          <div className="signed-out">
            <p className="signed-out-copy">
              <strong>{session.status === 'loading' ? 'Checking session' : 'Not signed in'}</strong>
              <span>Log in to see your workspaces, meetings, and documents.</span>
            </p>
            <button className="signed-out-login" type="button" onClick={loginRedirect} disabled={session.status === 'loading'}>
              {session.status === 'loading' ? 'Checking…' : 'Log in'}
            </button>
          </div>
        )}
        <button
          className="collapse-sidebar"
          type="button"
          onClick={onToggleCollapsed}
          aria-expanded={!collapsed}
          aria-controls="workspace-navigation"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <PanelIcon collapsed={collapsed} />
        </button>
      </div>

      <div className="primary-navigation">
        <nav aria-label="Dashboard" onClick={closeMenu}>
          <p className="section-label">Dashboard</p>
          <NavRow
            item={{ to: workspace.path, label: 'Workspace Home', icon: '/house0.svg', end: true }}
          />

          <div className={`workspace-switcher-block${switcherOpen ? ' is-open' : ''}`}>
            <button
              className="workspace-switcher"
              type="button"
              aria-expanded={switcherOpen}
              aria-label={workspace.name}
              onClick={onSwitcherClick}
            >
              <span className="workspace-avatar" aria-hidden="true">
                {workspace.code}
              </span>
              <span className="workspace-name">
                <strong>{workspace.name}</strong>
                <span>
                  <img src="/users0.svg" alt="" width={12} height={12} />
                  {workspace.members} members
                </span>
              </span>
              <img className="switcher-chevron" src="/chevron-down0.svg" alt="" width={14} height={14} />
            </button>

            {switcherOpen && !collapsed ? (
              <div className="workspace-children">
                <SwitcherRow entry={tree.parent} onClick={closeMenu} />
                {tree.teams.map((entry) => (
                  <SwitcherRow key={entry.code} entry={entry} onClick={closeMenu} />
                ))}
                <Link className="manage-workspaces" to="/workspaces/all" onClick={closeMenu}>
                  My Workspaces
                </Link>
              </div>
            ) : null}
          </div>

          {circleLinks.map((item) => (
            <NavRow
              key={item.label}
              item={
                item.label === 'Tasks'
                  ? { ...item, count: taskCount }
                  : item.label === 'Discussions'
                    ? { ...item, count: discussionCount }
                    : item
              }
            />
          ))}
        </nav>

        <nav
          id="workspace-navigation"
          aria-label="Organization"
          onClick={closeMenu}
        >
          <p className="section-label">Organization</p>
          {organizationLinks.map((item) => (
            <NavRow
              key={item.label}
              item={
                item.label === 'Documents'
                  ? { ...item, to: documentsPath(workspace.id) }
                  : item.label === 'Notifications'
                    ? { ...item, count: noticeCount }
                    : item
              }
            />
          ))}
        </nav>
      </div>
      <Link className="ask-weaver" to="/ask" onClick={closeMenu} aria-label="Ask Weaver">
        <img className="ask-weaver-label" src="/ask-weaver.svg" alt="Ask Weaver" width={135} height={40} />
        <img className="ask-weaver-mark" src="/weaver-mark-scribe.svg" alt="" width={40} height={40} />
      </Link>
    </aside>
  )
}

function SwitcherRow({
  entry,
  onClick,
}: {
  entry: SwitcherEntry
  onClick: () => void
}) {
  return (
    <Link
      className={`workspace-child is-${entry.kind}${entry.current ? ' is-current' : ''}`}
      to={entry.path}
      aria-current={entry.current ? 'page' : undefined}
      onClick={onClick}
    >
      <span className="workspace-avatar sm" aria-hidden="true">
        {entry.code}
      </span>
      <span className="workspace-name">
        <strong>{entry.name}</strong>
        {entry.members > 0 ? (
          <span>
            <img src="/users0.svg" alt="" width={12} height={12} />
            {entry.members} members
          </span>
        ) : null}
      </span>
    </Link>
  )
}

function NavRow({ item }: { item: NavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) => navClassName(isActive)}
      aria-label={item.label}
    >
      <img
        className={item.invert ? 'icon-on-dark' : undefined}
        src={item.icon}
        alt=""
        width={18}
        height={18}
      />
      <span>{item.label}</span>
      {item.count != null ? (
        <span className={`nav-count${item.to === '/notifications' ? ' is-notify' : ''}`}>{item.count}</span>
      ) : null}
    </NavLink>
  )
}

function PanelIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect x="2.25" y="3" width="13.5" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.5 3v12" stroke="currentColor" strokeWidth="1.5" />
      {collapsed ? (
        <path d="M10 7.25L12.25 9L10 10.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M12.25 7.25L10 9L12.25 10.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  )
}

export default Sidebar
