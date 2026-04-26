const ALARM_HEARTBEAT = 'heartbeat'

// Register the heartbeat alarm once on install/update.
// It updates the action badge with the current time every minute.
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM_HEARTBEAT, { periodInMinutes: 1 })
  chrome.action.setBadgeBackgroundColor({ color: '#4A90D9' })
})

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_HEARTBEAT) {
    const now = new Date()
    const h = String(now.getHours()).padStart(2, '0')
    const m = String(now.getMinutes()).padStart(2, '0')
    chrome.action.setBadgeText({ text: `${h}:${m}` })
  }

  // Notify any open extension pages (sidepanel, popup) that an alarm fired.
  chrome.runtime.sendMessage({ type: 'alarm-fired', alarmName: alarm.name }).catch(() => {})
})

// chrome.audio is ChromeOS-only — guard before attaching listeners.
if (typeof chrome.audio !== 'undefined') {
  chrome.audio.onMuteChanged.addListener(({ streamType, isMuted }) => {
    chrome.runtime.sendMessage({ type: 'audio-mute-changed', streamType, isMuted }).catch(() => {})
  })

  chrome.audio.onDeviceListChanged.addListener(() => {
    chrome.runtime.sendMessage({ type: 'audio-devices-changed' }).catch(() => {})
  })
}
