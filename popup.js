// Default settings
const DEFAULT_SETTINGS = {
    fontSize: 85, // percentage
    popupWidth: 275 // pixels
};

// Load current settings
async function loadSettings() {
    try {
        const result = await chrome.storage.local.get(['hskSettings']);
        const settings = result.hskSettings || DEFAULT_SETTINGS;
        
        // Update UI
        document.getElementById('fontSizeSlider').value = settings.fontSize || DEFAULT_SETTINGS.fontSize;
        document.getElementById('widthSlider').value = settings.popupWidth || DEFAULT_SETTINGS.popupWidth;
        
        updateDisplayValues();
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Update display values
function updateDisplayValues() {
    const fontSize = document.getElementById('fontSizeSlider').value;
    const width = document.getElementById('widthSlider').value;
    
    document.getElementById('fontSizeValue').textContent = fontSize + '%';
    document.getElementById('widthValue').textContent = width + 'px';
}

// Save settings
async function saveSettings() {
    const settings = {
        fontSize: parseInt(document.getElementById('fontSizeSlider').value),
        popupWidth: parseInt(document.getElementById('widthSlider').value)
    };
    
    try {
        await chrome.storage.local.set({ hskSettings: settings });
        
        // Show success feedback
        const saveBtn = document.getElementById('saveBtn');
        const originalText = saveBtn.textContent;
        saveBtn.textContent = 'Saved!';
        saveBtn.style.background = '#4CAF50';
        
        setTimeout(() => {
            saveBtn.textContent = originalText;
        }, 1000);
        
        // Notify content scripts to reload settings
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0] && tabs[0].url && !tabs[0].url.startsWith('chrome://') && !tabs[0].url.startsWith('chrome-extension://')) {
                chrome.tabs.sendMessage(tabs[0].id, { type: 'settingsUpdated' }).catch(() => {
                    // Ignore errors if content script is not available
                });
            }
        });
    } catch (error) {
        console.error('Error saving settings:', error);
        alert('Failed to save settings. Please try again.');
    }
}

// Reset to defaults
function resetSettings() {
    document.getElementById('fontSizeSlider').value = DEFAULT_SETTINGS.fontSize;
    document.getElementById('widthSlider').value = DEFAULT_SETTINGS.popupWidth;
    updateDisplayValues();
    saveSettings();
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    
    document.getElementById('fontSizeSlider').addEventListener('input', updateDisplayValues);
    document.getElementById('widthSlider').addEventListener('input', updateDisplayValues);
    document.getElementById('saveBtn').addEventListener('click', saveSettings);
    document.getElementById('resetBtn').addEventListener('click', resetSettings);
});

