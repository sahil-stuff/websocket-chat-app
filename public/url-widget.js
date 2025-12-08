// URL Widget - Shows current tunnel URL on all pages
// Add this script to any page where you want to show the current URL

(function() {
    'use strict';

    // Create and inject the widget
    function createUrlWidget() {
        const widget = document.createElement('div');
        widget.id = 'tunnel-url-widget';
        widget.style.cssText = `
            position: fixed;
            top: 10px;
            left: 10px;
            background: linear-gradient(135deg, #667eea, #764ba2);
            color: white;
            padding: 8px 12px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 11px;
            font-weight: 600;
            z-index: 9999;
            cursor: pointer;
            transition: all 0.3s;
            max-width: 200px;
            opacity: 0.7;
        `;
        
        // Make it even smaller on mobile screens
        if (window.innerWidth < 768) {
            widget.style.fontSize = '10px';
            widget.style.padding = '6px 10px';
            widget.style.maxWidth = '150px';
            widget.style.top = '8px';
            widget.style.left = '8px';
        }
        
        widget.innerHTML = `
            <div style="display: flex; align-items: center; gap: 6px; justify-content: space-between;">
                <div style="display: flex; align-items: center; gap: 6px; flex: 1;">
                    <span id="url-icon">🌐</span>
                    <span id="url-text" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Checking...</span>
                </div>
                <button id="close-widget" style="background: none; border: none; color: white; cursor: pointer; padding: 0; margin: 0; font-size: 14px; line-height: 1; opacity: 0.7;" title="Hide widget">×</button>
            </div>
        `;
        
        widget.addEventListener('mouseenter', () => {
            widget.style.opacity = '1';
        });
        
        widget.addEventListener('mouseleave', () => {
            widget.style.opacity = '0.7';
        });
        
        // Check if widget should be hidden
        if (localStorage.getItem('hideUrlWidget') === 'true') {
            return; // Don't create or add widget
        }
        
        document.body.appendChild(widget);
        
        // Add event listeners AFTER appending to DOM
        widget.addEventListener('click', (e) => {
            if (e.target.id !== 'close-widget') {
                copyUrl();
            }
        });
        
        // Close widget functionality
        const closeBtn = document.getElementById('close-widget');
        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                widget.style.display = 'none';
                localStorage.setItem('hideUrlWidget', 'true');
            });
        }
        
        // Load the current URL
        loadUrl();
    }

    let currentUrl = '';

    async function loadUrl() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/tunnel-url', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();
            
            if (data.success && data.url) {
                currentUrl = data.url;
                const icon = document.getElementById('url-icon');
                const text = document.getElementById('url-text');
                
                if (!icon || !text) {
                    console.warn('URL widget elements not found');
                    return;
                }
                
                if (data.type === 'tunnel') {
                    icon.textContent = '🌐';
                    text.textContent = 'Tunnel Active (click to copy)';
                    text.title = data.url;
                } else {
                    icon.textContent = '💻';
                    text.textContent = 'Local Mode';
                    text.title = data.url;
                }
            }
        } catch (error) {
            console.error('Failed to load tunnel URL:', error);
            document.getElementById('url-text').textContent = 'URL unavailable';
        }
    }

    async function copyUrl() {
        if (!currentUrl) return;
        
        try {
            await navigator.clipboard.writeText(currentUrl);
            const text = document.getElementById('url-text');
            const originalText = text.textContent;
            text.textContent = '✅ URL Copied!';
            
            setTimeout(() => {
                text.textContent = originalText;
            }, 2000);
        } catch (err) {
            console.error('Failed to copy URL:', err);
        }
    }

    // Initialize widget when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', createUrlWidget);
    } else {
        createUrlWidget();
    }

    // Refresh URL every 30 seconds to catch changes
    setInterval(loadUrl, 60000); // Reduced frequency from 30s to 60s for better performance
})();
