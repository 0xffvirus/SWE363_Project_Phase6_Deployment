import { useAiStatus } from '../../hooks/useAiStatus'
import Toggle from '../ui/Toggle'
import Logo from './Logo'

export default function Footer() {
  const { aiAvailable, setAiDown } = useAiStatus()

  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="container-page flex flex-col gap-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="text-xs">Team 14 · SWE 363-01</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <span>© {new Date().getFullYear()} InternConnect</span>
          <label className="flex cursor-pointer items-center gap-2" title="Demo: show what happens when the AI service is down">
            <Toggle checked={!aiAvailable} onChange={(down) => setAiDown(down)} label="Simulate AI outage" className="scale-75" />
            Simulate AI outage
          </label>
        </div>
      </div>
    </footer>
  )
}
