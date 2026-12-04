// React hooks and TypeScript types
import { useEffect, useRef, useState } from 'react'
import type { Dispatch, FormEvent, SetStateAction } from 'react'

// Routing and application data
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useNotices } from '../data/notices'
import { profileHref } from '../data/profiles'
import { initialsFor, loginRedirect, useSession } from '../data/session'
import { workspaceFromLocation } from '../data/workspaces'

// Theme utilities and shared components
import {
  applyTheme,
  brandMark,
  DEFAULT_THEME,
  experimentalThemes,
  mainThemes,
  readTheme,
  type ThemeId,
} from '../theme'
import Menu from './Menu'
import CreateMenu from './CreateMenu'

// Navigation state is managed by the parent layout
type HeaderProps = {
  menuOpen: boolean
  setMenuOpen: Dispatch<SetStateAction<boolean>>
}

function IndigoMark() {
  return (
    <svg width="32" height="32" viewBox="0 0 39 39" fill="none" aria-hidden="true">
      <g clipPath="url(#indigo-mark)">
        <path d="M11.1268 16.836C11.5854 16.1898 11.972 15.6111 12.2453 14.8837L9.12085 14.8231C8.28598 14.2387 7.61122 13.4999 7.21094 12.5255L12.4237 12.5358L12.4443 7.55518C13.4519 8.03208 14.1552 8.66681 14.9341 9.39189L14.7762 14.1106C14.5041 15.8273 13.5125 17.3106 12.5724 18.7299C12.0543 17.9579 11.6941 17.4112 11.1268 16.836Z" fill="#93BAD4"/>
        <path d="M23.1084 5.3435C22.5595 3.69892 21.4032 2.53924 19.7518 2.2682C17.6898 2.02345 15.8073 3.28491 15.2435 5.29775C14.4784 4.78653 13.8516 4.38625 13.0156 4.03744C14.0758 1.33955 16.6845 -0.34049 19.6889 -0.181521C22.2404 -0.0465692 24.339 1.73868 25.3054 4.04201C24.4785 4.38511 23.8724 4.77624 23.1084 5.3435Z" fill="#93BAD4"/>
        <path d="M31.0201 26.031L25.8771 26.0618L25.8565 30.9041C24.9564 30.4158 24.173 29.8325 23.6275 29.0605C23.3004 25.3253 23.5714 23.0449 25.6872 19.8804C26.1893 20.5826 26.5575 21.1407 27.1134 21.7388C26.792 22.385 26.3791 23.0003 26.1984 23.7345L29.0622 23.8432C29.9542 24.2251 30.5947 25.2052 31.0201 26.031Z" fill="#93BAD4"/>
        <path d="M25.7184 14.8781C23.7524 14.9845 21.4983 13.9518 19.8125 12.7681C20.5513 12.2923 21.0648 11.8703 21.6092 11.3648L23.5385 12.5268L23.6346 9.50636C24.1367 8.68636 25.0299 8.1374 25.8499 7.57129L25.8808 12.5302L30.9963 12.5451C30.4348 13.3662 29.831 14.3543 28.9561 14.7683C27.9085 14.9262 26.7877 14.8209 25.7184 14.8781Z" fill="#93BAD4"/>
        <path d="M14.7482 26.3821L14.6258 29.2264C13.9625 29.8085 13.2752 30.3769 12.4369 30.9076L12.3923 26.0505L7.23438 26.031C7.69184 25.06 8.36545 24.3944 9.10654 23.7769L12.5329 23.7986C12.9001 23.8009 13.2649 23.8306 13.6274 23.8855L13.871 23.9232C14.484 24.017 15.0879 24.1703 15.6677 24.3899C16.6364 24.757 17.5525 25.2385 18.4617 25.8309C17.7881 26.3192 17.2254 26.6726 16.6947 27.2376L14.7482 26.3821Z" fill="#93BAD4"/>
        <path d="M23.0375 33.2852C23.7683 33.7609 24.4179 34.1635 25.2505 34.4688C24.2109 37.0215 21.8012 38.61 19.1079 38.5917C16.4626 38.5746 14.0541 37.0306 13.0156 34.462C13.8311 34.2458 14.531 33.8147 15.2297 33.308C15.8622 35.0441 17.3993 36.2793 19.2806 36.2129C21.0693 36.1512 22.4222 34.9412 23.0375 33.2852Z" fill="#93BAD4"/>
        <path d="M33.2815 23.2385C35.1045 22.4036 36.199 20.6001 35.8925 18.6239C35.6158 17.1531 34.6551 15.9992 33.2461 15.3621C33.7161 14.6691 34.1324 14.0412 34.4687 13.2178C36.836 14.3351 38.3354 16.7094 38.34 19.2357C38.3445 21.8158 36.9527 24.2049 34.4938 25.3794C34.161 24.6086 33.8031 23.895 33.2815 23.2385Z" fill="#93BAD4"/>
        <path d="M4.85049 23.1468C4.39989 23.8193 3.98817 24.5101 3.67481 25.3289C0.940323 23.7781 -0.344007 21.2964 0.0791471 18.1914C0.376498 16.0093 1.85754 14.1508 3.80176 13.2222C4.16315 14.0696 4.52684 14.7169 5.01975 15.3539C3.4598 16.0847 2.34359 17.5338 2.35846 19.2973C2.37218 20.9384 3.34429 22.3543 4.85049 23.1468Z" fill="#93BAD4"/>
        <path d="M32.4081 5.82384C29.9927 3.50221 26.2701 3.81328 23.3286 5.91304C22.8917 6.22526 18.9152 9.84037 18.9152 9.84037C17.8367 10.7656 16.7034 11.3706 15.3984 11.7263C15.4019 12.4605 15.4373 13.0998 15.4019 13.9152C18.5744 13.221 23.1559 8.82022 23.1559 8.82022C24.1085 7.94647 25.1356 7.19394 26.2472 6.8051C27.8369 6.15435 29.5444 6.41396 30.7566 7.57707C31.8786 8.65439 32.3417 10.2807 31.8351 11.8658C31.6064 12.5806 31.2656 13.2782 30.7418 13.8249L27.8609 16.8384C28.1937 17.5932 28.5928 18.1937 29.1223 18.8067C30.0739 17.7396 31.0231 16.827 32.0158 15.8549C34.9985 12.9351 35.2558 8.56061 32.4081 5.82384Z" fill="white"/>
        <path d="M18.2154 8.76864L15.6925 6.33379C14.1795 4.87333 12.2661 4.0316 10.1458 4.09679C6.77883 4.20201 4.10267 6.79697 3.92426 10.1799C3.84763 11.6186 4.2056 12.9624 4.90552 14.1598C5.23146 14.7157 5.63517 15.2234 6.08692 15.6843L8.15237 17.7955C9.72375 19.2892 10.904 21.0756 11.5833 23.1627C12.488 23.1158 13.0827 23.1787 13.8684 23.2416C13.1856 20.259 10.8034 16.8863 8.40168 14.8975C6.15554 12.8892 5.39729 9.63896 7.5691 7.58152C9.21368 6.02386 11.6977 6.15995 13.5745 7.56779C14.5374 8.29059 15.4157 9.06713 16.2563 9.93059C16.4645 10.1445 16.6406 10.4064 16.787 10.65C17.448 10.308 18.1582 9.7762 18.793 9.33017L18.2154 8.76864Z" fill="white"/>
        <path d="M34.3534 27.2081C34.2665 26.2772 34.0011 25.4194 33.5825 24.6303C33.2097 23.9258 32.7042 23.2991 32.1209 22.7558C29.8702 20.6618 27.6275 18.4179 26.7343 15.4742L24.4641 15.4204C25.2167 18.4923 27.2741 21.6453 29.6907 23.4889C31.9688 25.4434 32.8781 28.2591 31.0368 30.4767C29.2778 32.5947 26.2505 32.3386 24.1542 30.3875L21.4689 27.8909C20.7656 28.2546 20.1262 28.6663 19.4961 29.1866C20.6329 30.0993 21.5604 31.0817 22.5703 32.0915C24.2434 33.7636 26.4781 34.5493 28.8512 34.2416C32.3062 33.7921 34.6782 30.67 34.3534 27.2081Z" fill="white"/>
        <path d="M15.339 29.3383C13.2781 31.7171 9.69502 32.8516 7.57124 30.8148C5.6945 29.0146 5.99185 26.1075 7.66045 24.416L10.4132 21.6277C10.037 20.937 9.58065 20.3354 9.12319 19.7007C8.19225 20.7265 7.2007 21.6632 6.16454 22.6662C4.3873 24.3897 3.53756 26.7674 4.04992 29.2228C4.63433 32.0167 6.96511 34.0616 9.81053 34.2652C10.3915 34.3064 11.0057 34.2663 11.6221 34.1577C13.532 33.8192 15.2624 32.8173 16.5604 31.3763C18.3948 29.3394 20.2018 27.5542 22.9477 26.7639L22.9969 24.5933C19.6792 25.3138 17.6229 26.8428 15.339 29.3383Z" fill="white"/>
      </g>
      <defs>
        <clipPath id="indigo-mark">
          <rect width="38.3389" height="38.7838" fill="white" transform="translate(0 -0.191895)" />
        </clipPath>
      </defs>
    </svg>
  )
}

