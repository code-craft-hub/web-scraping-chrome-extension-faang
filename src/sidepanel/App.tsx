import { useEffect, useState } from 'react'
import './App.css'

const isChromeos = typeof chrome.audio !== 'undefined'

type AudioDevice = chrome.audio.AudioDeviceInfo & { volume?: number; isMuted?: boolean }

interface SwMessage {
  type: string
  alarmName?: string
}

export default function App() {
  const [alarms, setAlarms] = useState<chrome.alarms.Alarm[]>([])
  const [alarmName, setAlarmName] = useState('')
  const [alarmMinutes, setAlarmMinutes] = useState('1')
  const [lastFired, setLastFired] = useState('')
  const [audioDevices, setAudioDevices] = useState<AudioDevice[]>([])

  const refreshAlarms = () => chrome.alarms.getAll(setAlarms)

  const refreshAudio = () => {
    if (isChromeos) chrome.audio.getDevices({}, (devices) => setAudioDevices(devices as AudioDevice[]))
  }

  useEffect(() => {
    refreshAlarms()
    refreshAudio()

    const onMessage = (msg: SwMessage) => {
      if (msg.type === 'alarm-fired') {
        setLastFired(msg.alarmName ?? '')
        refreshAlarms()
      }
      if (msg.type === 'audio-devices-changed') refreshAudio()
    }

    chrome.runtime.onMessage.addListener(onMessage)
    return () => chrome.runtime.onMessage.removeListener(onMessage)
  }, [])

  const createAlarm = () => {
    const name = alarmName.trim()
    if (!name) return
    const period = Math.max(0.5, parseFloat(alarmMinutes) || 1)
    chrome.alarms.create(name, { delayInMinutes: period, periodInMinutes: period })
    setAlarmName('')
    setTimeout(refreshAlarms, 50)
  }

  const clearAlarm = (name: string) => chrome.alarms.clear(name, refreshAlarms)
  const clearAll = () => chrome.alarms.clearAll(refreshAlarms)

  return (
    <div className="p-4 max-w-md mx-auto">

      {/* ── chrome.alarms ── */}
      <h2 className="text-base font-bold mb-3">chrome.alarms</h2>

      {lastFired && (
        <div className="mb-3 px-3 py-2 bg-green-900/30 border border-green-700 rounded text-sm">
          Fired: <strong>{lastFired}</strong>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-3">
        <input
          value={alarmName}
          onChange={(e) => setAlarmName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && createAlarm()}
          placeholder="Alarm name"
          className="flex-1 min-w-0 px-2 py-1 text-sm bg-gray-800 border border-gray-600 rounded focus:outline-none focus:border-blue-500"
        />
        <input
          type="number"
          value={alarmMinutes}
          onChange={(e) => setAlarmMinutes(e.target.value)}
          min="0.5"
          step="0.5"
          title="Repeat every N minutes (min 0.5)"
          className="w-20 px-2 py-1 text-sm bg-gray-800 border border-gray-600 rounded"
        />
        <span className="self-center text-xs text-gray-400">min</span>
        <button
          onClick={createAlarm}
          className="px-3 py-1 text-sm bg-blue-600 rounded hover:bg-blue-500 transition-colors"
        >
          Create
        </button>
      </div>

      {alarms.length === 0 ? (
        <p className="text-sm text-gray-500 mb-5">No active alarms.</p>
      ) : (
        <>
          <div className="space-y-1.5 mb-2">
            {alarms.map((alarm) => (
              <div
                key={alarm.name}
                className="flex items-center justify-between px-3 py-2 bg-gray-800 rounded text-sm"
              >
                <div>
                  <span className="font-medium">{alarm.name}</span>
                  <span className="text-gray-400 ml-2 text-xs">
                    {new Date(alarm.scheduledTime).toLocaleTimeString()}
                  </span>
                  {alarm.periodInMinutes != null && (
                    <span className="text-blue-400 ml-2 text-xs">
                      ↺ {alarm.periodInMinutes}m
                    </span>
                  )}
                </div>
                <button
                  onClick={() => clearAlarm(alarm.name)}
                  className="text-red-400 hover:text-red-300 text-xs px-2 py-0.5 border border-red-900 rounded"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={clearAll}
            className="mb-6 text-xs text-gray-500 hover:text-red-400 transition-colors"
          >
            Clear all alarms
          </button>
        </>
      )}

      {/* ── chrome.audio ── */}
      <h2 className="text-base font-bold mb-3">chrome.audio</h2>

      {!isChromeos ? (
        <p className="text-sm text-yellow-400/80 bg-yellow-900/20 border border-yellow-800/50 rounded px-3 py-2">
          ChromeOS only — not available on this platform.
        </p>
      ) : audioDevices.length === 0 ? (
        <p className="text-sm text-gray-500">No audio devices found.</p>
      ) : (
        <div className="space-y-1.5">
          {audioDevices.map((device) => (
            <div key={device.id} className="px-3 py-2 bg-gray-800 rounded text-sm">
              <div className="font-medium">{device.displayName || device.deviceName}</div>
              <div className="flex gap-3 text-xs text-gray-400 mt-0.5">
                <span>{device.deviceType}</span>
                <span>{device.streamType}</span>
                <span>vol: {device.volume}%</span>
                {device.isMuted && <span className="text-red-400">muted</span>}
                {device.isActive && <span className="text-green-400">active</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
