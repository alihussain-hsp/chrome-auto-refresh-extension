// Popup UI Logic for Smart Auto Refresh Extension
// Handles user interactions and display updates

// DOM Elements
const startButton = document.getElementById('startButton');
const stopButton = document.getElementById('stopButton');
const minIntervalInput = document.getElementById('minInterval');
const maxIntervalInput = document.getElementById('maxInterval');
const statusText = document.getElementById('statusText');
const statusDot = document.querySelector('.status-dot');
const nextRefreshContainer = document.getElementById('nextRefreshContainer');
const nextRefreshTime = document.getElementById('nextRefreshTime');
const minIntervalError = document.getElementById('minIntervalError');
const maxIntervalError = document.getElementById('maxIntervalError');

// Timer for updating the countdown display
let countdownTimer = null;

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
  await loadSavedSettings();
  await updateStatus();
  
  // Set up event listeners
  startButton.addEventListener('click', handleStart);
  stopButton.addEventListener('click', handleStop);
  minIntervalInput.addEventListener('input', validateInputs);
  maxIntervalInput.addEventListener('input', validateInputs);
});

// Load saved settings from storage
async function loadSavedSettings() {
  try {
    const result = await chrome.storage.local.get(['minInterval', 'maxInterval']);
    if (result.minInterval) minIntervalInput.value = result.minInterval;
    if (result.maxInterval) maxIntervalInput.value = result.maxInterval;
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

// Save settings to storage
async function saveSettings() {
  try {
    await chrome.storage.local.set({
      minInterval: parseInt(minIntervalInput.value),
      maxInterval: parseInt(maxIntervalInput.value)
    });
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

// Validate user inputs
function validateInputs() {
  let isValid = true;
  
  const minValue = parseInt(minIntervalInput.value);
  const maxValue = parseInt(maxIntervalInput.value);
  
  // Clear previous errors
  minIntervalError.textContent = '';
  maxIntervalError.textContent = '';
  minIntervalInput.classList.remove('error');
  maxIntervalInput.classList.remove('error');
  
  // Validate minimum interval
  if (!minIntervalInput.value || isNaN(minValue) || minValue < 1) {
    minIntervalError.textContent = 'Minimum value is 1 second';
    minIntervalInput.classList.add('error');
    isValid = false;
  } else if (minValue > 3600) {
    minIntervalError.textContent = 'Maximum value is 3600 seconds';
    minIntervalInput.classList.add('error');
    isValid = false;
  }
  
  // Validate maximum interval
  if (!maxIntervalInput.value || isNaN(maxValue) || maxValue < 1) {
    maxIntervalError.textContent = 'Minimum value is 1 second';
    maxIntervalInput.classList.add('error');
    isValid = false;
  } else if (maxValue > 3600) {
    maxIntervalError.textContent = 'Maximum value is 3600 seconds';
    maxIntervalInput.classList.add('error');
    isValid = false;
  }
  
  // Validate min <= max
  if (isValid && minValue > maxValue) {
    maxIntervalError.textContent = 'Max must be greater than or equal to min';
    maxIntervalInput.classList.add('error');
    isValid = false;
  }
  
  return isValid;
}

// Handle start button click
async function handleStart() {
  if (!validateInputs()) return;
  
  const minInterval = parseInt(minIntervalInput.value);
  const maxInterval = parseInt(maxIntervalInput.value);
  
  try {
    // Send message to background script to start refresh
    const response = await chrome.runtime.sendMessage({
      action: 'startRefresh',
      minInterval,
      maxInterval
    });
    
    if (response.success) {
      await saveSettings();
      updateUIForActiveState();
      startCountdownUpdate();
    } else {
      alert(`Failed to start: ${response.error}`);
    }
  } catch (error) {
    console.error('Error starting refresh:', error);
    alert('Failed to start auto-refresh. Please try again.');
  }
}

// Handle stop button click
async function handleStop() {
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'stopRefresh'
    });
    
    if (response.success) {
      updateUIForInactiveState();
      stopCountdownUpdate();
    }
  } catch (error) {
    console.error('Error stopping refresh:', error);
  }
}

// Update UI for active state
function updateUIForActiveState() {
  startButton.disabled = true;
  stopButton.disabled = false;
  minIntervalInput.disabled = true;
  maxIntervalInput.disabled = true;
  
  statusText.textContent = 'Active';
  statusDot.classList.add('active');
  
  nextRefreshContainer.style.display = 'flex';
}

// Update UI for inactive state
function updateUIForInactiveState() {
  startButton.disabled = false;
  stopButton.disabled = true;
  minIntervalInput.disabled = false;
  maxIntervalInput.disabled = false;
  
  statusText.textContent = 'Inactive';
  statusDot.classList.remove('active');
  
  nextRefreshContainer.style.display = 'none';
  nextRefreshTime.textContent = '--:--';
}

// Get current status from background script
async function updateStatus() {
  try {
    const status = await chrome.runtime.sendMessage({
      action: 'getStatus'
    });
    
    if (status.isActive) {
      updateUIForActiveState();
      startCountdownUpdate();
      
      // Update interval inputs with current values
      if (status.minInterval) minIntervalInput.value = status.minInterval;
      if (status.maxInterval) maxIntervalInput.value = status.maxInterval;
    } else {
      updateUIForInactiveState();
    }
  } catch (error) {
    console.error('Error getting status:', error);
    updateUIForInactiveState();
  }
}

// Start countdown timer update
function startCountdownUpdate() {
  stopCountdownUpdate(); // Clear any existing timer
  
  countdownTimer = setInterval(async () => {
    try {
      const status = await chrome.runtime.sendMessage({
        action: 'getStatus'
      });
      
      if (!status.isActive) {
        updateUIForInactiveState();
        stopCountdownUpdate();
        return;
      }
      
      if (status.nextRefresh) {
        const now = Date.now();
        const timeUntilRefresh = Math.max(0, status.nextRefresh - now);
        const seconds = Math.floor(timeUntilRefresh / 1000);
        
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        nextRefreshTime.textContent = 
          `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
      }
    } catch (error) {
      console.error('Error updating countdown:', error);
    }
  }, 1000);
}

// Stop countdown timer
function stopCountdownUpdate() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

// Clean up when popup closes
window.addEventListener('unload', () => {
  stopCountdownUpdate();
});