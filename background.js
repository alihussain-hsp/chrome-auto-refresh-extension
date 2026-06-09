// Service Worker for Smart Auto Refresh Extension
// Handles alarm management and tab-specific refresh logic

// Store active refresh timers: Map<tabId, { alarmName, minInterval, maxInterval, nextRefresh }>
const activeRefreshes = new Map();

// Listen for alarm events
chrome.alarms.onAlarm.addListener((alarm) => {
  // Extract tab ID from alarm name (format: "refresh-tab-{tabId}")
  const tabId = parseInt(alarm.name.replace('refresh-tab-', ''));
  
  if (!isNaN(tabId) && activeRefreshes.has(tabId)) {
    refreshTab(tabId);
  }
});

// Refresh a specific tab and schedule next refresh
async function refreshTab(tabId) {
  try {
    // Verify tab still exists and is active
    const tab = await chrome.tabs.get(tabId).catch(() => null);
    
    if (!tab || !tab.active) {
      // Tab no longer exists or is not active, clean up
      stopRefresh(tabId);
      return;
    }

    // Reload the tab
    await chrome.tabs.reload(tabId);
    
    // Schedule next refresh if still active
    if (activeRefreshes.has(tabId)) {
      scheduleNextRefresh(tabId);
    }
  } catch (error) {
    console.error(`Error refreshing tab ${tabId}:`, error);
    // Clean up on error
    stopRefresh(tabId);
  }
}

// Schedule the next refresh with random interval
function scheduleNextRefresh(tabId) {
  const refreshData = activeRefreshes.get(tabId);
  if (!refreshData) return;

  const { minInterval, maxInterval, alarmName } = refreshData;
  
  // Generate random interval within user-specified range
  const randomInterval = Math.floor(
    Math.random() * (maxInterval - minInterval + 1) + minInterval
  );
  
  // Update next refresh time
  const nextRefresh = Date.now() + randomInterval * 1000;
  refreshData.nextRefresh = nextRefresh;
  
  // Create alarm for next refresh
  chrome.alarms.create(alarmName, {
    delayInMinutes: randomInterval / 60, // Convert seconds to minutes
  });
  
  // Store updated data
  chrome.storage.session.set({ 
    [`tab_${tabId}_nextRefresh`]: nextRefresh 
  });
}

// Start auto-refresh for a specific tab
async function startRefresh(tabId, minInterval, maxInterval) {
  // Validate inputs
  if (!Number.isInteger(minInterval) || !Number.isInteger(maxInterval) || 
      minInterval < 1 || maxInterval < minInterval || maxInterval > 3600) {
    throw new Error('Invalid interval values');
  }

  // Stop existing refresh if any
  if (activeRefreshes.has(tabId)) {
    stopRefresh(tabId);
  }

  const alarmName = `refresh-tab-${tabId}`;
  
  // Store refresh configuration
  activeRefreshes.set(tabId, {
    alarmName,
    minInterval,
    maxInterval,
    nextRefresh: null
  });

  // Store persistent data
  await chrome.storage.session.set({
    [`tab_${tabId}_active`]: true,
    [`tab_${tabId}_minInterval`]: minInterval,
    [`tab_${tabId}_maxInterval`]: maxInterval
  });

  // Start first refresh immediately
  scheduleNextRefresh(tabId);

  // Update badge to show active state
  chrome.action.setBadgeText({ text: 'ON', tabId });
  chrome.action.setBadgeBackgroundColor({ color: '#4CAF50', tabId });
}

// Stop auto-refresh for a specific tab
async function stopRefresh(tabId) {
  const refreshData = activeRefreshes.get(tabId);
  
  if (refreshData) {
    // Clear the alarm
    await chrome.alarms.clear(refreshData.alarmName).catch(() => {});
    
    // Remove from active refreshes
    activeRefreshes.delete(tabId);
  }

  // Clean up storage
  await chrome.storage.session.remove([
    `tab_${tabId}_active`,
    `tab_${tabId}_minInterval`,
    `tab_${tabId}_maxInterval`,
    `tab_${tabId}_nextRefresh`
  ]);

  // Update badge
  chrome.action.setBadgeText({ text: '', tabId });
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  (async () => {
    try {
      switch (request.action) {
        case 'startRefresh':
          const tab = await getCurrentTab();
          await startRefresh(tab.id, request.minInterval, request.maxInterval);
          sendResponse({ success: true });
          break;

        case 'stopRefresh':
          const currentTab = await getCurrentTab();
          await stopRefresh(currentTab.id);
          sendResponse({ success: true });
          break;

        case 'getStatus':
          const statusTab = await getCurrentTab();
          const isActive = activeRefreshes.has(statusTab.id);
          const refreshData = activeRefreshes.get(statusTab.id);
          sendResponse({
            isActive,
            nextRefresh: refreshData?.nextRefresh || null,
            minInterval: refreshData?.minInterval || null,
            maxInterval: refreshData?.maxInterval || null
          });
          break;

        default:
          sendResponse({ success: false, error: 'Unknown action' });
      }
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  })();
  
  return true; // Keep message channel open for async response
});

// Get the current active tab
async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) {
    throw new Error('No active tab found');
  }
  return tab;
}

// Clean up when tabs are closed or navigated
chrome.tabs.onRemoved.addListener((tabId) => {
  stopRefresh(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Stop refresh if tab navigates to a new URL
  if (changeInfo.url && activeRefreshes.has(tabId)) {
    stopRefresh(tabId);
  }
});

// Initialize when service worker starts
chrome.runtime.onInstalled.addListener(() => {
  console.log('Smart Auto Refresh extension installed');
  // Clean up any stale data
  chrome.storage.session.clear();
});