chrome.action.onClicked.addListener((tab) => {
  if (tab.id) chrome.sidePanel.open({ tabId: tab.id })
})

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'ELEMENT_SELECTED' || message.type === 'PAGE_SCANNED') {
    // Forward from content script → side panel
    chrome.runtime.sendMessage(message).catch(() => {})
  } else if (
    message.type === 'ACTIVATE_PICKER' ||
    message.type === 'DEACTIVATE_PICKER' ||
    message.type === 'SCAN_PAGE'
  ) {
    // Forward from side panel → active tab content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const id = tabs[0]?.id
      if (id) chrome.tabs.sendMessage(id, message).catch(() => {})
    })
  }
  sendResponse({ ok: true })
  return true
})
