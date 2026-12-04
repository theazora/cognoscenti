import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { workspaceFromPath } from '../data/workspaces'

type AttendanceStatus = 'present' | 'absent' | 'not-invited' | 'no-response'

type Column = { id: string; name: string; date: string; when: string }

const COLUMNS: Column[] = [
  { id: 'm18', name: 'Weekly meeting #18', date: '2026-10-12', when: 'Oct 12, 2026 at 4:30 PM' },
  { id: 'm17', name: 'Weekly meeting #17', date: '2026-10-05', when: 'Oct 5, 2026 at 4:30 PM' },
  { id: 'm16', name: 'Weekly Meeting #16', date: '2026-09-28', when: 'Sep 28, 2026 at 4:30 PM' },
]

const PEOPLE: { initials: string; name: string; marks: Record<string, AttendanceStatus> }[] = [
  { initials: 'EH', name: 'Evelyn Harper', marks: { m18: 'present', m17: 'present', m16: 'present' } },
  { initials: 'LO', name: "Liam O'Connor", marks: { m18: 'present', m17: 'present', m16: 'no-response' } },
  { initials: 'MC', name: 'Maya Chen', marks: { m18: 'absent', m17: 'absent', m16: 'absent' } },
  { initials: 'NP', name: 'Noah Patel', marks: { m18: 'not-invited', m17: 'not-invited', m16: 'not-invited' } },
  { initials: 'SM', name: 'Sophia Martinez', marks: { m18: 'present', m17: 'absent', m16: 'absent' } },
  { initials: 'JL', name: 'Jackson Lee', marks: { m18: 'no-response', m17: 'present', m16: 'present' } },
  { initials: 'OK', name: 'Olivia Kim', marks: { m18: 'no-response', m17: 'not-invited', m16: 'present' } },
  { initials: 'EB', name: 'Ethan Brooks', marks: { m18: 'not-invited', m17: 'not-invited', m16: 'absent' } },
]

const LEGEND: { id: AttendanceStatus; label: string }[] = [
  { id: 'present', label: 'Present' },
  { id: 'absent', label: 'Absent' },
  { id: 'not-invited', label: 'Not Invited' },
  { id: 'no-response', label: 'No Response' },
]

const LABEL: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  'not-invited': 'Not invited',
  'no-response': 'No response',
}

function AttendanceHistoryPage() {
  const workspace = workspaceFromPath('/')
  const [from, setFrom] = useState('2026-09-28')
  const [to, setTo] = useState('2026-10-12')
  const [editingRange, setEditingRange] = useState(false)

  const columns = useMemo(
    () => COLUMNS.filter((column) => column.date >= from && column.date <= to),
    [from, to],
  )

  return (
    <section className="meeting-page attendance-page">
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
          <span aria-current="page">Attendance History</span>
        </span>
      </nav>

      <p className="meeting-hub-chip">UX Primary Group</p>
      <header className="meeting-page-head">
        <div>
          <h1>Attendance History</h1>
          <p className="attendance-zone">Time zone: Eastern Time (EST) America/New_York</p>
        </div>
        <Link className="button-solid" to="/meetings/new">
          + Create New Meeting
        </Link>
      </header>

      <div className="attendance-toolbar">
        <button
          className="chip"
          type="button"
          onClick={() => {
            setFrom('2026-10-12')
            setTo('2026-10-12')
            setEditingRange(false)
          }}
        >
          Go to Today
        </button>
        <button className="button-solid attendance-range-button" type="button" onClick={() => setEditingRange((open) => !open)}>
          Sep 28–Oct 12, 2026
        </button>
        <ul className="attendance-legend">
          {LEGEND.map((item) => (
            <li key={item.id}>
              <span className={`att-pill att-${item.id}`}>{item.label}</span>
            </li>
          ))}
        </ul>
      </div>

      {editingRange ? (
        <div className="field-row attendance-range">
          <label className="field">
            <span>From</span>
            <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </label>
          <label className="field">
            <span>To</span>
            <input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </label>
        </div>
      ) : null}

      <div className="table-scroll attendance-card">
        {columns.length === 0 ? (
          <p className="empty-copy">No meetings in this date range.</p>
        ) : (
          <table className="attendance-table">
            <thead>
              <tr>
                <th>Participant</th>
                {columns.map((column) => (
                  <th key={column.id}>
                    <span>{column.name}</span>
                    <small>{column.when}</small>
                  </th>
                ))}
                <th>Attendance Rate</th>
              </tr>
            </thead>
            <tbody>
              {PEOPLE.map((person) => {
                const present = columns.filter((column) => person.marks[column.id] === 'present').length
                const rate = columns.length ? present / columns.length : 0
                return (
                  <tr key={person.name}>
                    <th scope="row">
                      <span className="att-person">
                        <span className="avatar" aria-hidden="true">{person.initials}</span>
                        {person.name}
                      </span>
                    </th>
                    {columns.map((column) => {
                      const mark = person.marks[column.id] ?? 'no-response'
                      return (
                        <td key={column.id}>
                          <span className={`att-pill att-${mark}`}>{LABEL[mark]}</span>
                        </td>
                      )
                    })}
                    <td>
                      <span className="att-rate" title={`${present}/${columns.length}`}>
                        <span style={{ width: `${Math.round(rate * 100)}%` }} />
                      </span>
                      <small>
                        {present}/{columns.length}
                      </small>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}

export default AttendanceHistoryPage
