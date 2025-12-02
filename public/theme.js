// theme.js - Global theme management across all pages

(function() {
    'use strict';
    
    // Apply theme immediately on page load to prevent flash
    const darkMode = localStorage.getItem('darkMode') === 'true';
    const accentColor = localStorage.getItem('accentColor') || '#667eea';
    
    // Apply dark mode
    if (darkMode) {
        document.documentElement.classList.add('dark-mode');
        document.body.classList.add('dark-mode');
    }
    
    // Apply accent color
    function setAccentColor(color) {
        document.documentElement.style.setProperty('--primary-color', color);
        document.documentElement.style.setProperty('--primary-gradient', 
            `linear-gradient(135deg, ${color} 0%, ${adjustColor(color, -20)} 100%)`);
    }
    
    function adjustColor(color, percent) {
        const num = parseInt(color.replace("#",""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R<255?R<1?0:R:255)*0x10000 + 
            (G<255?G<1?0:G:255)*0x100 + (B<255?B<1?0:B:255))
            .toString(16).slice(1);
    }
    
    setAccentColor(accentColor);
    
    // Listen for theme changes from other tabs/windows
    window.addEventListener('storage', function(e) {
        if (e.key === 'darkMode') {
            const isDark = e.newValue === 'true';
            document.documentElement.classList.toggle('dark-mode', isDark);
            document.body.classList.toggle('dark-mode', isDark);
        } else if (e.key === 'accentColor') {
            setAccentColor(e.newValue || '#667eea');
        }
    });
    
    // Export theme functions globally
    window.ThemeManager = {
        setDarkMode: function(enabled) {
            localStorage.setItem('darkMode', enabled);
            document.documentElement.classList.toggle('dark-mode', enabled);
            document.body.classList.toggle('dark-mode', enabled);
        },
        
        setAccentColor: function(color) {
            localStorage.setItem('accentColor', color);
            setAccentColor(color);
        },
        
        isDarkMode: function() {
            return localStorage.getItem('darkMode') === 'true';
        },
        
        getAccentColor: function() {
            return localStorage.getItem('accentColor') || '#667eea';
        }
    };
})();
