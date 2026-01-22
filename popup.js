document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const facebookToggle = document.getElementById('facebookToggle');
    const youtubeToggle = document.getElementById('youtubeToggle');
    const twitterToggle = document.getElementById('twitterToggle');
    const instagramToggle = document.getElementById('instagramToggle');
    const saveBtn = document.getElementById('saveBtn');
    const reloadBtn = document.getElementById('reloadBtn');
    const statusEl = document.getElementById('status');
    
    // Default settings
    const defaultSettings = {
        facebook: true,
        youtube: true,
        twitter: true,
        instagram: true,
        lastUpdated: new Date().toISOString()
    };
    
    // Load settings
    loadSettings();
    
    // Event Listeners
    saveBtn.addEventListener('click', saveSettings);
    reloadBtn.addEventListener('click', reloadAllTabs);
    
    // Load settings from storage
    function loadSettings() {
        chrome.storage.sync.get(defaultSettings, function(data) {
            facebookToggle.checked = data.facebook;
            youtubeToggle.checked = data.youtube;
            twitterToggle.checked = data.twitter;
            instagramToggle.checked = data.instagram;
        });
    }
    
    // Save settings to storage
    function saveSettings() {
        const settings = {
            facebook: facebookToggle.checked,
            youtube: youtubeToggle.checked,
            twitter: twitterToggle.checked,
            instagram: instagramToggle.checked,
            lastUpdated: new Date().toISOString()
        };
        
        chrome.storage.sync.set(settings, function() {
            showStatus('✅ সেটিংস সেভ করা হয়েছে!', 'success');
            
            // Update active tabs
            updateActiveTabs(settings);
            
            // Send message to content scripts
            sendUpdateMessage();
        });
    }
    
    // Update active tabs based on settings
    function updateActiveTabs(settings) {
        chrome.tabs.query({}, function(tabs) {
            if (!tabs || tabs.length === 0) return;
            
            tabs.forEach(tab => {
                if (!isValidTab(tab)) return;
                
                const url = tab.url.toLowerCase();
                const shouldReload = (
                    (settings.facebook && url.includes('facebook.com')) ||
                    (settings.youtube && url.includes('youtube.com')) ||
                    (settings.twitter && (url.includes('twitter.com') || url.includes('x.com'))) ||
                    (settings.instagram && url.includes('instagram.com'))
                );
                
                if (shouldReload) {
                    reloadTabSafely(tab.id);
                }
            });
        });
    }
    
    // Reload all tabs
    function reloadAllTabs() {
        showStatus('🔄 সব ট্যাব রিলোড করা হচ্ছে...', 'success');
        
        chrome.tabs.query({}, function(tabs) {
            if (!tabs) return;
            
            let reloaded = 0;
            tabs.forEach(tab => {
                if (isValidTab(tab)) {
                    reloadTabSafely(tab.id);
                    reloaded++;
                }
            });
            
            setTimeout(() => {
                showStatus(`✅ ${reloaded} টি ট্যাব রিলোড করা হয়েছে`, 'success');
            }, 1000);
        });
    }
    
    // Send message to content scripts
    function sendUpdateMessage() {
        chrome.tabs.query({}, function(tabs) {
            if (!tabs) return;
            
            tabs.forEach(tab => {
                if (isValidTab(tab)) {
                    try {
                        chrome.tabs.sendMessage(tab.id, { action: 'updateFeeds' }, function(response) {
                            if (chrome.runtime.lastError) {
                                // Tab might not have content script
                            }
                        });
                    } catch (error) {
                        // Ignore errors
                    }
                }
            });
        });
    }
    
    // Helper: Check if tab is valid
    function isValidTab(tab) {
        return tab && 
               tab.id && 
               tab.url && 
               typeof tab.url === 'string' &&
               tab.url.startsWith('http');
    }
    
    // Helper: Safely reload a tab
    function reloadTabSafely(tabId) {
        try {
            chrome.tabs.reload(tabId);
        } catch (error) {
            console.warn('Could not reload tab:', tabId, error);
        }
    }
    
    // Helper: Show status message
    function showStatus(message, type) {
        statusEl.textContent = message;
        statusEl.className = `status ${type}`;
        
        // Auto-hide after 3 seconds
        setTimeout(() => {
            statusEl.className = 'status';
            statusEl.style.display = 'none';
        }, 3000);
    }
    
    // Initialize
    console.log('Feed Hider Popup initialized');
});