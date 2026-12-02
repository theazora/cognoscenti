import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  EXPORT_OPTIONS,
  TIMEZONE_OPTIONS,
  actualMinutesTotal,
  buildAgendaDocument,
  cycleMark,
  displayActual,
  displayActualShort,
  endTime,
  formatDateLong,
  formatTime,
  liveActual,
  markIcon,
  plannedMinutes,
  saveMeeting,
  pullMeeting,
  setMeetingStatus,
  startAgendaItem,
  statusLabel,
  stopAgendaItem,
  useMeeting,
  useMeetings,
  type AgendaItem,
  type AttendanceMark,
  type Meeting,
  type MeetingStatus,
  type Participant,
} from '../data/meetings'
import { emptyWorkspace, normalizeWorkspaceId, useWorkspaces, workspaceById } from '../data/workspaces'
import { normalizeZone } from '../data/timezones'
import './MeetingRoomRestylePage.css'

type Tool = 'agenda' | 'setup' | 'participants' | 'overview'
type ReportsTab = 'agenda' | 'minutes'
type NoteTab = 'Notes' | 'Comments' | 'Action items' | 'Files' | 'Discussions'

type ScribeSession = {
  recording: boolean
  recordStarted: number | null
  recordNow: number
  showTranscript: boolean
  typedTranscript: string
  showSummary: boolean
  summaryAdded: boolean
  scribeOpen: boolean
  tab: ReportsTab
}

const TABS: { id: Tool | 'reports'; label: string }[] = [
  { id: 'agenda', label: 'Agenda' },
  { id: 'overview', label: 'Overview' },
  { id: 'participants', label: 'Participants' },
  { id: 'reports', label: 'Reports' },
]

const NOTE_TABS: NoteTab[] = ['Notes', 'Comments', 'Action items', 'Files', 'Discussions']

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

