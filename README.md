# Smart Auto Refresh Chrome Extension

A lightweight, secure Chrome extension that automatically refreshes web pages at random intervals with precise tab control.

## Features

- ✅ Random interval refresh (user-defined min/max range)
- ✅ Tab-specific refresh (only refreshes the active tab)
- ✅ Clean, modern UI with status indicators
- ✅ Countdown timer showing next refresh
- ✅ Automatic cleanup on tab close/navigation
- ✅ Manifest V3 compliant
- ✅ Minimal permissions required
- ✅ Low memory and CPU usage

## Installation

### Method 1: Load Unpacked Extension
1. Download and extract the extension files to a folder
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top-right corner)
4. Click "Load unpacked"
5. Select the folder containing the extension files
6. The extension icon will appear in your Chrome toolbar

### Method 2: Install from ZIP
1. Download the ZIP file
2. Extract to a permanent location on your computer
3. Follow steps 2-5 from Method 1

## Usage

1. Click the extension icon in your Chrome toolbar
2. Set your desired minimum and maximum refresh intervals (in seconds)
3. Click "Start" to begin auto-refreshing
4. The extension will only refresh the current active tab
5. Click "Stop" or close the tab to end auto-refreshing
6. Monitor the countdown timer to see when the next refresh will occur

## Security & Privacy

- **No data collection**: The extension does not collect, store, or transmit any personal data
- **Minimal permissions**: Only requests essential permissions (storage, tabs, alarms)
- **No external communications**: All operations are performed locally
- **Automatic cleanup**: Timers are automatically cleared when tabs are closed

## Requirements

- Google Chrome 88 or later
- Developer mode enabled (for unpacked installation)

## Troubleshooting

**Extension not refreshing?**
- Ensure the extension has permission to run on the current page
- Check that the tab is active (not minimized or in background)
- Verify that your interval settings are valid (1-3600 seconds)

**Timer issues?**
- Stop and restart the extension
- Check Chrome's extension management page for any errors
- Clear extension storage if experiencing persistent issues

## Technical Details

- Built with Manifest V3 standards
- Uses Service Worker for background processing
- Implements proper error handling and input validation
- Prevents duplicate timers and memory leaks
- Follows Chrome extension security best practices

## License

This project is open-source and free to use.