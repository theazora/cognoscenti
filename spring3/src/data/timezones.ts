// Time zone choices for meetings, and the math that turns "7:00 PM on this date in this zone"
// into a real moment in time.
//
// The four common US zones use real zone names (America/New_York and so on), so daylight
// saving time is handled automatically. The other zones are fixed UTC offsets.

type Zone = {
  name: string
  iana?: string // set for zones that follow daylight saving time
  offsetMinutes?: number // set for fixed offsets
}

function fixed(hours: number, text: string): Zone {
  const sign = hours < 0 ? '−' : hours > 0 ? '+' : '±'
  const name = `UTC${sign}${String(Math.abs(hours)).padStart(2, '0')}:00: ${text}`
  return { name, offsetMinutes: hours * 60 }
}

const ZONES: Zone[] = [
  { name: 'Eastern, EST (America/New_York)', iana: 'America/New_York' },
  { name: 'Central, CST (America/Chicago)', iana: 'America/Chicago' },
  { name: 'Mountain, MST (America/Denver)', iana: 'America/Denver' },
  { name: 'Pacific, PST (America/Los_Angeles)', iana: 'America/Los_Angeles' },
  fixed(-12, 'Baker Island, Howland Island'),
  fixed(-11, 'American Samoa, Niue'),
  fixed(-10, 'Hawaii-Aleutian Standard Time (HAST)'),
  fixed(-9, 'Alaska Standard Time (AKST)'),
  fixed(-4, 'Atlantic Standard Time (AST)'),
  fixed(-3, 'Argentina, Brazil (some regions)'),
  fixed(-2, 'South Georgia and the South Sandwich Islands'),
  fixed(-1, 'Azores, Cape Verde'),
  fixed(0, 'Greenwich Mean Time (GMT), Coordinated Universal Time (UTC)'),
  fixed(1, 'Central European Time (CET)'),
  fixed(2, 'Eastern European Time (EET)'),
  fixed(3, 'Moscow Standard Time (MSK)'),
  fixed(4, 'Gulf Standard Time (GST)'),
  fixed(5, 'Pakistan Standard Time (PKT)'),
  fixed(6, 'Bangladesh Standard Time (BST)'),
  fixed(7, 'Indochina Time (ICT)'),
  fixed(8, 'China Standard Time (CST), Singapore Time (SGT)'),
  fixed(9, 'Japan Standard Time (JST), Korea Standard Time (KST)'),
  fixed(10, 'Australian Eastern Standard Time (AEST)'),
  fixed(11, 'Solomon Islands, Magadan'),
  fixed(12, 'Fiji, New Zealand Standard Time (NZST)'),
  fixed(13, 'Tonga, Phoenix Islands'),
  fixed(14, 'Line Islands'),
]

export const ZONE_NAMES: string[] = ZONES.map((zone) => zone.name)
export const DEFAULT_ZONE_NAME = ZONES[0].name

// Older meetings and sample data used these names.
const LEGACY_ZONES: Record<string, string> = {
  'EST (US & Canada)': ZONES[0].name,
  'EDT (US & Canada)': ZONES[0].name,
  'CST (US & Canada)': ZONES[1].name,
  'PST (US & Canada)': ZONES[3].name,
}

// Turns a stored value (blank, old, or current) into a name that is in the list.
export function normalizeZone(value: string | undefined | null): string {
  if (value && ZONE_NAMES.includes(value)) {
    return value
  }
  if (value && LEGACY_ZONES[value]) {
    return LEGACY_ZONES[value]
  }
  return DEFAULT_ZONE_NAME
}

// How far ahead of UTC a named zone is at a given moment, in milliseconds.
function ianaOffsetMillis(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(instant))
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  const asIfUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return asIfUtc - instant
}

// "2026-12-01", "19:00", zone name -> milliseconds since 1970 (NaN if the date or time is invalid).
export function zonedTimeToMillis(date: string, time: string, zoneName: string): number {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  const timeMatch = /^(\d{2}):(\d{2})/.exec(time)
  if (!dateMatch || !timeMatch) {
    return Number.NaN
  }
  const wallClock = Date.UTC(
    Number(dateMatch[1]),
    Number(dateMatch[2]) - 1,
    Number(dateMatch[3]),
    Number(timeMatch[1]),
    Number(timeMatch[2]),
  )
  const zone = ZONES.find((item) => item.name === normalizeZone(zoneName)) ?? ZONES[0]
  if (zone.iana) {
    // Guess using the offset at the wall-clock moment, then correct if daylight saving changed in between.
    const first = ianaOffsetMillis(wallClock, zone.iana)
    let moment = wallClock - first
    const second = ianaOffsetMillis(moment, zone.iana)
    if (second !== first) {
      moment = wallClock - second
    }
    return moment
  }
  return wallClock - (zone.offsetMinutes ?? 0) * 60_000
}
