// Feed Hider Extension - Content Script
(function() {
    'use strict';
    
    console.log('🎯 Feed Hider: Loaded');
    
    // Configuration
    const CONFIG = {
        facebook: {
            name: 'Facebook',
            selectors: [
                'div[role="feed"]',
                'div[data-pagelet="Feed"]',
                'div[aria-label="News Feed"]',
                'div[data-visualcompletion="ignore-dynamic"]'
            ],
            checkInterval: 2000,
            addMessage: true
        },
        youtube: {
            name: 'YouTube',
            selectors: [
                '#contents.ytd-rich-grid-renderer',
                '#secondary',
                'ytd-rich-section-renderer',
                'ytd-reel-shelf-renderer'
            ],
            checkInterval: 2500,
            addMessage: false
        },
        twitter: {
            name: 'Twitter/X',
            selectors: [
                'div[data-testid="primaryColumn"] div[aria-label*="Timeline"]',
                'div[aria-label="Timeline: Your Home Timeline"]',
                'section[aria-labelledby^="accessible-list-"]'
            ],
            checkInterval: 1500,
            addMessage: true
        },
        instagram: {
            name: 'Instagram',
            selectors: [
                'main article',
                'div[aria-label="Feed"]',
                'section > div > div > div > div > article'
            ],
            checkInterval: 1800,
            addMessage: true
        }
    };
    
    // Detect current platform
    function detectPlatform() {
        const hostname = window.location.hostname;
        const pathname = window.location.pathname;
        
        if (hostname.includes('facebook.com')) return 'facebook';
        if (hostname.includes('youtube.com')) return 'youtube';
        if (hostname.includes('twitter.com') || hostname.includes('x.com')) return 'twitter';
        if (hostname.includes('instagram.com')) return 'instagram';
        
        return null;
    }
    
    // Hide feeds function
    function hideFeeds() {
        const platform = detectPlatform();
        if (!platform || !CONFIG[platform]) return;
        
        console.log(`🎯 Feed Hider: Processing ${CONFIG[platform].name}`);
        
        const config = CONFIG[platform];
        let hiddenCount = 0;
        
        // Function to hide elements
        function hideElements() {
            config.selectors.forEach(selector => {
                try {
                    const elements = document.querySelectorAll(selector);
                    elements.forEach(element => {
                        if (element && element.offsetParent !== null) {
                            element.style.cssText = `
                                display: none !important;
                                visibility: hidden !important;
                                opacity: 0 !important;
                                height: 0 !important;
                                overflow: hidden !important;
                                margin: 0 !important;
                                padding: 0 !important;
                            `;
                            hiddenCount++;
                        }
                    });
                } catch (error) {
                    console.warn(`🎯 Feed Hider: Error hiding ${selector}`, error);
                }
            });
            
            // Add informational message if configured
            if (config.addMessage && hiddenCount > 0) {
                addInfoMessage(platform);
            }
        }
        
        // Initial hide
        hideElements();
        
        // Set up MutationObserver for dynamic content
        const observer = new MutationObserver((mutations) => {
            let shouldUpdate = false;
            
            mutations.forEach(mutation => {
                if (mutation.addedNodes.length > 0 || 
                    mutation.type === 'attributes' || 
                    mutation.type === 'childList') {
                    shouldUpdate = true;
                }
            });
            
            if (shouldUpdate) {
                setTimeout(hideElements, 100);
            }
        });
        
        // Start observing
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class', 'id']
        });
        
        // Periodic check for new elements
        setInterval(hideElements, config.checkInterval);
        
        // Handle URL changes (SPA navigation)
        let lastURL = window.location.href;
        const urlObserver = new MutationObserver(() => {
            if (window.location.href !== lastURL) {
                lastURL = window.location.href;
                setTimeout(() => {
                    hideElements();
                    console.log(`🎯 Feed Hider: URL changed, reapplying`);
                }, 500);
            }
        });
        
        urlObserver.observe(document, {
            subtree: true,
            childList: true
        });
        
        // Log success
        console.log(`🎯 Feed Hider: ${CONFIG[platform].name} feed hidden successfully`);
    }
    
    // Add informational message
    function addInfoMessage(platform) {
        const messageId = 'feed-hider-message';
        
        // Remove existing message if any
        const existingMessage = document.getElementById(messageId);
        if (existingMessage) existingMessage.remove();
        
        // Create new message
        const message = document.createElement('div');
        message.id = messageId;
        message.className = 'feed-hider-message';
        
        const messages = {
            facebook: '🎯 ফেসবুক ফিড লুকানো হয়েছে। মেসেজ, নোটিফিকেশন, গ্রুপস, ইভেন্টস দেখা যাবে।',
            youtube: '🎯 ইউটিউব রেকমেন্ডেশন লুকানো হয়েছে। সার্চ, সাবস্ক্রিপশন, কমেন্টস, লাইব্রেরি দেখা যাবে।',
            twitter: '🎯 টুইটার টাইমলাইন লুকানো হয়েছে। টুইট লিখা, মেসেজ, ট্রেন্ডস, প্রোফাইল দেখা যাবে।',
            instagram: '🎯 ইনস্টাগ্রাম ফিড লুকানো হয়েছে। স্টোরিজ, ডিএম, এক্সপ্লোর, প্রোফাইল দেখা যাবে।'
        };
        
        message.innerHTML = `
            <strong>${messages[platform] || 'ফিড লুকানো হয়েছে'}</strong>
            <br>
            <small style="color: #888; margin-top: 5px; display: block;">
                ফিড হাইডার এক্সটেনশন চালু আছে
            </small>
        `;
        
        // Find appropriate location to insert
        const containers = {
            facebook: 'div[data-pagelet="Feed"]',
            youtube: '#contents.ytd-rich-grid-renderer',
            twitter: 'div[data-testid="primaryColumn"]',
            instagram: 'main'
        };
        
        const container = document.querySelector(containers[platform]);
        if (container && container.parentNode) {
            container.parentNode.insertBefore(message, container.nextSibling);
        } else {
            // Fallback to body
            document.body.insertBefore(message, document.body.firstChild);
        }
        
        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (message.parentNode) {
                message.style.opacity = '0';
                message.style.transition = 'opacity 0.5s ease';
                setTimeout(() => message.remove(), 500);
            }
        }, 10000);
    }
    
    // Initialize
    function initialize() {
        // Wait for page to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', hideFeeds);
        } else {
            hideFeeds();
        }
        
        // Listen for messages from popup
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            if (request.action === 'updateFeeds') {
                hideFeeds();
                sendResponse({ success: true });
            }
        });
    }
    
    // Start the extension
    initialize();
})();