function Header({ menuOpen, setMenuOpen }: HeaderProps) {
  // Current session and notification information
  const navigate = useNavigate()

  // Identify the active workspace for workspace-specific Create actions
  const location = useLocation()
  const workspace = workspaceFromLocation(location.pathname, location.search)

  const session = useSession()
  const user = session.status === 'signed-in' ? session.user : null
  const notices = useNotices()
  const noticeCount = notices.fromPeople.length + notices.workspace.length

  // Account display information
  const accountName = user ? user.name : session.status === 'loading' ? 'Checking…' : 'Not signed in'
  const accountInitials = user ? initialsFor(user.name) : ''

  // Search input reference and current theme
  const inputRef = useRef<HTMLInputElement>(null)
  const [theme, setTheme] = useState<ThemeId>(() => readTheme())

  // Apply the selected theme and update the header's theme state
  function chooseTheme(next: ThemeId) {
    setTheme(applyTheme(next))
  }

  function onMarkError() {
    if (theme !== DEFAULT_THEME) setTheme(applyTheme(DEFAULT_THEME))
  }

  // Support Cmd+K (Mac) and Ctrl+K (Windows) to focus search
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Navigate to search results using the submitted query
  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = inputRef.current?.value.trim() ?? ''
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search')
  }

  return (
    <header className="site-header">
      <button
        className="menu-toggle"
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        aria-expanded={menuOpen}
        aria-controls="workspace-navigation"
      >
        {menuOpen ? (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6L18 18M18 6L6 18" />
          </svg>
        ) : (
          <span aria-hidden="true">☰</span>
        )}
      </button>

      <Link className="brand" to="/">
        <span className="brand-logo" aria-hidden="true">
          {theme === 'weaver-indigo' ? (
            <IndigoMark />
          ) : (
            <picture>
              <source media="(max-width: 767px)" srcSet="/weaver-mark.svg" />
              <img
                src={brandMark(theme)}
                alt=""
                width={48}
                height={48}
                onError={onMarkError}
              />
            </picture>
          )}
        </span>
        <img className="brand-name" src="/weaver-wordmark.svg" alt="Circle Weaver" />
      </Link>

      {/* Desktop search form */}
      <form className="header-search" onSubmit={onSearch}>
        <img src="/search1.png" alt="" width={14} height={14} />
        <label className="visually-hidden" htmlFor="site-search">
          Search workspaces, documents, people
        </label>
        <input
          id="site-search"
          ref={inputRef}
          type="search"
          name="q"
          placeholder="Search workspaces, documents, people..."
        />
      </form>

      {/* Desktop utilities and account menu */}
      <div className="header-tools">
        <CreateMenu
          className="create-button header-create"
          workspaceId={workspace.id}
          workspaceName={workspace.name}
          closeMenu={() => setMenuOpen(false)}
        />
        <Link className="icon-button" to="/help" aria-label="Help">
          <img src="/circle-help0.svg" alt="" width={18} height={18} />
        </Link>
        <Link
          className={`icon-button${noticeCount > 0 ? ' has-notify' : ''}`}
          to="/notifications"
          aria-label={noticeCount > 0 ? `Notifications, ${noticeCount} new` : 'Notifications'}
        >
          <img src="/bell0.svg" alt="" width={18} height={18} />
        </Link>
        <span className="header-divider" aria-hidden="true" />
        <Menu
          className="account-menu"
          menuClassName="menu-right"
          ariaLabel="Account"
          label={
            <>
              {accountInitials ? (
                <span className="avatar" aria-hidden="true">{accountInitials}</span>
              ) : null}
              <span className="account-name">{accountName}</span>
              <img src="/chevron-down1.svg" alt="" width={14} height={14} />
            </>
          }
        >
          {user ? (
            <Link to={profileHref(user.key)} role="menuitem">
              Profile
            </Link>
          ) : (
            <button type="button" role="menuitem" onClick={loginRedirect}>
              Log in to your workspaces
            </button>
          )}
          <Link to="/settings" role="menuitem">
            Settings
          </Link>
          <Link to="/help" role="menuitem">
            Help
          </Link>
          <div className="menu-dev" data-keep-open>
            <p>Dev mode</p>
            {mainThemes.map((option) => (
              <button
                key={option.id}
                type="button"
                role="menuitemradio"
                aria-checked={theme === option.id}
                onClick={() => chooseTheme(option.id)}
              >
                <span className={`theme-swatch is-${option.id}`} aria-hidden="true" />
                {option.label}
              </button>
            ))}
            <p className="theme-group">Experimental</p>
            {experimentalThemes.map((option) => (
              <button
                key={option.id}
                type="button"
                role="menuitemradio"
                aria-checked={theme === option.id}
                onClick={() => chooseTheme(option.id)}
              >
                <span className={`theme-swatch is-${option.id}`} aria-hidden="true" />
                {option.label}
              </button>
            ))}
          </div>
        </Menu>
      </div>

      {/* The mobile header actions are hidden while the drawer is open. */}
      {!menuOpen && (
        <>
          <Link
            className="header-search-toggle"
            to="/search"
            aria-label="Search workspaces, documents, people"
          >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="10.5" cy="10.5" r="6" />
            <path d="m15 15 4.5 4.5" />
          </svg>
          </Link>

          <div className="mobile-header-create">
            <CreateMenu
              workspaceId={workspace.id}
              workspaceName={workspace.name}
              closeMenu={() => setMenuOpen(false)}
            />
          </div>

          {user ? (
            <Link
              className="mobile-header-account"
              to={profileHref(user.key)}
              aria-label={`View profile for ${user.name}`}
            >
              <span className="mobile-account-avatar" aria-hidden="true">
                {accountInitials}
              </span>
            </Link>
          ) : (
            <button
              className="mobile-header-account"
              type="button"
              onClick={loginRedirect}
              disabled={session.status === 'loading'}
              aria-label={session.status === 'loading' ? 'Checking session' : 'Log in'}
            >
              <span className="mobile-account-avatar" aria-hidden="true">
                <img src="/users0.svg" alt="" width={16} height={16} />
              </span>
            </button>
          )}
        </>
      )}
    </header>
  )
}

export default Header
