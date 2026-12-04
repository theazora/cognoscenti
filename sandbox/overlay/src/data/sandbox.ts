import { replaceDiscussions, type Discussion } from './discussions'
import { replaceDocuments, setDocumentOwner, type WorkspaceDocument } from './documents'
import { replaceMeetings, type Meeting } from './meetings'
import { replaceProfiles, type Profile } from './profiles'
import { peopleFor, TEST_MEETING_PARTICIPANTS, type CircleId } from './testdata'
import {
  emptyWorkspace,
  replaceWorkspaces,
  upsertWorkspace,
  workspaceIdFor,
  workspacePath,
  type WorkspaceDemo,
} from './workspaces'
import type { SessionUser, SessionWorkspace } from './session'

function clockLabel(time: string) {
  const [hourText, minuteText] = time.split(':')
  const hour = Number(hourText)
  const minute = minuteText ?? '00'
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 || 12
  return `${hour12}:${minute} ${suffix}`
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return ''
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const SITE = 'ida'

type Team = {
  pageKey: string
  circle: CircleId
  code: string
  name: string
  description: string
  parent?: boolean
}

const TEAMS: Team[] = [
  {
    pageKey: 'organization',
    circle: 'organization',
    code: 'DA',
    name: 'Fall 2026 Integrated Digital Agency',
    description: 'Main organization workspace',
    parent: true,
  },
  {
    pageKey: 'ux',
    circle: 'ux',
    code: 'UX',
    name: 'UX Primary Group',
    description:
      'A shared space for the UX team to plan meetings, share research and give feedback on the Circle Weaver redesign.',
  },
  {
    pageKey: 'dev',
    circle: 'dev',
    code: 'DT',
    name: 'Development Team',
    description: '',
  },
  {
    pageKey: 'branding',
    circle: 'branding',
    code: 'BM',
    name: 'Branding, Marketing, and Motion Graphics',
    description: '',
  },
  {
    pageKey: 'marketing',
    circle: 'marketing',
    code: 'MT',
    name: 'Marketing Team',
    description: '',
  },
  {
    pageKey: 'logistics',
    circle: 'logistics',
    code: 'TW',
    name: 'Test Workspace',
    description: '',
  },
]

type SeedBundle = {
  team: Team
  meeting: { id: string; name: string; date: string; startTime: string; description: string; agenda?: string[] }
  discussions: {
    id: string
    title: string
    author: string
    lastActivity: string
    summary?: string
    status?: 'open' | 'draft'
    replies?: number
  }[]
  documents: { id: string; name: string; kind: WorkspaceDocument['kind']; owner: string; updatedAt: string; sizeLabel?: string; href?: string }[]
  actionTitle: string
  actionMeta: string
  actions?: { title: string; meta: string; priority?: 'high' | 'medium' | 'low' }[]
}

const SEEDS: SeedBundle[] = [
  {
    team: TEAMS[0],
    meeting: {
      id: 'org-planning',
      name: 'Organization Planning Meeting',
      date: '2026-10-27',
      startTime: '10:00',
      description: 'Agenda: 4 items',
    },
    documents: [
      { id: 'org-handbook', name: 'Organization handbook', kind: 'doc', owner: 'Jane Doe', updatedAt: '2026-10-08T12:00' },
      { id: 'org-plan', name: 'Quarterly plan', kind: 'slides', owner: 'Mira Finch', updatedAt: '2026-10-06T12:00' },
      { id: 'org-chart', name: 'Org chart', kind: 'image', owner: 'Jules Reed', updatedAt: '2026-10-02T12:00' },
    ],
    discussions: [],
    actionTitle: 'Publish organization goals for fall',
    actionMeta: 'Due Oct 30',
  },
  {
    team: TEAMS[1],
    meeting: {
      id: 'design-review',
      name: 'Design review',
      date: '2026-10-09',
      startTime: '19:00',
      description: 'Agenda: 6 items',
      agenda: ['Welcome', 'Research share', 'Mid-fi wireframes', 'Discussion', 'Decision', 'Closing'],
    },
    documents: [
      { id: 'ux-wireframes', name: 'Mid-fi Wireframes – Peer Review', kind: 'pdf', owner: 'Users Name', updatedAt: '2026-10-09T19:30', sizeLabel: '2.4 MB' },
      { id: 'ux-findings', name: 'Weaver UX Heuristic Front Page Findings', kind: 'slides', owner: 'Iryna W.', updatedAt: '2026-10-12T12:00', sizeLabel: '4.2 MB' },
      { id: 'ux-findings-2', name: 'Weaver UX Heuristic Front Page Findings 2', kind: 'slides', owner: 'Iryna W.', updatedAt: '2026-10-12T12:00', sizeLabel: '3.8 MB' },
      { id: 'ux-board', name: 'Journey Mapping Board', kind: 'link', owner: 'Chelsea D.', updatedAt: '2026-10-11T12:00', href: 'https://miro.com/app/board/ux-journey-mapping' },
      { id: 'ux-journeys', name: 'User Journey Maps (Current & Future)', kind: 'pdf', owner: 'Chelsea D.', updatedAt: '2026-10-11T12:00', sizeLabel: '21 MB' },
      { id: 'ux-notes', name: 'Research notes', kind: 'doc', owner: 'Thea B.', updatedAt: '2026-10-08T12:00', sizeLabel: '180 KB' },
      { id: 'ux-persona', name: 'Placeholder Persona 5', kind: 'image', owner: 'Brice Jordan', updatedAt: '2026-10-10T12:00', sizeLabel: '1.1 MB' },
      { id: 'ux-audit', name: 'Heuristic audit spreadsheet', kind: 'doc', owner: 'Jeanne T.', updatedAt: '2026-10-07T12:00', sizeLabel: '640 KB' },
      { id: 'ux-flow', name: 'Admin flow', kind: 'slides', owner: 'Stacy Holloway', updatedAt: '2026-10-06T12:00', sizeLabel: '2.1 MB' },
      { id: 'ux-style', name: 'Component sticker sheet', kind: 'pdf', owner: 'Users Name', updatedAt: '2026-10-04T12:00', sizeLabel: '8 MB' },
      { id: 'ux-proto', name: 'Clickable prototype', kind: 'link', owner: 'Chelsea D.', updatedAt: '2026-10-03T12:00', href: 'https://www.figma.com/proto/weaver-admin' },
      { id: 'ux-interview', name: 'Interview clips', kind: 'image', owner: 'Thea B.', updatedAt: '2026-09-28T12:00', sizeLabel: '14 MB' },
      { id: 'ux-retro', name: 'Sprint retro slides', kind: 'slides', owner: 'Jeanne T.', updatedAt: '2026-09-22T12:00', sizeLabel: '3.2 MB' },
    ],
    discussions: [
      { id: 'team-input', title: 'Team member input', summary: "Collecting each member's availability and preferred tasks", author: 'Thea B.', lastActivity: '2h ago', status: 'open', replies: 8 },
      { id: 'simple-rules', title: 'Simple Rules & Workflow', summary: 'Agreeing on how we name files and hand off work', author: 'Jeanne T.', lastActivity: 'Yesterday', status: 'open', replies: 5 },
      { id: 'heuristic', title: 'Division of Heuristic Evaluation', summary: 'Who evaluates which pages of Weaver', author: 'Chelsea D.', lastActivity: '3 days ago', status: 'open', replies: 12 },
      { id: 'stakeholder-q', title: 'Stakeholder Questions', summary: 'Questions to bring to the next stakeholder meeting', author: 'Brice Jordan', lastActivity: 'Sep 15', status: 'draft', replies: 0 },
      { id: 'tuesday-notes', title: 'Tuesday Stakeholder Meeting Discussion Notes', summary: "Notes and follow-ups from Tuesday's meeting", author: 'Stacy Holloway', lastActivity: 'Sep 11', status: 'open', replies: 4 },
      { id: 'dividing-ux', title: 'Dividing the UX Group', summary: 'Splitting into sub-teams for the semester', author: 'Users Name', lastActivity: 'Aug 28', status: 'open', replies: 9 },
    ],
    actionTitle: 'Upload journey map to Documents',
    actionMeta: 'Assigned to you · Due Nov 2',
    actions: [
      { title: 'Upload journey map to Documents', meta: 'Assigned to you · Due Nov 2', priority: 'medium' },
      { title: 'Finalize mid-fi wireframes for review', meta: 'Assigned to Users Name · Due Oct 30', priority: 'high' },
      { title: 'Tag discussion topics by sub-team', meta: 'Assigned to Iryna J. · Due Nov 6', priority: 'low' },
    ],
  },
  {
    team: TEAMS[2],
    meeting: {
      id: 'dev-sprint',
      name: 'Sprint planning',
      date: '2026-10-28',
      startTime: '11:00',
      description: 'Agenda: 6 items',
    },
    documents: [
      { id: 'dev-api', name: 'API checklist', kind: 'doc', owner: 'Wren Maple', updatedAt: '2026-10-14T12:00' },
      { id: 'dev-arch', name: 'Architecture sketch', kind: 'slides', owner: 'Remy Oak', updatedAt: '2026-10-09T12:00' },
    ],
    discussions: [],
    actionTitle: 'Stabilize live transcript stream',
    actionMeta: 'Due Oct 29',
  },
  {
    team: TEAMS[3],
    meeting: {
      id: 'brand-review',
      name: 'Brand review',
      date: '2026-10-29',
      startTime: '14:00',
      description: 'Agenda: 3 items',
    },
    documents: [
      { id: 'brand-logo', name: 'Logo kit', kind: 'image', owner: 'Jules Reed', updatedAt: '2026-10-07T12:00' },
      { id: 'brand-tokens', name: 'Color tokens', kind: 'doc', owner: 'Ivy Wisp', updatedAt: '2026-10-05T12:00' },
    ],
    discussions: [],
    actionTitle: 'Align sidebar icons with the kit',
    actionMeta: 'Due Nov 4',
  },
  {
    team: TEAMS[4],
    meeting: {
      id: 'campaign-standup',
      name: 'Campaign standup',
      date: '2026-10-31',
      startTime: '09:30',
      description: 'Agenda: 4 items',
    },
    documents: [
      { id: 'mkt-brief', name: 'Launch brief', kind: 'doc', owner: 'Casey Drift', updatedAt: '2026-10-13T12:00' },
      { id: 'mkt-copy', name: 'Site copy deck', kind: 'slides', owner: 'Dana Frost', updatedAt: '2026-10-04T12:00' },
    ],
    discussions: [],
    actionTitle: 'Publish the fall launch brief',
    actionMeta: 'Due Nov 1',
  },
  {
    team: TEAMS[5],
    meeting: {
      id: 'ops-huddle',
      name: 'Ops huddle',
      date: '2026-10-30',
      startTime: '08:45',
      description: 'Agenda: 5 items',
    },
    documents: [
      { id: 'ops-venue', name: 'Venue checklist', kind: 'doc', owner: 'Morgan Moss', updatedAt: '2026-10-15T12:00' },
      { id: 'ops-supply', name: 'Supply inventory', kind: 'doc', owner: 'Niko Vale', updatedAt: '2026-10-03T12:00' },
    ],
    discussions: [],
    actionTitle: 'Book the Nov all-hands room',
    actionMeta: 'Due Oct 31',
  },
]

export const SANDBOX_USER: SessionUser = {
  name: 'Users Name',
  key: 'users-name',
  uid: 'users-name',
  preferred: 'users.name@example.com',
  timeZone: 'America/New_York',
  description: 'Steward',
  lastLogin: Date.now(),
}

export function sandboxSessionWorkspaces(): SessionWorkspace[] {
  return TEAMS.map((team) => ({
    name: team.name,
    siteKey: SITE,
    pageKey: team.pageKey,
    comboKey: `${SITE}/${team.pageKey}`,
    parentKey: team.parent ? '' : `${SITE}/organization`,
  }))
}

function participants(): Meeting['participants'] {
  return TEST_MEETING_PARTICIPANTS.map((row, index) => ({
    id: `part-${index}`,
    name: row.name,
    role: row.role,
    attended: row.attended,
    expected: row.expected,
    note: row.note,
    timeProposal: row.timeProposal,
  }))
}

function asMeeting(seed: SeedBundle, workspaceId: string): Meeting {
  return {
    id: seed.meeting.id,
    name: seed.meeting.name,
    date: seed.meeting.date,
    startTime: seed.meeting.startTime,
    timezone: 'EST (US & Canada)',
    description: seed.meeting.description,
    zoomLink: 'https://zoom.us/j/meeting-id',
    reminderDate: '',
    reminderTime: '',
    reminderTimezone: '',
    exportMode: '',
    agenda: (seed.meeting.agenda ?? ['Welcome', 'Updates', 'Decisions']).map((title, index) => ({
      id: `a${index + 1}`,
      title,
      minutes: 10,
      actualMinutes: null,
      timerRunning: false,
      timerStartedAt: null,
      presenter: index === 0 ? 'Users Name' : '',
      notes: '',
    })),
    participants: participants(),
    facilitator: 'Jane Doe',
    notetaker: 'Wren Maple',
    timekeeper: 'Robin Quill',
    files: [],
    minutes: '',
    agendaDocument: '',
    status: 'planned',
    workspaceId,
  }
}

function asDocuments(seed: SeedBundle, workspaceId: string): WorkspaceDocument[] {
  return seed.documents.map((row) => ({
    id: row.id,
    workspaceId,
    name: row.name,
    description: '',
    kind: row.kind,
    extension:
      row.kind === 'slides' ? 'pptx' : row.kind === 'image' ? 'png' : row.kind === 'pdf' ? 'pdf' : row.kind === 'link' ? 'url' : 'docx',
    sizeLabel: row.sizeLabel ?? '24 KB',
    ownerName: row.owner,
    ownerInitials: initialsFor(row.owner),
    createdAt: row.updatedAt,
    updatedAt: row.updatedAt,
    href: row.href ?? '',
    notify: false,
  }))
}

function asDiscussions(seed: SeedBundle, workspaceId: string): Discussion[] {
  return seed.discussions.map((row) => ({
    id: row.id,
    title: row.title,
    summary: row.summary ?? '',
    body: row.summary ?? '',
    status: row.status ?? 'open',
    authorName: row.author,
    authorInitials: initialsFor(row.author),
    replies: row.replies ?? 2,
    lastActivity: row.lastActivity,
    workspaceId,
  }))
}

function asProfiles(circle: CircleId, workspaceId: string, workspaceName: string, path: string): Profile[] {
  return peopleFor(circle).map((person) => ({
    slug: person.name.toLowerCase().replace(/\s+/g, '-'),
    initials: person.initials,
    name: person.name,
    you: person.you,
    email: person.you ? SANDBOX_USER.preferred : `${person.initials.toLowerCase()}@example.com`,
    timeZone: person.you ? SANDBOX_USER.timeZone : 'America/New_York',
    description: person.you ? SANDBOX_USER.description : '',
    key: person.you ? SANDBOX_USER.key : person.name.toLowerCase().replace(/\s+/g, '-'),
    lastLogin: person.you ? SANDBOX_USER.lastLogin : 0,
    theme: 'default' as const,
    memberships: [
      {
        workspaceId,
        workspaceKey: workspaceId,
        workspaceName,
        path,
        role: person.role,
      },
    ],
  }))
}

function hierarchy() {
  return TEAMS.map((team, index) => ({
    name: team.name,
    detail: team.description,
    level: team.parent ? 0 : 1,
    path: workspacePath(SITE, team.pageKey),
    // keep stable order with organization first
    order: index,
  })).map(({ order: _order, ...row }) => row)
}

function childrenOfParent(): WorkspaceDemo['children'] {
  return TEAMS.filter((team) => !team.parent).map((team) => ({
    path: workspacePath(SITE, team.pageKey),
    code: team.code,
    name: team.name,
    members: peopleFor(team.circle).length,
  }))
}

function buildDemo(seed: SeedBundle): WorkspaceDemo {
  const { team } = seed
  const path = workspacePath(SITE, team.pageKey)
  const id = workspaceIdFor(SITE, team.pageKey)
  const people = peopleFor(team.circle)
  const meetingDate = new Date(`${seed.meeting.date}T${seed.meeting.startTime}`)
  const documents = asDocuments(seed, id)
  const discussions = asDiscussions(seed, id)
  const actions: { title: string; meta: string; priority?: 'high' | 'medium' | 'low' }[] =
    seed.actions ?? [{ title: seed.actionTitle, meta: seed.actionMeta }]

  return emptyWorkspace({
    id,
    path,
    siteKey: SITE,
    pageKey: team.pageKey,
    code: team.code,
    name: team.name,
    description: team.description,
    members: people.length,
    stewards: people.filter((person) => person.role === 'steward').length,
    documentCount: documents.length,
    openActions: actions.length,
    activityLabel: `This circle · ${team.name}`,
    people,
    documents: documents.map((row) => ({
      title: row.name,
      meta: `Uploaded by ${row.ownerName}`,
      type: row.kind,
      date: row.updatedAt.slice(0, 10),
      icon: row.kind === 'image' ? '/image0.svg' : row.kind === 'slides' ? '/slides0.svg' : '/file2.svg',
    })),
    meetings: [
      {
        id: seed.meeting.id,
        title: seed.meeting.name,
        meta: `${seed.meeting.date} | ${seed.meeting.startTime}`,
        group: 'this',
      },
    ],
    actionItems: actions.map((action, index) => ({
      id: `${team.pageKey}-action-${index}`,
      title: action.title,
      meta: action.meta,
      group: 'this' as const,
      priority: action.priority,
    })),
    discussions: discussions.map((row) => ({
      id: row.id,
      title: row.title,
      meta: row.lastActivity,
      group: 'this',
    })),
    updates: [
      {
        id: `meeting-${seed.meeting.id}`,
        title: seed.meeting.name,
        detail: seed.meeting.description,
        kind: 'meeting',
        date: seed.meeting.date,
        to: `/meetings/${seed.meeting.id}`,
        icon: '/calendar0.svg',
      },
      ...discussions.slice(0, 2).map((row) => ({
        id: `topic-${row.id}`,
        title: row.title,
        detail: row.authorName,
        kind: 'discussion' as const,
        date: row.lastActivity,
        to: `/discussions?workspace=${encodeURIComponent(id)}`,
        icon: '/msg0.svg',
      })),
      ...documents.slice(0, 2).map((row) => ({
        id: `doc-${row.id}`,
        title: row.name,
        detail: row.ownerName,
        kind: (row.kind === 'slides' || row.kind === 'image' ? row.kind : 'doc') as 'slides' | 'image' | 'doc',
        date: row.updatedAt.slice(0, 10),
        to: `/documents?workspace=${encodeURIComponent(id)}`,
        icon: row.kind === 'image' ? '/image0.svg' : row.kind === 'slides' ? '/slides0.svg' : '/file2.svg',
      })),
    ],
    myActionItems: actions.map((action, index) => ({
      id: `${team.pageKey}-action-${index}`,
      title: action.title,
      meta: action.meta,
      to: '/action-items',
    })),
    nextMeeting: {
      title: seed.meeting.name,
      when: `${meetingDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · ${clockLabel(seed.meeting.startTime)} EST · ${seed.meeting.description}`,
      month: meetingDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
      day: String(meetingDate.getDate()).padStart(2, '0'),
      to: `/meetings/${seed.meeting.id}`,
      zoomLabel: 'zoom.us/j/meeting-id',
      zoomCopy: 'https://zoom.us/j/meeting-id',
    },
    breadcrumbs: team.parent
      ? [{ label: team.name }]
      : [
          { label: 'Fall 2026 Integrated Digital Agency', path: workspacePath(SITE, 'organization') },
          { label: team.name },
        ],
    hierarchy: hierarchy(),
    children: team.parent ? childrenOfParent() : [],
  })
}

export function seedSandboxStores() {
  setDocumentOwner(SANDBOX_USER.name, initialsFor(SANDBOX_USER.name))

  // UX first so pages without ?workspace= (discussions, documents) open the demo home circle.
  const ordered = [
    ...SEEDS.filter((seed) => seed.team.pageKey === 'ux'),
    ...SEEDS.filter((seed) => seed.team.pageKey !== 'ux'),
  ]
  const demos = ordered.map((seed) => buildDemo(seed))
  const meetings = ordered.map((seed) => asMeeting(seed, workspaceIdFor(SITE, seed.team.pageKey)))
  const documents = ordered.flatMap((seed) => asDocuments(seed, workspaceIdFor(SITE, seed.team.pageKey)))
  const discussions = ordered.flatMap((seed) => asDiscussions(seed, workspaceIdFor(SITE, seed.team.pageKey)))
  const profiles = ordered.flatMap((seed) => {
    const id = workspaceIdFor(SITE, seed.team.pageKey)
    const path = workspacePath(SITE, seed.team.pageKey)
    return asProfiles(seed.team.circle, id, seed.team.name, path)
  })

  replaceWorkspaces(demos)
  replaceMeetings(meetings)
  replaceDocuments(documents)
  replaceDiscussions(discussions)
  replaceProfiles(profiles)
}

export function openSandboxWorkspace(siteKey: string, pageKey: string, _you: SessionUser | null) {
  const seed = SEEDS.find((row) => row.team.pageKey === pageKey && siteKey === SITE)
  if (!seed) {
    return
  }
  upsertWorkspace(buildDemo(seed))
}
