import { useEffect, useMemo, useState } from 'react'
import type { DragEvent, FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { openWorkspace } from '../data/live'
import {
  DEFAULT_DATE,
  DEFAULT_TIME,
  DEFAULT_ZONE,
  TIMEZONE_OPTIONS,
  getMeeting,
  useMeetings,
  type AgendaItem,
} from '../data/meetings'
import { useSession } from '../data/session'
import { weaverPost } from '../data/weaver'
import { emptyWorkspace, normalizeWorkspaceId, useWorkspaces, workspaceById } from '../data/workspaces'

const ZONE_OFFSET: Record<string, string> = {
  'EST (US & Canada)': '-05:00',
  'EDT (US & Canada)': '-04:00',
  'CST (US & Canada)': '-06:00',
  'PST (US & Canada)': '-08:00',
}

const STARTER = ['Admin', 'Report', 'Discussion', 'Decision', 'Closing']

function blankAgenda(): AgendaItem[] {
  return STARTER.map((title, index) => ({
    id: `starter-${index}`,
    title,
    minutes: 0,
    actualMinutes: null,
    timerRunning: false,
    timerStartedAt: null,
    presenter: '',
    notes: '',
  }))
}

function startMillis(date: string, time: string, zone: string) {
  const offset = ZONE_OFFSET[zone] ?? '-05:00'
  const parsed = Date.parse(`${date}T${time}:00${offset}`)
  return Number.isNaN(parsed) ? Date.now() : parsed
}

function NewMeetingPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const session = useSession()
  const meetings = useMeetings()
  const fromAll = params.get('from') === 'all'
  useWorkspaces()
  const workspaceId = normalizeWorkspaceId(params.get('workspace'))
  const existing = params.get('id') ? getMeeting(params.get('id') as string) : undefined
  const workspace =
    workspaceById(existing ? normalizeWorkspaceId(existing.workspaceId) : workspaceId) ?? emptyWorkspace()

  const [name, setName] = useState(existing?.name ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [startTime, setStartTime] = useState(existing?.startTime ?? '')
  const [timezone, setTimezone] = useState(existing?.timezone ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [agenda, setAgenda] = useState<AgendaItem[]>(existing?.agenda ?? blankAgenda())
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const row = params.get('id') ? getMeeting(params.get('id') as string) : undefined
    if (!row) {
      return
    }
    setName(row.name)
    setDate(row.date || DEFAULT_DATE)
    setStartTime(row.startTime || DEFAULT_TIME)
    setTimezone(row.timezone || DEFAULT_ZONE)
    setDescription(row.description)
    setAgenda(row.agenda)
  }, [params])

  const total = useMemo(() => agenda.reduce((sum, item) => sum + (Number(item.minutes) || 0), 0), [agenda])
  const cancelTo = fromAll ? '/meetings/all' : workspace.path

  function clonePrevious() {
    const previous = meetings.find((row) => row.workspaceId === workspace.id) ?? meetings[0]
    if (!previous) {
      return
    }
    setName(previous.name ? `${previous.name} copy` : name)
    setDescription(previous.description)
    setTimezone(previous.timezone || timezone)
    setStartTime(previous.startTime || startTime)
    if (previous.agenda.length) {
      setAgenda(
        previous.agenda.map((item, index) => ({
          ...item,
          id: `clone-${index}-${Date.now()}`,
          timerRunning: false,
          timerStartedAt: null,
          actualMinutes: null,
        })),
      )
    }
  }

  function updateItem(id: string, patch: Partial<AgendaItem>) {
    setAgenda((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  }

  function removeItem(id: string) {
    setAgenda((rows) => rows.filter((row) => row.id !== id))
  }

  function addItem() {
    setAgenda((rows) => [
      ...rows,
      {
        id: `ag-${Date.now()}`,
        title: 'New item',
        minutes: 10,
        actualMinutes: null,
        timerRunning: false,
        timerStartedAt: null,
        presenter: '',
        notes: '',
      },
    ])
  }

  function onDragStart(index: number) {
    setDragIndex(index)
  }

  function onDrop(index: number) {
    if (dragIndex == null || dragIndex === index) {
      setDragIndex(null)
      return
    }
    setAgenda((rows) => {
      const next = rows.slice()
      const [moved] = next.splice(dragIndex, 1)
      next.splice(index, 0, moved)
      return next
    })
    setDragIndex(null)
  }

  function onDragOver(event: DragEvent) {
    event.preventDefault()
  }

  async function saveMeeting(state: number) {
    if (!workspace.siteKey || !workspace.pageKey) {
      setError('Open a workspace before creating a meeting.')
      return
    }
    if (!name.trim()) {
      setError('A meeting needs a name.')
      return
    }
    setPending(true)
    setError('')
    try {
      const created = await weaverPost<{ id?: string }>(
        `/v/${encodeURIComponent(workspace.siteKey)}/${encodeURIComponent(workspace.pageKey)}/meetingCreate.json`,
        {
          name: name.trim(),
          state,
          startTime: startMillis(date, startTime, timezone),
          duration: total,
          description: description.trim(),
          agenda: agenda
            .filter((item) => item.title.trim())
            .map((item, index) => ({
              selected: true,
              subject: item.title.trim(),
              duration: item.minutes,
              position: index + 1,
            })),
        },
      )
      const you = session.status === 'signed-in' ? session.user : null
      await openWorkspace(workspace.siteKey, workspace.pageKey, you)
      if (created.id) {
        navigate(`/meetings/${created.id}?workspace=${encodeURIComponent(workspace.id)}`)
        return
      }
      navigate(workspace.path)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to save the meeting.')
    } finally {
      setPending(false)
    }
  }

  function onDraft() {
    void saveMeeting(0)
  }

  function onCreate(event: FormEvent) {
    event.preventDefault()
    void saveMeeting(1)
  }

  const summaryDate = date ? new Date(`${date}T12:00`).toLocaleDateString('en-US') : 'Not set'
  const summaryTime = startTime ? `${startTime}${timezone ? ` ${timezone}` : ''}` : 'Not set'

  return (
    <section className="meeting-page create-meeting">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <span className="breadcrumb-item">
          <img src="/house0.svg" alt="" width={12} height={12} />
          <Link to={workspace.path || '/'}>Workspace Home</Link>
        </span>
        <span className="breadcrumb-item">
          <img src="/chevron-right0.svg" alt="" width={12} height={12} />
          <Link to="/meetings">Meetings</Link>
        </span>
        <span className="breadcrumb-item">
          <img src="/chevron-right0.svg" alt="" width={12} height={12} />
          <span aria-current="page">Creating Meeting</span>
        </span>
      </nav>

      <header className="meeting-page-head">
        <div>
          <h1>Create Meeting</h1>
          <p className="description">Provide the basic information below to set up your meeting.</p>
        </div>
        <button className="chip" type="button" onClick={clonePrevious}>
          Clone Previous Meeting
        </button>
      </header>

      <form className="create-meeting-layout" onSubmit={onCreate}>
        <div className="create-meeting-main">
          <section className="panel create-meeting-card">
            <h2>Meeting details <span className="required-note">* indicates required field</span></h2>
            <div className="field-row">
              <label className="field">
                <span>Meeting name *</span>
                <input
                  value={name}
                  placeholder="eg. UX Primary Group Meeting"
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Date *</span>
                <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
              </label>
            </div>
            <div className="field-row">
              <label className="field">
                <span>Start time *</span>
                <input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} required />
              </label>
              <label className="field">
                <span>Timezone *</span>
                <select value={timezone} onChange={(event) => setTimezone(event.target.value)} required>
                  <option value="">Select option</option>
                  {TIMEZONE_OPTIONS.map((zone) => (
                    <option key={zone}>{zone}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>Meeting description *</span>
              <textarea
                rows={4}
                value={description}
                placeholder="Description goes here"
                onChange={(event) => setDescription(event.target.value)}
                required
              />
            </label>
          </section>

          <section className="panel create-meeting-card agenda-editor" aria-labelledby="agenda-title">
            <h2 id="agenda-title">Build your agenda</h2>
            <p className="description">Recommended agenda items are added below. Edit, remove, or add your own items.</p>
            <button className="button-solid" type="button" onClick={addItem}>
              + Add New Item
            </button>
            <div className="agenda-edit-head">
              <span>Agenda items</span>
              <span>Duration</span>
            </div>
            <ul className="agenda-edit-list">
              {agenda.map((item, index) => (
                <li
                  key={item.id}
                  className={`agenda-edit-row${dragIndex === index ? ' dragging' : ''}`}
                  draggable
                  onDragStart={() => onDragStart(index)}
                  onDragOver={onDragOver}
                  onDrop={() => onDrop(index)}
                >
                  <span className="drag-handle" aria-hidden="true">
                    ⋮⋮
                  </span>
                  <div className="agenda-edit-copy">
                    <input
                      aria-label="Agenda item"
                      value={item.title}
                      onChange={(event) => updateItem(item.id, { title: event.target.value })}
                    />
                    <input
                      aria-label={`Description for ${item.title}`}
                      value={item.notes}
                      placeholder="Description goes here"
                      onChange={(event) => updateItem(item.id, { notes: event.target.value })}
                    />
                  </div>
                  <label className="minutes-field">
                    <input
                      type="number"
                      min={0}
                      value={item.minutes}
                      onChange={(event) => updateItem(item.id, { minutes: Number(event.target.value) || 0 })}
                    />
                    mins
                  </label>
                  <button className="agenda-remove" type="button" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.title}`}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </section>
          {error ? <p className="form-error">{error}</p> : null}
        </div>

        <aside className="panel create-meeting-summary">
          <p className="eyebrow">Meeting summary</p>
          <h2>{name.trim() || 'Untitled Meeting'}</h2>
          <p><span>Date</span> {summaryDate}</p>
          <p><span>Time</span> {summaryTime}</p>
          <p><span>Agenda</span> {total} mins · {agenda.length} items</p>
          <button className="button-solid" type="submit" disabled={pending}>
            {pending ? 'Saving…' : 'Create Meeting'}
          </button>
          <button className="button-light" type="button" onClick={onDraft} disabled={pending}>
            Save as Draft
          </button>
          <Link className="text-link" to={cancelTo}>
            Cancel
          </Link>
        </aside>
      </form>
    </section>
  )
}

export default NewMeetingPage
