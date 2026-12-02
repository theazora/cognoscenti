// LOCAL TESTING ONLY. Do not commit this file or the demo page.
// Sample meetings so the restyled meeting page can be tried without a Weaver server.
// The ids start with "m", which the repo's save code treats as local-only, so nothing
// here is ever sent to the real server.
import { replaceMeetings, type AgendaItem, type Meeting, type Participant } from '../data/meetings'
import { DEFAULT_ZONE_NAME } from '../data/timezones'

const WORKSPACE = 'demo-site/demo-workspace'

export const DEMO_IDS = ['m-demo-19', 'm-demo-20']

function item(id: string, title: string, presenter: string, minutes: number, notes = ''): AgendaItem {
  return { id, title, minutes, actualMinutes: null, timerRunning: false, timerStartedAt: null, presenter, notes }
}

function person(id: string, name: string, attended: Participant['attended'] = 'none'): Participant {
  return { id, name, role: '', attended, expected: 'none', note: '', timeProposal: '' }
}

function baseMeeting(): Omit<Meeting, 'id' | 'name' | 'date' | 'status' | 'agenda' | 'participants' | 'minutes'> {
  return {
    startTime: '19:00',
    timezone: DEFAULT_ZONE_NAME,
    description: '',
    zoomLink: '',
    reminderDate: '',
    reminderTime: '',
    reminderTimezone: DEFAULT_ZONE_NAME,
    exportMode: 'Standard',
    facilitator: '',
    notetaker: '',
    timekeeper: '',
    files: [],
    agendaDocument: '',
    workspaceId: WORKSPACE,
  }
}

export function demoMeetings(): Meeting[] {
  const people = [
    person('u1', 'Cynthia Storm', 'yes'),
    person('u2', 'Sara Diaz', 'yes'),
    person('u3', 'Isabella Grant', 'yes'),
    person('u4', 'Devon Harper'),
    person('u5', 'Jamie Doe'),
    person('u6', 'Liam Montgomery'),
    person('u7', 'Jane Doe', 'yes'),
    person('u8', 'Alex Rivera'),
  ]

  const previous: Meeting = {
    ...baseMeeting(),
    id: 'm-demo-19',
    name: 'Weekly meeting #19',
    date: '2026-11-10',
    status: 'completed',
    participants: people.map((p) => ({ ...p })),
    agenda: [
      item('p1', 'Check In', 'Sara Diaz', 10),
      item('p2', 'Report', 'Devon Harper', 20),
      item('p3', 'Closing', 'Jane Doe', 10),
    ],
    minutes:
      'Decisions from last week:\n• Logo direction approved\n• Storyboard draft due Friday\n• Next meeting: same time next week',
  }

  const current: Meeting = {
    ...baseMeeting(),
    id: 'm-demo-20',
    name: 'Weekly meeting #20',
    date: '2026-11-17',
    status: 'planning',
    participants: people.map((p) => ({ ...p, attended: 'none' })),
    agenda: [
      item('a1', 'Check In', 'Sara Diaz', 10),
      item(
        'a2',
        'Admin',
        'Isabella Grant',
        10,
        'Accept agenda/group attendance\nRecap of last meeting decisions\nNext meeting time',
      ),
      item('a3', 'Report', 'Devon Harper', 20),
      item('a4', 'Discussion', 'Jamie Doe', 20),
      item('a5', 'Decision', 'Liam Montgomery', 10),
      item('a6', 'Closing', 'Jane Doe', 10),
    ],
    minutes: '',
  }

  return [previous, current]
}

export function seedDemoMeetings() {
  replaceMeetings(demoMeetings())
}