// 389 seconds -> "6:29"
function clock(totalSeconds: number) {
  const seconds = Math.max(0, Math.round(totalSeconds))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

// The most recent earlier meeting in the same workspace
function findPreviousMeeting(rows: Meeting[], current: Meeting): Meeting | undefined {
  return rows
    .filter(
      (row) =>
        row.id !== current.id &&
        row.workspaceId === current.workspaceId &&
        row.date &&
        (!current.date || row.date < current.date),
    )
    .sort((a, b) => b.date.localeCompare(a.date))[0]
}

function MeetingRoomRestylePage() {
  const { id } = useParams()
  useWorkspaces()
  const meeting = useMeeting(id)
  const allMeetings = useMeetings()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [tool, setTool] = useState<Tool>('agenda')
  const [reportsOpen, setReportsOpen] = useState(params.get('reports') === '1')
  const [selectedAgenda, setSelectedAgenda] = useState<string | null>(null)
  const [editNewId, setEditNewId] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now())
  const [notice, setNotice] = useState('')
  const [scribe, setScribe] = useState<ScribeSession>({
    recording: false,
    recordStarted: null,
    recordNow: Date.now(),
    showTranscript: false,
    typedTranscript: '',
    showSummary: false,
    summaryAdded: false,
    scribeOpen: false,
    tab: 'agenda',
  })

  const previous = meeting ? findPreviousMeeting(allMeetings, meeting) : undefined
  const previousId = previous?.id

  useEffect(() => {
    setReportsOpen(params.get('reports') === '1')
  }, [params])

  useEffect(() => {
    if (!id) {
      return
    }
    void pullMeeting(id)
  }, [id])

  // Load the previous meeting's notes if they have not been fetched yet
  useEffect(() => {
    if (previousId) {
      void pullMeeting(previousId)
    }
  }, [previousId])

  useEffect(() => {
    const running = meeting?.agenda.some((item) => item.timerRunning)
    if (!running) {
      return
    }
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [meeting])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeReports()
      }
    }
    if (reportsOpen) {
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }
  }, [reportsOpen])

  function closeReports() {
    setReportsOpen(false)
    if (params.get('reports')) {
      params.delete('reports')
      setParams(params, { replace: true })
    }
  }

  function openReports(tab?: ReportsTab) {
    if (tab) {
      setScribe((session) => ({ ...session, tab, scribeOpen: session.recording || session.scribeOpen }))
    }
    setReportsOpen(true)
    params.set('reports', '1')
    setParams(params, { replace: true })
  }

  function flash(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 1600)
  }

  if (!meeting) {
    return (
      <section className="meeting-page">
        <h1>Meeting not found</h1>
        <p>That meeting is not in the loaded workspace.</p>
        <Link className="text-link" to="/meetings">
          Back to My Meetings
        </Link>
      </section>
    )
  }

  const current = meeting
  const workspace = workspaceById(normalizeWorkspaceId(current.workspaceId)) ?? emptyWorkspace()
  const timersOff = current.status === 'completed'
  const selected: AgendaItem | undefined =
    current.agenda.find((item) => item.id === selectedAgenda) ??
    current.agenda.find((item) => item.timerRunning) ??
    current.agenda[0]
  const extraPeople = Math.max(0, current.participants.length - 4)

  function headerAction() {
    if (current.status === 'running' && current.zoomLink) {
      window.open(current.zoomLink, '_blank', 'noreferrer')
      return
    }
    flash('Queued')
  }

  function headerLabel() {
    return current.status === 'running' ? 'Join Call' : 'Send a reminder'
  }

  // Create: open the existing Create New Meeting form for this workspace
  function openNewMeeting() {
    navigate(`/meetings/new?workspace=${encodeURIComponent(current.workspaceId)}`)
  }

  // Clone: open the same form, pre-filled from this meeting. Saving it creates a new meeting.
  function openCloneMeeting() {
    navigate(
      `/meetings/new?workspace=${encodeURIComponent(current.workspaceId)}&id=${encodeURIComponent(current.id)}`,
    )
  }

  function addAgendaItem() {
    const newId = `ag-${Date.now()}`
    saveMeeting({
      ...current,
      agenda: [
        ...current.agenda,
        {
          id: newId,
          title: 'New item',
          minutes: 10,
          actualMinutes: null,
          timerRunning: false,
          timerStartedAt: null,
          presenter: '',
          notes: '',
        },
      ],
    })
    setSelectedAgenda(newId)
    setEditNewId(newId)
  }

  return (
    <section className={`meeting-room${reportsOpen ? ' reports-open' : ''}`}>
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <span className="breadcrumb-item">
          <img src="/house0.svg" alt="" width={12} height={12} />
          <Link to={workspace.path}>{workspace.name}</Link>
        </span>
        <span className="breadcrumb-item">
          <img src="/chevron-right0.svg" alt="" width={12} height={12} />
          <Link to="/meetings/all">Meetings</Link>
        </span>
        <span className="breadcrumb-item">
          <img src="/chevron-right0.svg" alt="" width={12} height={12} />
          <span aria-current="page">{current.name}</span>
        </span>
      </nav>

      <header className="room-head mr-head">
        <div className="mr-head-main">
          <div className="title-row">
            <h1>{current.name}</h1>
            <span className={`status-pill status-${current.status}`}>{statusLabel(current.status)}</span>
          </div>
          <p className="room-when">
            {current.date ? `${formatTime(current.startTime)}${endTime(current) ? ` – ${endTime(current)}` : ''}` : 'Date not set'}
            {current.zoomLink ? (
              <>
                {' '}
                <a href={current.zoomLink} target="_blank" rel="noreferrer">
                  Zoom (Online)
                </a>
              </>
            ) : null}
          </p>

          <div className="mr-tabs" role="tablist" aria-label="Meeting sections">
            {TABS.map((item) => {
              const isSelected = item.id === 'reports' ? reportsOpen : tool === item.id && !reportsOpen
              return (
                <button
                  key={item.id}
                  className="mr-tab"
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => (item.id === 'reports' ? openReports() : setTool(item.id))}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mr-actions">
          {current.participants.length > 0 ? (
            <button
              className="mr-avatars"
              type="button"
              aria-label={`${current.participants.length} participants. View participants`}
              onClick={() => setTool('participants')}
            >
              {current.participants.slice(0, 4).map((person) => (
                <span key={person.id} className="mr-avatar" aria-hidden="true">
                  {initials(person.name)}
                </span>
              ))}
              {extraPeople > 0 ? (
                <span className="mr-avatar" aria-hidden="true">
                  +{extraPeople}
                </span>
              ) : null}
            </button>
          ) : null}
          <button className="chip" type="button" aria-pressed={tool === 'setup'} onClick={() => setTool('setup')}>
            Setup
          </button>
          <button className="chip" type="button" onClick={openNewMeeting}>
            New meeting
          </button>
          <button className="chip" type="button" onClick={openCloneMeeting}>
            Clone meeting
          </button>
          <button className="button-light" type="button" onClick={headerAction}>
            {headerLabel()}
          </button>
        </div>
      </header>
      {notice ? <p className="toast">{notice}</p> : null}

      {tool === 'agenda' ? (
        <div className="mr-grid">
          <div className="mr-left">
            <TimerRing meeting={current} now={now} selected={selected} disabled={timersOff} />
            <AgendaList
              meeting={current}
              now={now}
              selectedId={selected?.id}
              onSelect={setSelectedAgenda}
              onAdd={addAgendaItem}
            />
          </div>

          <div className="mr-right">
            {selected ? (
              <AgendaEditor
                key={selected.id}
                meeting={current}
                item={selected}
                index={current.agenda.findIndex((row) => row.id === selected.id)}
                startEditing={selected.id === editNewId}
                onRemoved={() => setSelectedAgenda(null)}
              />
            ) : (
              <p className="mr-empty">This meeting has no agenda items yet. Use “Add agenda item” to start.</p>
            )}
            <NotesPanel meeting={current} previous={previous} flash={flash} />
          </div>
        </div>
      ) : null}

      {tool === 'setup' ? (
        <div className="panel mr-panel">
          <SetupPanel meeting={current} flash={flash} />
        </div>
      ) : null}
      {tool === 'participants' ? (
        <div className="panel mr-panel">
          <ParticipantsPanel meeting={current} flash={flash} />
        </div>
      ) : null}
      {tool === 'overview' ? (
        <div className="panel mr-panel">
          <OverviewPanel meeting={current} now={now} />
        </div>
      ) : null}

      {reportsOpen ? (
        <ReportsOverlay meeting={current} scribe={scribe} setScribe={setScribe} onClose={closeReports} />
      ) : null}
    </section>
  )
}

// The circular timer: total actual time across all agenda items,
// with a ring that fills as the meeting uses up its planned time.
function TimerRing({
  meeting,
  now,
  selected,
  disabled,
}: {
  meeting: Meeting
  now: number
  selected: AgendaItem | undefined
  disabled: boolean
}) {
  const running = meeting.agenda.find((item) => item.timerRunning)
  const totalSeconds = actualMinutesTotal(meeting, now) * 60
  const plannedSeconds = plannedMinutes(meeting) * 60
  const percent = plannedSeconds > 0 ? Math.min(100, (totalSeconds / plannedSeconds) * 100) : 0
  const overtime = plannedSeconds > 0 && totalSeconds > plannedSeconds

  function toggle() {
    if (running) {
      stopAgendaItem(meeting.id, running.id)
    } else if (selected) {
      startAgendaItem(meeting.id, selected.id)
    }
  }

  let label = totalSeconds > 0 ? 'Resume Meeting' : 'Start Meeting'
  if (running) {
    label = 'Pause Meeting'
  }
  if (disabled) {
    label = 'Meeting completed'
  }

  return (
    <div className="mr-timer">
      <div className={`mr-ring${overtime ? ' overtime' : ''}`} style={{ '--pct': percent } as CSSProperties}>
        <div className="mr-ring-face">
          <span className="mr-clock" role="timer" aria-label={`Total meeting time ${clock(totalSeconds)}`}>
            {clock(totalSeconds)}
          </span>
          {running ? <span className="mr-now">{running.title}</span> : null}
          <button className="mr-timer-btn" type="button" onClick={toggle} disabled={disabled || (!running && !selected)}>
            {label}
          </button>
        </div>
      </div>
    </div>
  )
}

function AgendaList({
  meeting,
  now,
  selectedId,
  onSelect,
  onAdd,
}: {
  meeting: Meeting
  now: number
  selectedId: string | undefined
  onSelect: (id: string) => void
  onAdd: () => void
}) {
  return (
    <section className="mr-agenda" aria-labelledby="mr-agenda-title">
      <h2 id="mr-agenda-title" className="visually-hidden">
        Agenda
      </h2>
      <ol className="mr-agenda-list">
        {meeting.agenda.map((item, index) => {
          const isSelected = item.id === selectedId
          const overtime = item.timerRunning && liveActual(item, now) > item.minutes
          const actual = displayActualShort(item, now)
          return (
            <li key={item.id}>
              <button
                className={`mr-agenda-item${isSelected ? ' selected' : ''}${item.timerRunning ? ' running' : ''}${overtime ? ' overtime' : ''}`}
                type="button"
                aria-current={isSelected ? 'true' : undefined}
                onClick={() => onSelect(item.id)}
              >
                <span className="mr-num" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="mr-agenda-text">
                  <strong>{item.title}</strong>
                  <small>
                    {item.presenter || 'No presenter'} · {item.minutes} min
                    {item.timerRunning ? ' · Running' : actual !== '–' ? ` · Actual ${actual}` : ''}
                  </small>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      <button className="chip mr-add" type="button" onClick={onAdd}>
        + Add agenda item
      </button>
    </section>
  )
}

// The selected item shows like the design: number, bold title, bullets. “Edit item” opens the
// form. Changes stay in a draft until “Confirm changes”, and “Cancel” throws them away.
function AgendaEditor({
  meeting,
  item,
  index,
  startEditing,
  onRemoved,
}: {
  meeting: Meeting
  item: AgendaItem
  index: number
  startEditing: boolean
  onRemoved: () => void
}) {
  const [editing, setEditing] = useState(startEditing)
  const [title, setTitle] = useState(item.title)
  const [minutes, setMinutes] = useState(String(item.minutes))
  const [presenter, setPresenter] = useState(item.presenter)
  const [details, setDetails] = useState(item.notes)
  const [error, setError] = useState('')
  const editButton = useRef<HTMLButtonElement>(null)

  const dirty =
    title !== item.title ||
    minutes !== String(item.minutes) ||
    presenter !== item.presenter ||
    details !== item.notes

  function loadDraft() {
    setTitle(item.title)
    setMinutes(String(item.minutes))
    setPresenter(item.presenter)
    setDetails(item.notes)
    setError('')
  }

  function startEdit() {
    loadDraft()
    setEditing(true)
  }

  function finishEditing() {
    setEditing(false)
    window.requestAnimationFrame(() => editButton.current?.focus())
  }

  function cancel() {
    loadDraft()
    finishEditing()
  }

  function confirm() {
    const nextTitle = title.trim()
    const nextMinutes = Number(minutes)
    if (!nextTitle) {
      setError('Give the agenda item a title.')
      return
    }
    if (!Number.isInteger(nextMinutes) || nextMinutes < 1) {
      setError('Minutes must be a whole number, 1 or more.')
      return
    }
    if (dirty) {
      saveMeeting({
        ...meeting,
        agenda: meeting.agenda.map((row) =>
          row.id === item.id
            ? { ...row, title: nextTitle, minutes: nextMinutes, presenter, notes: details }
            : row,
        ),
      })
    }
    setError('')
    finishEditing()
  }

  function remove() {
    if (!window.confirm(`Remove "${item.title}" from this agenda?`)) {
      return
    }
    saveMeeting({ ...meeting, agenda: meeting.agenda.filter((row) => row.id !== item.id) })
    onRemoved()
  }

  if (!editing) {
    const lines = item.notes
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    return (
      <section className="mr-editor" aria-label={`Agenda item ${index + 1}`}>
        <div className="mr-editor-top">
          <span className="mr-num" aria-hidden="true">
            {index + 1}
          </span>
          <h2 className="mr-item-title">{item.title}</h2>
          <button ref={editButton} className="chip" type="button" onClick={startEdit}>
            Edit item
          </button>
        </div>
        <p className="mr-item-meta">
          {item.presenter || 'No presenter'} · {item.minutes} min
        </p>
        {lines.length > 0 ? (
          <ul className="mr-item-list">
            {lines.map((line, position) => (
              <li key={position}>{line}</li>
            ))}
          </ul>
        ) : (
          <p className="mr-item-empty">No agenda details yet. Choose Edit item to add some.</p>
        )}
      </section>
    )
  }

  const presenterNames = meeting.participants.map((person) => person.name)
  if (presenter && !presenterNames.includes(presenter)) {
    presenterNames.push(presenter)
  }

  return (
    <section className="mr-editor" aria-label={`Editing agenda item ${index + 1}`}>
      <div className="mr-editor-top">
        <span className="mr-num" aria-hidden="true">
          {index + 1}
        </span>
        <input
          className="mr-title-input"
          type="text"
          value={title}
          autoFocus
          onChange={(event) => setTitle(event.target.value)}
          aria-label="Agenda item title"
        />
        <button className="chip" type="button" onClick={cancel}>
          Cancel
        </button>
        <button className="chip mr-confirm" type="button" onClick={confirm}>
          ✓ Confirm changes
        </button>
      </div>

      <div className="mr-editor-meta">
        <label className="mr-mini-field">
          <span>Presenter</span>
          <select value={presenter} onChange={(event) => setPresenter(event.target.value)}>
            <option value="">No presenter</option>
            {presenterNames.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="mr-mini-field">
          <span>Minutes</span>
          <input type="number" min="1" value={minutes} onChange={(event) => setMinutes(event.target.value)} />
        </label>
        <button className="chip" type="button" onClick={remove}>
          Remove item
        </button>
      </div>

      {error ? (
        <p className="mr-error" role="alert">
          {error}
        </p>
      ) : null}

      <label className="mr-details">
        <span className="visually-hidden">Agenda details, one per line</span>
        <textarea
          rows={3}
          value={details}
          placeholder="Agenda details, one per line"
          onChange={(event) => setDetails(event.target.value)}
        />
      </label>
    </section>
  )
}

// Current meeting notes and the previous meeting's notes, both visible without scrolling.
function NotesPanel({
  meeting,
  previous,
  flash,
}: {
  meeting: Meeting
  previous: Meeting | undefined
  flash: (message: string) => void
}) {
  const [tab, setTab] = useState<NoteTab>('Notes')
  const previousText = previous?.minutes.trim() ?? ''

  async function copyPrevious() {
    try {
      await navigator.clipboard.writeText(previousText)
      flash('Copied')
    } catch {
      flash('Could not copy')
    }
  }

  return (
    <>
      <section className="mr-notes" aria-label="Meeting notes">
        <div className="mr-tabs mr-tabs-small" role="tablist" aria-label="Notes sections">
          {NOTE_TABS.map((name) => (
            <button
              key={name}
              className="mr-tab"
              type="button"
              role="tab"
              aria-selected={tab === name}
              onClick={() => setTab(name)}
            >
              {name}
            </button>
          ))}
        </div>

        <div role="tabpanel">
          {tab === 'Notes' ? (
            <>
              <div className="mr-toolbar" aria-hidden="true">
                <button type="button" disabled title="Formatting is coming soon">
                  <b>B</b>
                </button>
                <button type="button" disabled title="Formatting is coming soon">
                  <i>I</i>
                </button>
                <button type="button" disabled title="Formatting is coming soon">
                  <u>U</u>
                </button>
              </div>
              <textarea
                className="mr-notes-area"
                value={meeting.minutes}
                placeholder="Add note here..."
                aria-label="Notes for this meeting"
                onChange={(event) => saveMeeting({ ...meeting, minutes: event.target.value })}
              />
            </>
          ) : null}

          {tab === 'Files' ? (
            meeting.files.length > 0 ? (
              <ul className="mr-files">
                {meeting.files.map((file) => (
                  <li key={file.to}>
                    <Link to={file.to}>{file.title}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mr-soon">No files are attached to this meeting.</p>
            )
          ) : null}

          {tab === 'Comments' || tab === 'Action items' || tab === 'Discussions' ? (
            <p className="mr-soon">{tab} are coming soon.</p>
          ) : null}
        </div>
      </section>

      <section className="mr-previous" aria-labelledby="mr-previous-title">
        <h2 id="mr-previous-title" className="mr-section-title">
          Previous meeting notes
        </h2>
        <div className="mr-previous-box">
          <button className="chip mr-copy" type="button" onClick={copyPrevious} disabled={!previousText}>
            Copy
          </button>
          {previous ? (
            <>
              <p className="mr-previous-meta">
                {previous.name} · {formatDateLong(previous.date)}
              </p>
              <pre className="mr-previous-text" tabIndex={0}>
                {previousText || 'No notes were recorded for that meeting.'}
              </pre>
            </>
          ) : (
            <p className="mr-soon">There is no earlier meeting in this workspace yet.</p>
          )}
        </div>
      </section>
    </>
  )
}

function SetupPanel({ meeting, flash }: { meeting: Meeting; flash: (message: string) => void }) {
  const [draft, setDraft] = useState(meeting)

  useEffect(() => {
    setDraft(meeting)
  }, [meeting])

  function patch<K extends keyof Meeting>(key: K, value: Meeting[K]) {
    setDraft((row) => ({ ...row, [key]: value }))
  }

  return (
    <form
      className="setup-form"
      onSubmit={(event) => {
        event.preventDefault()
        saveMeeting(draft)
        flash('Saved')
      }}
    >
      <h2>Setup</h2>
      <label className="field">
        <span>Meeting name</span>
        <input value={draft.name} onChange={(event) => patch('name', event.target.value)} />
      </label>
      <div className="field-row">
        <label className="field">
          <span>Date</span>
          <input type="date" value={draft.date} onChange={(event) => patch('date', event.target.value)} />
        </label>
        <label className="field">
          <span>Start time</span>
          <input type="time" value={draft.startTime} onChange={(event) => patch('startTime', event.target.value)} />
        </label>
        <label className="field">
          <span>Timezone</span>
          <select value={normalizeZone(draft.timezone)} onChange={(event) => patch('timezone', event.target.value)}>
            {TIMEZONE_OPTIONS.map((zone) => (
              <option key={zone}>{zone}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Description</span>
        <textarea rows={4} value={draft.description} onChange={(event) => patch('description', event.target.value)} />
      </label>
      <label className="field">
        <span>Meeting link</span>
        <input value={draft.zoomLink} onChange={(event) => patch('zoomLink', event.target.value)} />
      </label>
      <div className="field-row">
        <label className="field">
          <span>Reminder date</span>
          <input type="date" value={draft.reminderDate} onChange={(event) => patch('reminderDate', event.target.value)} />
        </label>
        <label className="field">
          <span>Reminder time</span>
          <input type="time" value={draft.reminderTime} onChange={(event) => patch('reminderTime', event.target.value)} />
        </label>
        <label className="field">
          <span>Reminder timezone</span>
          <select value={normalizeZone(draft.reminderTimezone)} onChange={(event) => patch('reminderTimezone', event.target.value)}>
            {TIMEZONE_OPTIONS.map((zone) => (
              <option key={zone}>{zone}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Export mode</span>
        <select value={draft.exportMode} onChange={(event) => patch('exportMode', event.target.value)}>
          {EXPORT_OPTIONS.map((mode) => (
            <option key={mode}>{mode}</option>
          ))}
        </select>
      </label>
      <div className="form-actions">
        <button className="chip" type="button" onClick={() => flash('Queued')}>
          Send reminder now
        </button>
        <button className="button-light" type="submit">
          Save settings
        </button>
      </div>
    </form>
  )
}

function ParticipantsPanel({ meeting, flash }: { meeting: Meeting; flash: (message: string) => void }) {
  const [editing, setEditing] = useState(false)
  const expectedCount = meeting.participants.filter((person) => person.expected === 'yes').length
  const pending = meeting.participants.filter((person) => person.timeProposal).length

  function patchPerson(id: string, patch: Partial<Participant>) {
    saveMeeting({
      ...meeting,
      participants: meeting.participants.map((person) => (person.id === id ? { ...person, ...patch } : person)),
    })
  }

  function cycleRole(key: 'facilitator' | 'notetaker' | 'timekeeper') {
    const names = meeting.participants.map((person) => person.name)
    const current = meeting[key]
    const index = Math.max(0, names.indexOf(current))
    const next = names[(index + 1) % names.length] || current
    const roleLabel = key === 'facilitator' ? 'Facilitator' : key === 'notetaker' ? 'Notetaker' : 'Timekeeper'
    saveMeeting({
      ...meeting,
      [key]: next,
      participants: meeting.participants.map((person) => {
        if (person.name === next) {
          return { ...person, role: roleLabel }
        }
        if (person.name === current && person.role === roleLabel) {
          return { ...person, role: 'Member' }
        }
        return person
      }),
    })
  }

  function addPerson() {
    saveMeeting({
      ...meeting,
      participants: [
        ...meeting.participants,
        {
          id: `p-${Date.now()}`,
          name: 'New participant',
          role: 'Member',
          attended: 'none',
          expected: 'none',
          note: '',
          timeProposal: '',
        },
      ],
    })
  }

  function removePerson(id: string) {
    saveMeeting({
      ...meeting,
      participants: meeting.participants.filter((person) => person.id !== id),
    })
  }

  return (
    <div className="participants-panel">
      <div className="card-heading">
        <h2>Participants</h2>
        <div className="form-actions">
          <button className="chip" type="button" onClick={() => flash('Queued')}>
            Send reminder now
          </button>
          <button className="chip" type="button" onClick={() => setEditing((open) => !open)}>
            {editing ? 'Done' : 'Edit participants'}
          </button>
        </div>
      </div>

      <div className="role-cards">
        <RoleCard title="Facilitator" value={meeting.facilitator} onEdit={() => cycleRole('facilitator')} />
        <RoleCard title="Notetaker" value={meeting.notetaker} onEdit={() => cycleRole('notetaker')} />
        <RoleCard title="Timekeeper" value={meeting.timekeeper} onEdit={() => cycleRole('timekeeper')} />
      </div>

      <p className="legend-row">
        <span>Yes ●</span>
        <span>No ○</span>
        <span>No response ◌</span>
      </p>

      <div className="table-scroll">
        <table className="participants-table">
          <thead>
            <tr>
              <th>Participant</th>
              <th>Attended</th>
              <th>Expected</th>
              <th>Note</th>
              <th>Time proposal</th>
              {editing ? <th /> : null}
            </tr>
          </thead>
          <tbody>
            {meeting.participants.map((person) => (
              <tr key={person.id}>
                <td>
                  {editing ? (
                    <input value={person.name} onChange={(event) => patchPerson(person.id, { name: event.target.value })} />
                  ) : (
                    person.name
                  )}
                </td>
                <td>
                  <MarkButton mark={person.attended} onClick={() => patchPerson(person.id, { attended: cycleMark(person.attended) })} />
                </td>
                <td>
                  <MarkButton mark={person.expected} onClick={() => patchPerson(person.id, { expected: cycleMark(person.expected) })} />
                </td>
                <td>
                  <NoteCell
                    value={person.note}
                    placeholder="+ Add Note"
                    onSave={(note) => patchPerson(person.id, { note })}
                  />
                </td>
                <td>
                  <NoteCell
                    value={person.timeProposal}
                    placeholder="+ Add Time Proposal"
                    onSave={(timeProposal) => patchPerson(person.id, { timeProposal })}
                  />
                </td>
                {editing ? (
                  <td>
                    <button className="icon-text" type="button" onClick={() => removePerson(person.id)}>
                      Remove
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing ? (
        <button className="chip" type="button" onClick={addPerson}>
          + Add participant
        </button>
      ) : null}
      <p className="participants-foot">
        {meeting.participants.length} participants, {expectedCount} expected — {pending} pending proposal
      </p>
    </div>
  )
}

function RoleCard({ title, value, onEdit }: { title: string; value: string; onEdit: () => void }) {
  return (
    <article className="role-card">
      <p>{title}</p>
      <strong>{value || 'Unassigned'}</strong>
      <button className="icon-text" type="button" onClick={onEdit}>
        Edit
      </button>
    </article>
  )
}

function MarkButton({ mark, onClick }: { mark: AttendanceMark; onClick: () => void }) {
  return (
    <button className={`mark-btn mark-${mark}`} type="button" onClick={onClick} aria-label={mark}>
      {markIcon(mark)}
    </button>
  )
}

function NoteCell({
  value,
  placeholder,
  onSave,
}: {
  value: string
  placeholder: string
  onSave: (value: string) => void
}) {
  const [open, setOpen] = useState(Boolean(value))
  const [text, setText] = useState(value)

  useEffect(() => {
    setText(value)
    setOpen(Boolean(value))
  }, [value])

  if (!open) {
    return (
      <button className="icon-text" type="button" onClick={() => setOpen(true)}>
        {placeholder}
      </button>
    )
  }

  return (
    <input
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={() => onSave(text)}
    />
  )
}

function OverviewPanel({ meeting, now }: { meeting: Meeting; now: number }) {
  const planned = plannedMinutes(meeting)
  const actual = Math.round(actualMinutesTotal(meeting, now))
  const stage: MeetingStatus =
    meeting.status === 'completed' ? 'completed' : meeting.status === 'running' ? 'running' : 'planning'

  function overviewCopy() {
    if (stage === 'running') {
      return 'Meeting is running. Agenda timers update actual duration as items are started and stopped.'
    }
    if (stage === 'completed') {
      return 'Meeting is completed. Timers are stopped.'
    }
    return 'Meeting has been planned. Status will update to Running when a timer is started on the first agenda item.'
  }

  function setPresenter(item: AgendaItem, presenter: string) {
    saveMeeting({
      ...meeting,
      agenda: meeting.agenda.map((row) => (row.id === item.id ? { ...row, presenter } : row)),
    })
  }

  return (
    <div className="overview-panel">
      <h2>Overview</h2>
      <p>{overviewCopy()}</p>
      <ol className="status-stepper">
        {(['planning', 'running', 'completed'] as const).map((step) => {
          const done =
            (step === 'planning' && stage !== 'planning') ||
            (step === 'running' && stage === 'completed')
          const current = step === stage
          return (
            <li key={step} className={`${current ? 'current' : ''} ${done ? 'done' : ''}`}>
              <button type="button" onClick={() => setMeetingStatus(meeting.id, step)}>
                {done ? '✓ ' : ''}
                {step[0].toUpperCase() + step.slice(1)}
              </button>
            </li>
          )
        })}
      </ol>

      <h3>Meeting Description</h3>
      <p>{meeting.description}</p>

      <h3>Roles</h3>
      <table className="roles-table">
        <thead>
          <tr>
            <th>Participant</th>
            <th>Role</th>
            <th>Expected</th>
          </tr>
        </thead>
        <tbody>
          {meeting.participants.map((person) => (
            <tr key={person.id}>
              <td>{person.name}</td>
              <td>{person.role}</td>
              <td>{markIcon(person.expected)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Agenda</h3>
      <div className="table-scroll">
        <table className="overview-agenda">
          <thead>
            <tr>
              <th>Item</th>
              <th>Presenter</th>
              <th>Planned duration (minutes)</th>
              <th>Actual duration (minutes)</th>
            </tr>
          </thead>
          <tbody>
            {meeting.agenda.map((item, index) => (
              <tr key={item.id}>
                <td>
                  {index + 1}. {item.title}
                </td>
                <td>
                  {stage === 'planning' && !item.presenter ? (
                    <label className="presenter-field">
                      <span className="visually-hidden">Presenter</span>
                      <select value={item.presenter} onChange={(event) => setPresenter(item, event.target.value)}>
                        <option value="">+ add presenter</option>
                        {meeting.participants.map((person) => (
                          <option key={person.id}>{person.name}</option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <select value={item.presenter} onChange={(event) => setPresenter(item, event.target.value)}>
                      <option value="">—</option>
                      {meeting.participants.map((person) => (
                        <option key={person.id}>{person.name}</option>
                      ))}
                    </select>
                  )}
                </td>
                <td>{item.minutes} minutes</td>
                <td>{displayActual(item, now)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="overview-total">
        Total Duration: {planned} minutes
        {stage === 'completed' || actual > 0 ? ` (Actual Duration: ${actual} minutes)` : ''}
      </p>
      <h3>Files</h3>
      <p>Files can be attached and reviewed here</p>
    </div>
  )
}

function ReportsOverlay({
  meeting,
  scribe,
  setScribe,
  onClose,
}: {
  meeting: Meeting
  scribe: ScribeSession
  setScribe: Dispatch<SetStateAction<ScribeSession>>
  onClose: () => void
}) {
  const [minutes, setMinutes] = useState(meeting.minutes)
  const documentText = meeting.agendaDocument || buildAgendaDocument(meeting)
  const { showSummary, tab } = scribe

  useEffect(() => {
    setMinutes(meeting.minutes)
  }, [meeting.minutes])

  const when = meeting.date
    ? `${formatDateLong(meeting.date)} at ${formatTime(meeting.startTime)}`
    : 'Date not set'

  return (
    <div className="reports-layer">
      <button className="reports-backdrop" type="button" aria-label="Close reports" onClick={onClose} />
      <aside
        className={`reports-drawer${showSummary ? ' has-scribe-summary' : ''}`}
        role="dialog"
        aria-labelledby="reports-title"
      >
        <header className="reports-head">
          <h2 id="reports-title">Reports</h2>
          <button className="icon-button reports-close" type="button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="reports-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'agenda'}
            onClick={() => setScribe((session) => ({ ...session, tab: 'agenda' }))}
          >
            Meeting agenda
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'minutes'}
            onClick={() => setScribe((session) => ({ ...session, tab: 'minutes' }))}
          >
            Meeting minutes
          </button>
        </div>
        {tab === 'agenda' ? (
          <div className="reports-body" role="tabpanel">
            <h3>{meeting.name}</h3>
            <p className="reports-when">{when}</p>
            <pre className="agenda-doc">{documentText}</pre>
          </div>
        ) : (
          <div className="reports-body" role="tabpanel">
            <div className="minutes-editor">
              <label className="field">
                <span>Meeting minutes</span>
                <textarea
                  rows={10}
                  value={minutes}
                  onChange={(event) => setMinutes(event.target.value)}
                  onBlur={() => saveMeeting({ ...meeting, minutes })}
                />
              </label>
              <button className="button-light" type="button" onClick={() => saveMeeting({ ...meeting, minutes })}>
                Save minutes
              </button>
            </div>
            <p className="placeholder-note">Weaver Scribe is coming soon.</p>
          </div>
        )}
        <p className="placeholder-note">Ask Weaver and recording are coming soon.</p>
      </aside>
    </div>
  )
}

export default MeetingRoomRestylePage
