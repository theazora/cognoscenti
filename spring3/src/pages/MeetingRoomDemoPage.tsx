// LOCAL TESTING ONLY. Do not commit this file.
// Loads sample meetings, then shows the restyled meeting page.
// Open: http://localhost:5173/demo-meeting/m-demo-20
import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useMeetings } from '../data/meetings'
import { DEMO_IDS, seedDemoMeetings } from '../demo/demoMeetings'
import MeetingRoomRestylePage from './MeetingRoomRestylePage'

export default function MeetingRoomDemoPage() {
  const { id } = useParams()
  const known = DEMO_IDS.includes(id ?? '')
  const ready = useMeetings().some((row) => row.id === id)

  // The site clears its meeting list when it cannot reach Weaver, so load the
  // sample data again whenever it is missing.
  useEffect(() => {
    if (known && !ready) {
      seedDemoMeetings()
    }
  }, [known, ready])

  if (!known) {
    return <p>Demo mode only has these meetings: {DEMO_IDS.join(', ')}.</p>
  }
  if (!ready) {
    return <p>Loading demo meeting…</p>
  }
  return <MeetingRoomRestylePage />
}
