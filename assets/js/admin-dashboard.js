/**
 * Advanced Admin Dashboard Script for AURISTRA'26
 * Clean Professional Design - Handles comprehensive data fetching, display, filtering, and PDF export
 * Enhanced with caching, retry logic, and offline support
 */

let db;
let hackathonData = [];
let symposiumData = [];
let esportsData = [];
let submissionsData = [];
let filteredHackathonData = [];
let filteredSymposiumData = [];
let filteredEsportsData = [];
let filteredSubmissionsData = [];

// Cache configuration
const CACHE_KEY = 'auristra_admin_cache';
const CACHE_EXPIRY = 5 * 60 * 1000; // 5 minutes
const MAX_RETRIES = 3;
const RETRY_DELAY = 2000; // 2 seconds

// Safari detection and configuration
const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

// Safari-specific: Use sessionStorage as fallback for critical data
// Safari's ITP can limit localStorage in some scenarios
function safariSafeGet(key) {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        console.warn('localStorage get error:', e);
        return null;
    }
}

function safariSafeSet(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        console.warn('localStorage set error:', e);
    }
}

function safariSafeRemove(key) {
    try {
        localStorage.removeItem(key);
    } catch (e) {
        console.warn('localStorage remove error:', e);
    }
}

// Auto-backup interval (every 2 minutes)
const AUTO_BACKUP_INTERVAL = 2 * 60 * 1000;

// Chart instances
let registrationChart = null;
let eventChart = null;
let paymentChart = null;

// PPTX library status
let pptxLibLoaded = false;
let pptxLib = null;

// Unsubscribe functions for real-time listeners
let unsubscribeHackathon = null;
let unsubscribeSymposium = null;
let unsubscribeEsports = null;
let unsubscribeSubmissions = null;

// Unsubscribe functions object (for compatibility)
const unsubscribeFunctions = {
    hackathon: null,
    symposium: null,
    esports: null,
    submissions: null
};

// Data cache object
const dataCache = {
    hackathon: [],
    symposium: [],
    esports: [],
    submissions: []
};

// Retry configuration
const RETRY_CONFIG = {
    maxRetries: 3,
    retryDelay: 2000,
    backoffMultiplier: 2
};

// Online/offline status
let isOnline = navigator.onLine;

// Flag to track if dashboard is initialized
let dashboardInitialized = false;

// Initialize dashboard manually (called by authentication system)
// Note: The enhanced version with auto-backup is at the end of the file

// Load pending registrations from localStorage fallback
function loadPendingRegistrations() {
    try {
        const fallbackKey = 'auristra_registration_fallback';
        const existing = localStorage.getItem(fallbackKey);
        if (existing) {
            const pendingRegistrations = JSON.parse(existing);
            if (pendingRegistrations && pendingRegistrations.length > 0) {
                console.log('Found pending registrations:', pendingRegistrations.length);
                displayPendingRegistrations(pendingRegistrations);
                showNotification(`⚠️ ${pendingRegistrations.length} pending registration(s) from offline mode!`, 'warning');
            }
        }
    } catch (e) {
        console.error('Error loading pending registrations:', e);
    }
}

// Display pending registrations in admin dashboard
function displayPendingRegistrations(pendingData) {
    let pendingContainer = document.getElementById('pendingRegistrationsContainer');
    if (!pendingContainer) {
        const statsOverview = document.querySelector('.stats-grid');
        if (statsOverview) {
            pendingContainer = document.createElement('div');
            pendingContainer.id = 'pendingRegistrationsContainer';
            pendingContainer.className = 'pending-registrations-section';
            pendingContainer.style.cssText = 'background: rgba(255, 152, 0, 0.1); border: 1px solid rgba(255, 152, 0, 0.3); border-radius: 10px; padding: 15px; margin: 15px 0;';
            statsOverview.parentNode.insertBefore(pendingContainer, statsOverview.nextSibling);
        }
    }
    
    if (!pendingContainer) return;
    
    // Separate pending data by event type
    const hackathonPending = pendingData.filter(reg => reg.data.eventType === 'hackathon');
    const symposiumPending = pendingData.filter(reg => reg.data.eventType === 'symposium');
    const esportsPending = pendingData.filter(reg => reg.data.eventType === 'esports');
    
    let html = `<div style="margin-bottom: 15px;"><h3 style="color: #ff9800; margin: 0 0 10px 0;">⚠️ Pending Registrations (${pendingData.length}) - Saved Offline</h3></div>`;
    
    // Hackathon pending section
    if (hackathonPending.length > 0) {
        html += `<div style="margin-bottom: 20px;">
            <h4 style="color: #00d4ff; margin: 0 0 10px 0; padding-bottom: 5px; border-bottom: 1px solid rgba(0, 212, 255, 0.3);">Hackathon (${hackathonPending.length})</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 15px;">`;
        hackathonPending.forEach((reg) => {
            const data = reg.data;
            html += `<div style="background: rgba(0, 0, 0, 0.2); border-radius: 8px; padding: 15px; border-left: 3px solid #00d4ff;">
                <div style="margin-bottom: 5px;"><strong>Team:</strong> ${data.teamName || 'N/A'}</div>
                <div style="margin-bottom: 5px;"><strong>Leader:</strong> ${data.leaderName || 'N/A'}</div>
                <div style="margin-bottom: 5px;"><strong>Email:</strong> ${data.leaderEmail || 'N/A'}</div>
                <div style="margin-bottom: 5px;"><strong>College:</strong> ${data.college || 'N/A'}</div>
                <div style="color: #8a9aaa; font-size: 0.8rem;">ID: ${reg.id}</div>
            </div>`;
        });
        html += '</div></div>';
    }
    
    // Symposium pending section
    if (symposiumPending.length > 0) {
        html += `<div style="margin-bottom: 20px;">
            <h4 style="color: #00b4a0; margin: 0 0 10px 0; padding-bottom: 5px; border-bottom: 1px solid rgba(0, 180, 160, 0.3);">Symposium (${symposiumPending.length})</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 15px;">`;
        symposiumPending.forEach((reg) => {
            const data = reg.data;
            html += `<div style="background: rgba(0, 0, 0, 0.2); border-radius: 8px; padding: 15px; border-left: 3px solid #00b4a0;">
                <div style="margin-bottom: 5px;"><strong>Team:</strong> ${data.teamName || 'N/A'}</div>
                <div style="margin-bottom: 5px;"><strong>Leader:</strong> ${data.leaderName || 'N/A'}</div>
                <div style="margin-bottom: 5px;"><strong>Email:</strong> ${data.leaderEmail || 'N/A'}</div>
                <div style="margin-bottom: 5px;"><strong>College:</strong> ${data.college || 'N/A'}</div>
                <div style="color: #8a9aaa; font-size: 0.8rem;">ID: ${reg.id}</div>
            </div>`;
        });
        html += '</div></div>';
    }
    
    // Esports pending section
    if (esportsPending.length > 0) {
        html += `<div style="margin-bottom: 20px;">
            <h4 style="color: #9c27b0; margin: 0 0 10px 0; padding-bottom: 5px; border-bottom: 1px solid rgba(156, 39, 176, 0.3);">Esports (${esportsPending.length})</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 15px;">`;
        esportsPending.forEach((reg) => {
            const data = reg.data;
            html += `<div style="background: rgba(0, 0, 0, 0.2); border-radius: 8px; padding: 15px; border-left: 3px solid #9c27b0;">
                <div style="margin-bottom: 5px;"><strong>Team:</strong> ${data.teamName || 'N/A'}</div>
                <div style="margin-bottom: 5px;"><strong>Leader:</strong> ${data.leaderName || 'N/A'}</div>
                <div style="margin-bottom: 5px;"><strong>FreeFire ID:</strong> ${data.leaderFreeId || 'N/A'}</div>
                <div style="margin-bottom: 5px;"><strong>Members:</strong> ${[data.member2Name, data.member3Name, data.member4Name].filter(Boolean).join(', ') || 'N/A'}</div>
                <div style="margin-bottom: 5px;"><strong>College:</strong> ${data.college || 'N/A'}</div>
                <div style="color: #8a9aaa; font-size: 0.8rem;">ID: ${reg.id}</div>
            </div>`;
        });
        html += '</div></div>';
    }
    
    if (pendingData.length === 0) {
        html += '<p style="color: #8a9aaa;">No pending registrations.</p>';
    }
    pendingContainer.innerHTML = html;
    window.pendingRegistrationsData = pendingData;
}

// Listen for new registrations from other tabs/pages
function setupRegistrationListener() {
    // Listen for custom event dispatched after registration
    window.addEventListener('registrationSubmitted', (event) => {
        console.log('New registration detected:', event.detail);
        showNotification(`New ${event.detail.eventType} registration received!`, 'success');
        // Refresh all data
        loadAllData();
    });
    
    // Also listen for storage events (for cross-tab sync)
    window.addEventListener('storage', (event) => {
        if (event.key === 'auristra_registration_update') {
            console.log('Cross-tab registration update detected');
            loadAllData();
        }
    });
}

// Function to notify other tabs about new registration
window.notifyRegistration = function(data) {
    try {
        localStorage.setItem('auristra_registration_update', Date.now().toString());
    } catch (e) {
        console.log('Could not notify other tabs');
    }
};

// Initialize dashboard based on Firebase Auth state
document.addEventListener('DOMContentLoaded', async function() {
    // Ensure Firebase is initialized and auth is available
    if (typeof firebase === 'undefined' || typeof firebase.auth === 'undefined') {
        console.error('Firebase or Firebase Auth not loaded.');
        showNotification('Firebase authentication not available. Please refresh.', 'error');
        return;
    }

    firebase.auth().onAuthStateChanged(async (user) => {
        if (user) {
            // User is signed in.
            console.log('Firebase user authenticated:', user.email);
            // Set sessionStorage for compatibility with existing logic that might still rely on it
            sessionStorage.setItem('auristra_admin_auth', 'true');
            await window.initDashboard();
        } else {
            // User is signed out.
            console.log('Firebase user not authenticated.');
            sessionStorage.removeItem('auristra_admin_auth');
            // The admin.html login overlay should handle showing the login screen
            // but we can add a fallback here if needed.
            // For now, assume admin.html handles the UI.
        }
    });
});

// Cache management functions
function getCache() {
    try {
        const cached = safariSafeGet(CACHE_KEY);
        if (!cached) return null;
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp > CACHE_EXPIRY) {
            safariSafeRemove(CACHE_KEY);
            return null;
        }
        return data;
    } catch (e) {
        console.warn('Cache read error:', e);
        return null;
    }
}

function setCache(data) {
    try {
        safariSafeSet(CACHE_KEY, JSON.stringify({
            data: data,
            timestamp: Date.now()
        }));
    } catch (e) {
        console.warn('Cache write error:', e);
    }
}

function clearCache() {
    try {
        safariSafeRemove(CACHE_KEY);
    } catch (e) {
        console.warn('Cache clear error:', e);
    }
}

// Retry logic wrapper
async function withRetry(operation, retries = MAX_RETRIES) {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            return await operation();
        } catch (error) {
            console.warn(`Attempt ${attempt} failed:`, error);
            if (attempt === retries) throw error;
            await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * attempt));
        }
    }
}

async function waitForFirebase() {
    return new Promise((resolve) => {
        if (window.firebaseReady) {
            resolve();
        } else {
            const checkFirebase = () => {
                if (window.firebaseReady) {
                    resolve();
                } else {
                    setTimeout(checkFirebase, 100);
                }
            };
            checkFirebase();
        }
    });
}

async function initializeFirebase() {
    try {
        // Wait for Firebase to be ready from firebase-registration.js
        await waitForFirebase();
        
        // Check if Firebase is available
        if (typeof window.db === 'undefined') {
            console.log('Firebase not available. Waiting for initialization...');
            
            // Wait a bit more and check again
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            if (typeof window.db === 'undefined') {
                console.log('Firebase still not available. Dashboard may not function properly.');
                showNotification('Firebase not connected. Some features may not work.', 'warning');
                return false;
            }
        }
        
        // Ensure Firestore functions are available
        if (!window.collection || !window.query || !window.orderBy || !window.onSnapshot) {
            console.log('Waiting for Firestore functions to be available...');
            
            // Wait for firebase-registration.js to load
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        
        db = window.db;
        console.log('Firebase initialized for admin dashboard');
        console.log('DB available:', !!db);
        console.log('Collection function:', !!window.collection);
        console.log('Query function:', !!window.query);
        return true;
    } catch (error) {
        console.error('Firebase initialization error:', error);
        showNotification('Failed to connect to database. Please refresh.', 'error');
        return false;
    }
}

// Offline detection
function setupOfflineDetection() {
    window.addEventListener('online', () => {
        isOnline = true;
        showNotification('Back online. Syncing data...', 'success');
        loadAllData();
    });
    
    window.addEventListener('offline', () => {
        isOnline = false;
        showNotification('You are offline. Showing cached data.', 'warning');
    });
}

// Notification system
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.admin-notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `admin-notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        animation: slideIn 0.3s ease;
        max-width: 300px;
        word-wrap: break-word;
    `;
    
    const colors = {
        success: '#00b4a0',
        error: '#ff5252',
        warning: '#ff9800',
        info: '#00d4ff'
    };
    
    notification.style.background = colors[type] || colors.info;
    notification.style.boxShadow = `0 4px 12px ${colors[type]}40`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

// Add notification animations to CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);


// =====================
// FORCE FETCH FUNCTIONS - Immediate data refresh
// Uses getDocs for instant data retrieval
// ==========================================

// Wait for Firebase to be fully ready with timeout
async function waitForFirebaseReady() {
    let attempts = 0;
    const maxAttempts = 50; // 5 seconds max wait
    
    // Check if Firebase is ready
    while (!window.firebaseReady && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 100));
        attempts++;
    }
    
    // Wait for db to be available
    attempts = 0;
    while (!window.db && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 100));
        attempts++;
    }
    
    // Check if Firestore functions are available
    attempts = 0;
    while ((!window.collection || !window.getDocs) && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 100));
        attempts++;
    }
    
    return true;
}

// Add cache-busting timestamp to prevent Safari caching
function getCacheBuster() {
    return '_cb=' + Date.now() + Math.random().toString(36).substring(2, 15);
}

// Force refresh all data immediately (bypassing cache and using getDocs)
async function forceRefreshAll() {
    showNotification('🔄 Force refreshing all data...', 'info');
    
    try {
// Safari-specific: Clear cache items
        if (isSafari) {
            console.log('Safari detected - clearing cache');
            // Clear localStorage cache items only (NOT sessionStorage to preserve auth)
            try {
                localStorage.removeItem(CACHE_KEY);
                localStorage.removeItem(PERSISTENT_BACKUP_KEY);
            } catch (e) {
                console.warn('LocalStorage clear error:', e);
            }
        } else {
            // Normal cache clear for other browsers
            clearCache();
        }
        
        // Wait for Firebase to be ready
        await waitForFirebaseReady();
        
        if (!window.db) {
            showNotification('❌ Firebase not connected. Please refresh the page.', 'error');
            return;
        }
        
        await Promise.all([
            forceRefreshHackathon(),
            forceRefreshSymposium(),
            forceRefreshEsports(),
            forceRefreshSubmissions()
        ]);
        
        // Save to persistent backup after force refresh
        saveToPersistentBackup();
        
        const total = hackathonData.length + symposiumData.length + esportsData.length + submissionsData.length;
        showNotification(`✅ Data refreshed! Total: ${total} records`, 'success');
    } catch (error) {
        console.error('Force refresh error:', error);
        showNotification('Error refreshing data. Please try again.', 'error');
    }
}

// Force refresh hackathon data
async function forceRefreshHackathon() {
    console.group('🔄 HACKATHON DATA REFRESH');
    
    const container = document.getElementById('hackathonTableContainer');
    if (container) {
        container.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading hackathon registrations...</p></div>';
    }
    
    try {
        await waitForFirebaseReady();
        
        if (!window.db) {
            console.error('❌ Firebase DB not available');
            if (container) container.innerHTML = '<div class="empty-state"><h3>Firebase Not Connected</h3><p>Please refresh the page and try again.</p></div>';
            console.groupEnd();
            return false;
        }
        
        // Unsubscribe from existing listener
        if (unsubscribeHackathon) {
            unsubscribeHackathon();
            unsubscribeHackathon = null;
        }
        
        // Use getDocs for immediate fetch
        const q = window.query(window.collection(window.db, 'hackathon_registrations'), window.orderBy('timestamp', 'desc'));
        const querySnapshot = await window.getDocs(q);
        
        hackathonData = [];
        querySnapshot.forEach((doc) => {
            hackathonData.push({ id: doc.id, ...doc.data() });
        });
        
        // Update filtered data
        filteredHackathonData = [...hackathonData];
        
        // Update badge
        const badge = document.getElementById('hackathonBadge');
        if (badge) badge.textContent = hackathonData.length;
        
        // Update stats and table
        updateHackathonStats();
        filterHackathonData();
        loadAnalyticsData();
        
        // Update cache
        dataCache.hackathon = hackathonData;
        setCache(dataCache);
        
        console.log('✅ Force refreshed hackathon:', hackathonData.length, 'records');
        console.groupEnd();
        return true;
    } catch (error) {
        console.error('Force refresh hackathon error:', error);
        console.groupEnd();
        if (container) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>Error Loading Data</h3>
                    <p>Please check your connection and try again.</p>
                    <button onclick="forceRefreshHackathon()" class="action-btn" style="margin-top: 15px;">Retry</button>
                </div>`;
        }
        console.groupEnd();
        return false;
    }
}

// Force refresh symposium data
async function forceRefreshSymposium() {
    const container = document.getElementById('symposiumTableContainer');
    if (container) {
        container.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading symposium registrations...</p></div>';
    }
    
    try {
        await waitForFirebaseReady();
        
        if (!window.db) {
            if (container) container.innerHTML = '<div class="empty-state"><h3>Firebase Not Connected</h3><p>Please refresh the page and try again.</p></div>';
            return false;
        }
        
        // Unsubscribe from existing listener
        if (unsubscribeSymposium) {
            unsubscribeSymposium();
            unsubscribeSymposium = null;
        }
        
        // Use getDocs for immediate fetch
        const q = window.query(window.collection(window.db, 'symposium_registrations'), window.orderBy('timestamp', 'desc'));
        const querySnapshot = await window.getDocs(q);
        
        symposiumData = [];
        querySnapshot.forEach((doc) => {
            symposiumData.push({ id: doc.id, ...doc.data() });
        });
        
        // Update filtered data
        filteredSymposiumData = [...symposiumData];
        
        // Update badge
        const badge = document.getElementById('symposiumBadge');
        if (badge) badge.textContent = symposiumData.length;
        
        // Update stats and table
        updateSymposiumStats();
        filterSymposiumData();
        loadAnalyticsData();
        
        // Update cache
        dataCache.symposium = symposiumData;
        setCache(dataCache);
        
        console.log('✅ Force refreshed symposium:', symposiumData.length, 'records');
        return true;
    } catch (error) {
        console.error('Force refresh symposium error:', error);
        if (container) {
            container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p></div>';
        }
        return false;
    }
}

// Force refresh esports data
async function forceRefreshEsports() {
    console.group('🎮 ESPORTS: Force Refresh Started');
    
    const container = document.getElementById('esportsTableContainer');
    if (container) {
        container.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading esports registrations...</p></div>';
    }

    try {
        await waitForFirebaseReady();
        
        if (!window.db) {
            if (container) container.innerHTML = '<div class="empty-state"><h3>Firebase Not Connected</h3><p>Please refresh the page and try again.</p></div>';
            return false;
        }

        // Unsubscribe from existing listener
        if (unsubscribeEsports) {
            unsubscribeEsports();
            unsubscribeEsports = null;
        }

        // Use getDocs for immediate fetch
        const q = window.query(window.collection(window.db, 'esports_registrations'), window.orderBy('timestamp', 'desc'));
        const querySnapshot = await window.getDocs(q);
        
        esportsData = [];
        querySnapshot.forEach((doc) => {
            esportsData.push({ id: doc.id, ...doc.data() });
        });
        
        // Update filtered data
        filteredEsportsData = [...esportsData];
        
        // Update badge
        const badge = document.getElementById('esportsBadge');
        if (badge) badge.textContent = esportsData.length;
        
        // Update stats and table
        updateEsportsStats();
        filterEsportsData();
        loadAnalyticsData();
        
        // Update cache
        dataCache.esports = esportsData;
        setCache(dataCache);
        
        console.log('✅ Force refreshed esports:', esportsData.length, 'records');
        console.groupEnd();
        return true;
    } catch (error) {
        console.error('Force refresh esports error:', error);
        console.groupEnd();
        if (container) {
            container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p></div>';
        }
        return false;
    }
}

// Force refresh submissions data
async function forceRefreshSubmissions() {
    const container = document.getElementById('submissionsTableContainer');
    if (container) {
        container.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading hackathon submissions...</p></div>';
    }
    
    try {
        await waitForFirebaseReady();
        
        if (!window.db) {
            if (container) container.innerHTML = '<div class="empty-state"><h3>Firebase Not Connected</h3><p>Please refresh the page and try again.</p></div>';
            return false;
        }
        
        // Unsubscribe from existing listener
        if (unsubscribeSubmissions) {
            unsubscribeSubmissions();
            unsubscribeSubmissions = null;
        }
        
        // Use getDocs for immediate fetch
        const q = window.query(window.collection(window.db, 'hackathon_submissions'), window.orderBy('timestamp', 'desc'));
        const querySnapshot = await window.getDocs(q);
        
        submissionsData = [];
        querySnapshot.forEach((doc) => {
            submissionsData.push({ id: doc.id, ...doc.data() });
        });
        
        // Update filtered data
        filteredSubmissionsData = [...submissionsData];
        
        // Update badge
        const badge = document.getElementById('submissionsBadge');
        if (badge) badge.textContent = submissionsData.length;
        
        // Update stats and table
        updateSubmissionsStats();
        populatePSFilter();
        filterSubmissionsData();
        loadAnalyticsData();
        
        // Update cache
        dataCache.submissions = submissionsData;
        setCache(dataCache);
        
        console.log('✅ Force refreshed submissions:', submissionsData.length, 'records');
        return true;
    } catch (error) {
        console.error('Force refresh submissions error:', error);
        if (container) {
            container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p></div>';
        }
        return false;
    }
}

// Load jsPDF library dynamically
async function loadJSPDF() {
    if (window.jspdf && window.jspdf.jsPDF) {
        console.log('✅ jsPDF already loaded');
        return window.jspdf;
    }

    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        script.onload = () => {
            console.log('✅ jsPDF loaded successfully');
            resolve(window.jspdf);
        };
        script.onerror = () => {
            console.error('❌ Failed to load jsPDF');
            reject(new Error('jsPDF load failed'));
        };
        document.head.appendChild(script);
    });
}

// Load PptxGenJS library dynamically
async function loadPptxGenJS() {
    if (pptxLibLoaded) return pptxLib;

    return new Promise((resolve, reject) => {
        // Check if already loaded
        if (window.PptxGenJS) {
            pptxLib = window.PptxGenJS;
            pptxLibLoaded = true;
            resolve(pptxLib);
            return;
        }

        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';
        script.onload = () => {
            pptxLib = window.PptxGenJS;
            pptxLibLoaded = true;
            console.log('✅ PptxGenJS loaded');
            resolve(pptxLib);
        };
        script.onerror = () => {
            console.error('❌ Failed to load PptxGenJS');
            reject(new Error('PptxGenJS load failed'));
        };
        document.head.appendChild(script);
    });
}

// Generate sample esports data for testing
async function generateSampleEsportsData() {
    console.group('🎮 Generating Sample Esports Data');
    
    const sampleTeams = [
        {
            teamName: 'CyberStrikers',
            leaderName: 'Arjun Reddy',
            leaderEmail: 'arjun@example.com',
            leaderPhone: '9876543210',
            leaderFreeId: '123456789',
            member2Name: 'Priya Sharma',
            member3Name: 'Vikram Singh',
            member4Name: 'Sneha Rao',
            college: 'TU Chennai',
            transactionId: 'ESPORT001',
            paymentApp: 'GPay',
            paymentStatus: 'paid',
            timestamp: { seconds: Math.floor(Date.now() / 1000) }
        },
        {
            teamName: 'PixelPredators',
            leaderName: 'Rahul Kumar',
            leaderEmail: 'rahul@example.com',
            leaderPhone: '9876543211',
            leaderFreeId: '987654321',
            member2Name: 'Anita Menon',
            member3Name: 'Karthik Babu',
            member4Name: 'Divya Patel',
            college: 'MIT Chennai',
            transactionId: 'ESPORT002',
            paymentApp: 'PhonePe',
            paymentStatus: 'pending',
            timestamp: { seconds: Math.floor(Date.now() / 1000) - 3600 }
        },
        {
            teamName: 'NeonNinjas',
            leaderName: 'Sai Teja',
            leaderEmail: 'saiteja@example.com',
            leaderPhone: '9876543212',
            leaderFreeId: '456789123',
            member2Name: 'Meera Nair',
            member3Name: 'Rohan Gupta',
            college: 'VIT Vellore',
            transactionId: 'ESPORT003',
            paymentApp: 'Paytm',
            paymentStatus: 'paid',
            timestamp: { seconds: Math.floor(Date.now() / 1000) - 7200 }
        }
    ];
    
    try {
        if (!window.db || !window.collection || !window.addDoc) {
            throw new Error('Firebase not available');
        }
        
        showNotification('Generating 3 sample esports teams...', 'info');
        
        for (const team of sampleTeams) {
            await window.addDoc(window.collection(window.db, 'esports_registrations'), team);
        }
        
        console.log('✅ Added 3 sample esports teams');
        console.groupEnd();
        showNotification('✅ Sample esports data generated! Refresh to see teams.', 'success');
        forceRefreshEsports();
    } catch (error) {
        console.error('Sample data generation failed:', error);
        console.groupEnd();
        showNotification('❌ Failed to generate sample data: ' + error.message, 'error');
    }
}

// Make force refresh functions available globally
window.forceRefreshAll = forceRefreshAll;
window.forceRefreshHackathon = forceRefreshHackathon;
window.forceRefreshSymposium = forceRefreshSymposium;
window.forceRefreshEsports = forceRefreshEsports;
window.forceRefreshSubmissions = forceRefreshSubmissions;
window.generateSampleEsportsData = generateSampleEsportsData;

// Auto-backup interval timer
let autoBackupTimer = null;

// Start auto-backup timer
function startAutoBackup() {
    if (autoBackupTimer) {
        clearInterval(autoBackupTimer);
    }
    
    // Auto-backup every 2 minutes
    autoBackupTimer = setInterval(() => {
        const total = hackathonData.length + symposiumData.length + esportsData.length + submissionsData.length;
        if (total > 0) {
            saveToPersistentBackup();
            console.log('✅ Auto-backup completed');
        }
    }, AUTO_BACKUP_INTERVAL);
    
    console.log('✅ Auto-backup timer started (every 2 minutes)');
}

// Stop auto-backup timer
function stopAutoBackup() {
    if (autoBackupTimer) {
        clearInterval(autoBackupTimer);
        autoBackupTimer = null;
    }
}

// Show backup status in UI
function showBackupStatus() {
    const backupInfo = getPersistentBackupInfo();
    if (backupInfo.exists) {
        const lastBackup = new Date(backupInfo.savedAt).toLocaleString();
        console.log(`📦 Backup Status: ${backupInfo.totalRegistrations} records (Last: ${lastBackup})`);
    } else {
        console.log('📦 No backup found');
    }
}

function setupEventListeners() {
    // Refresh buttons with FORCE FETCH (immediate data retrieval)
    document.getElementById('refreshAllBtn')?.addEventListener('click', () => {
        clearCache();
        showNotification('🔄 Force refreshing all data...', 'info');
        forceRefreshAll();
    });
    document.getElementById('refreshHackathonBtn')?.addEventListener('click', () => {
        clearCache();
        showNotification('🔄 Refreshing hackathon data...', 'info');
        forceRefreshHackathon();
    });
    document.getElementById('refreshSymposiumBtn')?.addEventListener('click', () => {
        clearCache();
        showNotification('🔄 Refreshing symposium data...', 'info');
        forceRefreshSymposium();
    });
    document.getElementById('refreshEsportsBtn')?.addEventListener('click', () => {
        clearCache();
        showNotification('🔄 Refreshing esports data...', 'info');
        forceRefreshEsports();
    });
    document.getElementById('refreshSubmissionsBtn')?.addEventListener('click', () => {
        clearCache();
        showNotification('🔄 Refreshing submissions data...', 'info');
        forceRefreshSubmissions();
    });

    // Export buttons
document.getElementById('exportAllBtn')?.addEventListener('click', exportAllToPDF);
    document.getElementById('exportHackathonBtn')?.addEventListener('click', () => exportToPDF('hackathon'));
    document.getElementById('exportSymposiumBtn')?.addEventListener('click', () => exportToPDF('symposium'));
    document.getElementById('exportEsportsBtn')?.addEventListener('click', () => exportToPDF('esports'));
document.getElementById('exportSubmissionsBtn')?.addEventListener('click', () => exportToPDF('submissions'));

    // Backup buttons - NEW FUNCTIONALITY
document.getElementById('backupAllBtn')?.addEventListener('click', () => oneClickCompleteBackup());
    document.getElementById('restoreBackupBtn')?.addEventListener('click', () => restoreFromPersistentBackup());
    document.getElementById('viewCloudBackupsBtn')?.addEventListener('click', () => viewCloudBackups());
    document.getElementById('triggerCloudBackupBtn')?.addEventListener('click', () => triggerCloudBackup());
    document.getElementById('backupHackathonBtn')?.addEventListener('click', () => backupCollectionToJSON('hackathon'));
    document.getElementById('backupSymposiumBtn')?.addEventListener('click', () => backupCollectionToJSON('symposium'));
    document.getElementById('backupEsportsBtn')?.addEventListener('click', () => backupCollectionToJSON('esports'));
    document.getElementById('backupSubmissionsBtn')?.addEventListener('click', () => backupCollectionToJSON('submissions'));

    // CSV Export buttons
    document.getElementById('exportHackathonCSVBtn')?.addEventListener('click', () => exportToCSV('hackathon'));
    document.getElementById('exportSymposiumCSVBtn')?.addEventListener('click', () => exportToCSV('symposium'));
    document.getElementById('exportEsportsCSVBtn')?.addEventListener('click', () => exportToCSV('esports'));

    // PPT Export buttons
    document.getElementById('exportHackathonPPTBtn')?.addEventListener('click', () => exportToPPT('hackathon'));
    document.getElementById('exportEsportsPPTBtn')?.addEventListener('click', () => exportToPPT('esports'));

    // Search and filter inputs with debouncing
    const debounce = (fn, delay) => {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => fn(...args), delay);
        };
    };
    
    document.getElementById('hackathonSearch')?.addEventListener('input', debounce(filterHackathonData, 300));
    document.getElementById('hackathonPPTFilter')?.addEventListener('change', filterHackathonData);
    document.getElementById('symposiumSearch')?.addEventListener('input', debounce(filterSymposiumData, 300));
    document.getElementById('symposiumStatusFilter')?.addEventListener('change', filterSymposiumData);
document.getElementById('submissionsSearch')?.addEventListener('input', debounce(filterSubmissionsData, 300));
    document.getElementById('submissionsPSFilter')?.addEventListener('change', filterSubmissionsData);
    document.getElementById('esportsSearch')?.addEventListener('input', debounce(filterEsportsData, 300));
    document.getElementById('esportsStatusFilter')?.addEventListener('change', filterEsportsData);

}

async function loadAllData() {
    await Promise.all([
        loadHackathonData(),
        loadSymposiumData(),
        loadEsportsData(),
        loadSubmissionsData()
    ]);
}

async function loadHackathonData(retryCount = 0) {
    const container = document.getElementById('hackathonTableContainer');
    if (!container) return;
    
    // Don't show loading if we have cached data
    if (hackathonData.length === 0) {
        container.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading hackathon registrations...</p></div>';
    }

    try {
        await waitForFirebase();
        
        // Ensure db is available
        if (!window.db) {
            console.log('Waiting for Firebase...');
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
        if (!window.db) {
            throw new Error('Firebase not initialized');
        }
        
        // Clean up previous listener
        if (unsubscribeHackathon) {
            unsubscribeHackathon();
        }
        
        const q = window.query(window.collection(window.db, 'hackathon_registrations'), window.orderBy('timestamp', 'desc'));
        
        unsubscribeHackathon = window.onSnapshot(q, (querySnapshot) => {
            hackathonData = [];
            querySnapshot.forEach((doc) => {
                hackathonData.push({ id: doc.id, ...doc.data() });
            });
            
            // Update badge
            const badge = document.getElementById('hackathonBadge');
            if (badge) badge.textContent = hackathonData.length;

            updateHackathonStats();
            filterHackathonData();
            loadAnalyticsData();
            
            // Save to cache
            dataCache.hackathon = hackathonData;
            setCache(dataCache);
        }, (error) => {
            console.error('Error loading hackathon data:', error);
            
            // Retry logic
            if (retryCount < RETRY_CONFIG.maxRetries) {
                const delay = RETRY_CONFIG.retryDelay * Math.pow(RETRY_CONFIG.backoffMultiplier, retryCount);
                console.log(`Retrying hackathon load in ${delay}ms... (attempt ${retryCount + 1}/${RETRY_CONFIG.maxRetries})`);
                setTimeout(() => loadHackathonData(retryCount + 1), delay);
            } else {
                // Use cached data if available
                const cached = getCache();
                if (cached && cached.hackathon && cached.hackathon.length > 0) {
                    hackathonData = cached.hackathon;
                    updateHackathonStats();
                    filterHackathonData();
                    showNotification('Using cached data. Check your connection.', 'warning');
                } else {
                    container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p><button onclick="loadHackathonData()" class="action-btn" style="margin-top: 15px;">Retry</button></div>';
                }
            }
        });
    } catch (error) {
        console.error('Error setting up hackathon listener:', error);
        
        // Use cached data if available
        const cached = getCache();
        if (cached && cached.hackathon && cached.hackathon.length > 0) {
            hackathonData = cached.hackathon;
            updateHackathonStats();
            filterHackathonData();
            showNotification('Using cached data. Check your connection.', 'warning');
        } else {
            container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p><button onclick="loadHackathonData()" class="action-btn" style="margin-top: 15px;">Retry</button></div>';
        }
    }
}

async function loadSymposiumData(retryCount = 0) {
    const container = document.getElementById('symposiumTableContainer');
    if (!container) return;
    
    // Don't show loading if we have cached data
    if (symposiumData.length === 0) {
        container.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading symposium registrations...</p></div>';
    }

    try {
        await waitForFirebase();
        
        // Clean up previous listener
        if (unsubscribeSymposium) {
            unsubscribeSymposium();
        }
        
const q = window.query(window.collection(window.db, 'symposium_registrations'), window.orderBy('timestamp', 'desc'));
        
        unsubscribeSymposium = window.onSnapshot(q, (querySnapshot) => {
            symposiumData = [];
            querySnapshot.forEach((doc) => {
                symposiumData.push({ id: doc.id, ...doc.data() });
            });
            
            // Update badge
            const badge = document.getElementById('symposiumBadge');
            if (badge) badge.textContent = symposiumData.length;

            updateSymposiumStats();
            filterSymposiumData();
            loadAnalyticsData();
            
            // Save to cache
            dataCache.symposium = symposiumData;
            setCache(dataCache);
        }, (error) => {
            console.error('Error loading symposium data:', error);
            
            // Retry logic
            if (retryCount < RETRY_CONFIG.maxRetries) {
                const delay = RETRY_CONFIG.retryDelay * Math.pow(RETRY_CONFIG.backoffMultiplier, retryCount);
                console.log(`Retrying symposium load in ${delay}ms... (attempt ${retryCount + 1}/${RETRY_CONFIG.maxRetries})`);
                setTimeout(() => loadSymposiumData(retryCount + 1), delay);
            } else {
                // Use cached data if available
                const cached = getCache();
                if (cached && cached.symposium && cached.symposium.length > 0) {
                    symposiumData = cached.symposium;
                    updateSymposiumStats();
                    filterSymposiumData();
                    showNotification('Using cached data. Check your connection.', 'warning');
                } else {
                    container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p><button onclick="loadSymposiumData()" class="action-btn" style="margin-top: 15px;">Retry</button></div>';
                }
            }
        });
    } catch (error) {
        console.error('Error setting up symposium listener:', error);
        
        // Use cached data if available
        const cached = getCache();
        if (cached && cached.symposium && cached.symposium.length > 0) {
            symposiumData = cached.symposium;
            updateSymposiumStats();
            filterSymposiumData();
            showNotification('Using cached data. Check your connection.', 'warning');
        } else {
            container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p><button onclick="loadSymposiumData()" class="action-btn" style="margin-top: 15px;">Retry</button></div>';
        }
    }
}

async function loadEsportsData(retryCount = 0) {
    const container = document.getElementById('esportsTableContainer');
    if (!container) return;
    
    // Don't show loading if we have cached data
    if (esportsData.length === 0) {
        container.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading esports registrations...</p></div>';
    }

    try {
        await waitForFirebase();
        
        // Clean up previous listener
        if (unsubscribeEsports) {
            unsubscribeEsports();
        }
        
const q = window.query(window.collection(window.db, 'esports_registrations'), window.orderBy('timestamp', 'desc'));
        
        unsubscribeEsports = window.onSnapshot(q, (querySnapshot) => {
            esportsData = [];
            querySnapshot.forEach((doc) => {
                esportsData.push({ id: doc.id, ...doc.data() });
            });
            
            // Update badge
            const badge = document.getElementById('esportsBadge');
            if (badge) badge.textContent = esportsData.length;

            updateEsportsStats();
            filterEsportsData();
            loadAnalyticsData();
            
            // Save to cache
            dataCache.esports = esportsData;
            setCache(dataCache);
        }, (error) => {
            console.error('Error loading esports data:', error);
            
            // Retry logic
            if (retryCount < RETRY_CONFIG.maxRetries) {
                const delay = RETRY_CONFIG.retryDelay * Math.pow(RETRY_CONFIG.backoffMultiplier, retryCount);
                console.log(`Retrying esports load in ${delay}ms... (attempt ${retryCount + 1}/${RETRY_CONFIG.maxRetries})`);
                setTimeout(() => loadEsportsData(retryCount + 1), delay);
            } else {
                // Use cached data if available
                const cached = getCache();
                if (cached && cached.esports && cached.esports.length > 0) {
                    esportsData = cached.esports;
                    updateEsportsStats();
                    filterEsportsData();
                    showNotification('Using cached data. Check your connection.', 'warning');
                } else {
                    container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p><button onclick="loadEsportsData()" class="action-btn" style="margin-top: 15px;">Retry</button></div>';
                }
            }
        });
    } catch (error) {
        console.error('Error setting up esports listener:', error);
        
        // Use cached data if available
        const cached = getCache();
        if (cached && cached.esports && cached.esports.length > 0) {
            esportsData = cached.esports;
            updateEsportsStats();
            filterEsportsData();
            showNotification('Using cached data. Check your connection.', 'warning');
        } else {
            container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p><button onclick="loadEsportsData()" class="action-btn" style="margin-top: 15px;">Retry</button></div>';
        }
    }
}

async function loadSubmissionsData(retryCount = 0) {
    const container = document.getElementById('submissionsTableContainer');
    if (!container) return;
    
    // Don't show loading if we have cached data
    if (submissionsData.length === 0) {
        container.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading hackathon submissions...</p></div>';
    }

    try {
        await waitForFirebase();
        
        // Clean up previous listener
        if (unsubscribeSubmissions) {
            unsubscribeSubmissions();
        }
        
const q = window.query(window.collection(window.db, 'hackathon_submissions'), window.orderBy('timestamp', 'desc'));
        
        unsubscribeSubmissions = window.onSnapshot(q, (querySnapshot) => {
            submissionsData = [];
            querySnapshot.forEach((doc) => {
                submissionsData.push({ id: doc.id, ...doc.data() });
            });
            
            // Update badge
            const badge = document.getElementById('submissionsBadge');
            if (badge) badge.textContent = submissionsData.length;

            updateSubmissionsStats();
            populatePSFilter();
            filterSubmissionsData();
            loadAnalyticsData();
            
            // Save to cache
            dataCache.submissions = submissionsData;
            setCache(dataCache);
        }, (error) => {
            console.error('Error loading submissions data:', error);
            
            // Retry logic
            if (retryCount < RETRY_CONFIG.maxRetries) {
                const delay = RETRY_CONFIG.retryDelay * Math.pow(RETRY_CONFIG.backoffMultiplier, retryCount);
                console.log(`Retrying submissions load in ${delay}ms... (attempt ${retryCount + 1}/${RETRY_CONFIG.maxRetries})`);
                setTimeout(() => loadSubmissionsData(retryCount + 1), delay);
            } else {
                // Use cached data if available
                const cached = getCache();
                if (cached && cached.submissions && cached.submissions.length > 0) {
                    submissionsData = cached.submissions;
                    updateSubmissionsStats();
                    populatePSFilter();
                    filterSubmissionsData();
                    showNotification('Using cached data. Check your connection.', 'warning');
                } else {
                    container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p><button onclick="loadSubmissionsData()" class="action-btn" style="margin-top: 15px;">Retry</button></div>';
                }
            }
        });
    } catch (error) {
        console.error('Error setting up submissions listener:', error);
        
        // Use cached data if available
        const cached = getCache();
        if (cached && cached.submissions && cached.submissions.length > 0) {
            submissionsData = cached.submissions;
            updateSubmissionsStats();
            populatePSFilter();
            filterSubmissionsData();
            showNotification('Using cached data. Check your connection.', 'warning');
        } else {
            container.innerHTML = '<div class="empty-state"><h3>Error Loading Data</h3><p>Please check your connection and try again.</p><button onclick="loadSubmissionsData()" class="action-btn" style="margin-top: 15px;">Retry</button></div>';
        }
    }
}

function updateHackathonStats() {
    const total = hackathonData.length || 0;
    const withPPT = hackathonData.filter(reg => reg.pptFileName || reg.pptUploaded || reg.pptSubmitted === true).length || 0;

    const totalEl = document.getElementById('hackathonCount');
    const withPPTEl = document.getElementById('hackathonWithPPT');
    
    if (totalEl) totalEl.textContent = total;
    if (withPPTEl) withPPTEl.textContent = withPPT;
    
    console.log(`📊 Hackathon Stats: ${total} total, ${withPPT} with PPT`);
}

function filterHackathonData() {
    const searchTerm = (document.getElementById('hackathonSearch')?.value || '').toLowerCase();
    const pptFilter = document.getElementById('hackathonPPTFilter')?.value || '';

    filteredHackathonData = (hackathonData || []).filter(reg => {
        const searchMatches = !searchTerm || 
            (reg.teamName && reg.teamName.toLowerCase().includes(searchTerm)) ||
            (reg.leaderName && reg.leaderName.toLowerCase().includes(searchTerm)) ||
            (reg.leaderEmail && reg.leaderEmail.toLowerCase().includes(searchTerm)) ||
            (reg.college && reg.college.toLowerCase().includes(searchTerm));

        let pptMatches = true;
        if (pptFilter === 'withPPT') {
            pptMatches = !!(reg.pptFileName || reg.pptUploaded || reg.pptSubmitted === true);
        } else if (pptFilter === 'withoutPPT') {
            pptMatches = !(reg.pptFileName || reg.pptUploaded || reg.pptSubmitted === true);
        }

        return searchMatches && pptMatches;
    });

    displayHackathonTable();
}

function displayHackathonTable() {
    const container = document.getElementById('hackathonTableContainer');
    if (!container) return;

    if (!filteredHackathonData || filteredHackathonData.length === 0) {
        container.innerHTML = hackathonData.length === 0 ?
            '<div class="empty-state" style="text-align:center;padding:40px;"><div style="font-size:48px;margin-bottom:16px;">📋</div><h3>No Registrations</h3><p>No hackathon registrations yet. Check back later!</p></div>' :
            '<div class="empty-state" style="text-align:center;padding:40px;"><div style="font-size:48px;margin-bottom:16px;">🔍</div><h3>No Results</h3><p>No registrations match your filters. Try adjusting search terms.</p></div>';
        return;
    }

    let html = `
        <div class="table-responsive" style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;">
                <thead>
                    <tr style="background:linear-gradient(90deg,#00d4ff44,#00b4a044);">
                        <th style="padding:12px 8px;font-weight:600;color:#00d4ff;border-bottom:2px solid #00d4ff33;">Team</th>
                        <th style="padding:12px 8px;font-weight:600;color:#fff;border-bottom:2px solid #00d4ff33;">Leader</th>
                        <th style="padding:12px 8px;font-weight:600;color:#fff;border-bottom:2px solid #00d4ff33;">Email</th>
                        <th style="padding:12px 8px;font-weight:600;color:#fff;border-bottom:2px solid #00d4ff33;">College</th>
                        <th style="padding:12px 8px;font-weight:600;color:#fff;border-bottom:2px solid #00d4ff33;">PPT</th>
                        <th style="padding:12px 8px;font-weight:600;color:#fff;border-bottom:2px solid #00d4ff33;">Date</th>
                    </tr>
                </thead>
                <tbody>
    `;

    filteredHackathonData.slice(0, 50).forEach(reg => { // Limit to 50 for performance
        const date = reg.timestamp ? new Date(reg.timestamp.seconds * 1000).toLocaleString() : 'N/A';
        const hasPPT = !!(reg.pptFileName || reg.pptUploaded || reg.pptSubmitted === true);
        const pptStatus = hasPPT ? 
            `<span class="badge" style="background:#00b4a0;color:white;padding:4px 8px;border-radius:12px;font-size:11px;cursor:pointer;" onclick="markPPTStatus('${reg.id}', 'yes')">✅ Yes</span>` :
            `<span class="badge" style="background:#ff9800;color:white;padding:4px 8px;border-radius:12px;font-size:11px;cursor:pointer;" onclick="markPPTStatus('${reg.id}', 'no')">⚠️ No</span>`;

        html += `
            <tr style="border-bottom:1px solid #333;">
                <td style="padding:12px 8px;font-weight:500;color:#00d4ff;">${reg.teamName || 'N/A'}</td>
                <td style="padding:12px 8px;">${reg.leaderName || 'N/A'}</td>
                <td style="padding:12px 8px;"><a href="mailto:${reg.leaderEmail || ''}" style="color:#00d4ff;text-decoration:none;">${reg.leaderEmail || 'N/A'}</a></td>
                <td style="padding:12px 8px;">${reg.college || 'N/A'}</td>
                <td style="padding:12px 8px;">${pptStatus}</td>
                <td style="padding:12px 8px;color:#8a9aaa;font-size:13px;">${date}</td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
            ${filteredHackathonData.length > 50 ? '<div style="padding:16px;text-align:center;color:#8a9aaa;">Showing first 50 of ' + filteredHackathonData.length + ' results</div>' : ''}
        </div>
    `;
    
    container.innerHTML = html;
    console.log('✅ Hackathon table rendered:', filteredHackathonData.length, 'rows');
}

function updateSymposiumStats() {
    const total = symposiumData.length;
    const paid = symposiumData.filter(reg => reg.paymentStatus === 'paid').length;
    const pending = total - paid;

    const totalEl = document.getElementById('symposiumCount');
    const paidEl = document.getElementById('symposiumPaid');
    const pendingEl = document.getElementById('symposiumPending');
    
    if (totalEl) totalEl.textContent = total;
    if (paidEl) paidEl.textContent = paid;
    if (pendingEl) pendingEl.textContent = pending;
}

function updateEsportsStats() {
    const total = esportsData.length;
    const paid = esportsData.filter(reg => reg.paymentStatus === 'paid').length;
    const pending = total - paid;

    const totalEl = document.getElementById('esportsCount');
    const paidEl = document.getElementById('esportsPaid');
    const pendingEl = document.getElementById('esportsPending');
    
    if (totalEl) totalEl.textContent = total;
    if (paidEl) paidEl.textContent = paid;
    if (pendingEl) pendingEl.textContent = pending;
}

function updateSubmissionsStats() {
    const total = submissionsData.length;
    const final = submissionsData.filter(sub => sub.finalSubmission).length;

    const totalEl = document.getElementById('submissionsCount');
    const finalEl = document.getElementById('finalSubmissions');
    
    if (totalEl) totalEl.textContent = total;
    if (finalEl) finalEl.textContent = final;
}

function populatePSFilter() {
    const psFilter = document.getElementById('submissionsPSFilter');
    if (!psFilter) return;
    
    const problemStatements = [...new Set(submissionsData.map(sub => sub.problemStatement).filter(ps => ps))];

    psFilter.innerHTML = '<option value="">All Problem Statements</option>';
    problemStatements.forEach(ps => {
        psFilter.innerHTML += `<option value="${ps}">${ps}</option>`;
    });
}

function filterHackathonData() {
    const searchTerm = document.getElementById('hackathonSearch')?.value.toLowerCase() || '';
    const pptFilter = document.getElementById('hackathonPPTFilter')?.value || '';

    filteredHackathonData = hackathonData.filter(reg => {
        // Support both old format (member2, member3) and new format (member2Name, etc.)
        const m2Name = reg.member2Name || reg.member2 || '';
        const m2Email = reg.member2Email || '';
        const m2Phone = reg.member2Phone || '';
        const m3Name = reg.member3Name || reg.member3 || '';
        const m3Email = reg.member3Email || '';
        const m3Phone = reg.member3Phone || '';
        
        const matchesSearch = !searchTerm ||
            (reg.teamName && reg.teamName.toLowerCase().includes(searchTerm)) ||
            (reg.leaderName && reg.leaderName.toLowerCase().includes(searchTerm)) ||
            (reg.leaderEmail && reg.leaderEmail.toLowerCase().includes(searchTerm)) ||
            (reg.leaderPhone && reg.leaderPhone.toLowerCase().includes(searchTerm)) ||
            (m2Name.toLowerCase().includes(searchTerm)) ||
            (m2Email.toLowerCase().includes(searchTerm)) ||
            (m2Phone.toLowerCase().includes(searchTerm)) ||
            (m3Name.toLowerCase().includes(searchTerm)) ||
            (m3Email.toLowerCase().includes(searchTerm)) ||
            (m3Phone.toLowerCase().includes(searchTerm)) ||
            (reg.college && reg.college.toLowerCase().includes(searchTerm));

        let matchesPPT = true;
        if (pptFilter === 'withPPT') {
            matchesPPT = !!(reg.pptFileName || reg.pptUploaded || reg.pptSubmitted === true || reg.pptSubmitted === 'yes');
        } else if (pptFilter === 'withoutPPT') {
            matchesPPT = !(reg.pptFileName || reg.pptUploaded || reg.pptSubmitted === true || reg.pptSubmitted === 'yes');
        }

        return matchesSearch && matchesPPT;
    });

    displayHackathonTable();
}

function filterSymposiumData() {
    const searchTerm = document.getElementById('symposiumSearch')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('symposiumStatusFilter')?.value || '';

    filteredSymposiumData = symposiumData.filter(reg => {
        // Support both old format (name, email, phone) and new team format (teamName, leaderName, etc.)
        const matchesSearch = !searchTerm ||
            // Team-based fields (new format)
            (reg.teamName && reg.teamName.toLowerCase().includes(searchTerm)) ||
            (reg.leaderName && reg.leaderName.toLowerCase().includes(searchTerm)) ||
            (reg.leaderEmail && reg.leaderEmail.toLowerCase().includes(searchTerm)) ||
            (reg.leaderPhone && reg.leaderPhone.toLowerCase().includes(searchTerm)) ||
            (reg.member2Name && reg.member2Name.toLowerCase().includes(searchTerm)) ||
            (reg.member2Email && reg.member2Email.toLowerCase().includes(searchTerm)) ||
            (reg.member2Phone && reg.member2Phone.toLowerCase().includes(searchTerm)) ||
            (reg.member3Name && reg.member3Name.toLowerCase().includes(searchTerm)) ||
            (reg.member3Email && reg.member3Email.toLowerCase().includes(searchTerm)) ||
            (reg.member3Phone && reg.member3Phone.toLowerCase().includes(searchTerm)) ||
            // Individual fields (old format)
            (reg.name && reg.name.toLowerCase().includes(searchTerm)) ||
            (reg.email && reg.email.toLowerCase().includes(searchTerm)) ||
            (reg.phone && reg.phone.toLowerCase().includes(searchTerm)) ||
            // Common fields
            (reg.college && reg.college.toLowerCase().includes(searchTerm)) ||
            (reg.department && reg.department.toLowerCase().includes(searchTerm)) ||
            (reg.transactionId && reg.transactionId.toLowerCase().includes(searchTerm));

        const matchesStatus = !statusFilter || reg.paymentStatus === statusFilter;

        return matchesSearch && matchesStatus;
    });

    displaySymposiumTable();
}

function filterSubmissionsData() {
    const searchTerm = document.getElementById('submissionsSearch')?.value.toLowerCase() || '';
    const psFilter = document.getElementById('submissionsPSFilter')?.value || '';

    filteredSubmissionsData = submissionsData.filter(sub => {
        const matchesSearch = !searchTerm ||
            (sub.teamName && sub.teamName.toLowerCase().includes(searchTerm)) ||
            (sub.problemStatement && sub.problemStatement.toLowerCase().includes(searchTerm)) ||
            (sub.leaderEmail && sub.leaderEmail.toLowerCase().includes(searchTerm));

        const matchesPS = !psFilter || sub.problemStatement === psFilter;

        return matchesSearch && matchesPS;
    });

    displaySubmissionsTable();
}

function filterEsportsData() {
    const searchTerm = document.getElementById('esportsSearch')?.value.toLowerCase() || '';
    const statusFilter = document.getElementById('esportsStatusFilter')?.value || '';

    filteredEsportsData = esportsData.filter(reg => {
        const matchesSearch = !searchTerm ||
            (reg.teamName && reg.teamName.toLowerCase().includes(searchTerm)) ||
            (reg.leaderName && reg.leaderName.toLowerCase().includes(searchTerm)) ||
            (reg.member2Name && reg.member2Name.toLowerCase().includes(searchTerm)) ||
            (reg.member3Name && reg.member3Name.toLowerCase().includes(searchTerm)) ||
            (reg.member4Name && reg.member4Name.toLowerCase().includes(searchTerm)) ||
            (reg.college && reg.college.toLowerCase().includes(searchTerm));

        const matchesStatus = !statusFilter || reg.paymentStatus === statusFilter;

        return matchesSearch && matchesStatus;
    });

    displayEsportsTable();
}

// Function to toggle PPT status (Yes/No)
window.markPPTStatus = async function(registrationId, currentStatus) {
    try {
        await waitForFirebaseReady();
        
        if (!window.db || !window.doc || !window.updateDoc) {
            showNotification('Firebase not available. Please refresh.', 'error');
            return;
        }
        
        if (!navigator.onLine) {
            showNotification('Offline. Connect to update.', 'error');
            return;
        }
        
        const newStatus = currentStatus === 'yes' ? 'no' : 'yes';
        if (!confirm(`Mark PPT as ${newStatus.toUpperCase()}?`)) return;
        
        const ref = window.doc(window.db, 'hackathon_registrations', registrationId);
        await window.updateDoc(ref, {
            pptSubmitted: newStatus === 'yes',
            pptStatusUpdatedAt: new Date().toISOString()
        });
        
        showNotification(`PPT: ${newStatus.toUpperCase()} ✓`, 'success');
    } catch (error) {
        console.error('PPT status error:', error);
        showNotification('Update failed: ' + error.message, 'error');
    }
};

window.markAsPaid = async function(regId) {
    try {
        await waitForFirebaseReady();
        if (!window.db || !window.doc || !window.updateDoc) {
            showNotification('Firebase unavailable', 'error');
            return;
        }
        if (!navigator.onLine) {
            showNotification('Offline', 'error');
            return;
        }
        if (!confirm('Mark payment as PAID?')) return;
        
        const ref = window.doc(window.db, 'symposium_registrations', regId);
        await window.updateDoc(ref, { paymentStatus: 'paid', paidAt: new Date().toISOString() });
        showNotification('Payment marked PAID ✓', 'success');
    } catch (error) {
        console.error('Payment update error:', error);
        showNotification('Payment update failed', 'error');
    }
};

window.markEsportsAsPaid = async function(regId) {
    try {
        await waitForFirebaseReady();
        if (!window.db || !window.doc || !window.updateDoc) {
            showNotification('Firebase unavailable', 'error');
            return;
        }
        if (!navigator.onLine) {
            showNotification('Offline', 'error');
            return;
        }
        if (!confirm('Mark esports payment as PAID?')) return;
        
        const ref = window.doc(window.db, 'esports_registrations', regId);
        await window.updateDoc(ref, { paymentStatus: 'paid', paidAt: new Date().toISOString() });
        showNotification('Esports payment marked PAID ✓', 'success');
    } catch (error) {
        console.error('Esports payment error:', error);
        showNotification('Payment update failed', 'error');
    }
};

window.downloadPPT = async function(registrationId) {
    // Check Firebase availability
    if (!window.getStorage || !window.ref || !window.getDownloadURL) {
        showNotification('Firebase Storage not available. Please refresh the page.', 'error');
        return;
    }
    
    if (!navigator.onLine) {
        showNotification('You are offline. Please connect to download files.', 'error');
        return;
    }
    
    try {
        // Get registration data to find pptFileName
        const registration = hackathonData.find(r => r.id === registrationId);
        if (!registration || !registration.pptFileName) {
            showNotification('No PPT file found for this team.', 'warning');
            return;
        }
        
        const storage = window.getStorage();
        const pptRef = window.ref(storage, `ppt_submissions/${registration.pptFileName}`);
        const downloadURL = await window.getDownloadURL(pptRef);
        
        // Trigger download
        const link = document.createElement('a');
        link.href = downloadURL;
        link.download = registration.pptFileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showNotification(`PPT downloaded: ${registration.pptFileName}`, 'success');
    } catch (error) {
        console.error('PPT download error:', error);
        showNotification(`Download failed: ${error.message}. File may not exist or permissions issue.`, 'error');
    }
};

function displayHackathonTable() {
    const container = document.getElementById('hackathonTableContainer');
    if (!container) return;

    if (filteredHackathonData.length === 0) {
        container.innerHTML = hackathonData.length === 0 ?
            '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg><h3>No Registrations Found</h3><p>No hackathon registrations yet.</p></div>' :
            '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg><h3>No Results Found</h3><p>No registrations match your search criteria.</p></div>';
        return;
    }

    let tableHTML = `
        <div class="data-table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Team Name</th>
                        <th>Leader Name</th>
                        <th>Leader Email</th>
                        <th>Leader Phone</th>
                        <th>Member 2 Name</th>
                        <th>Member 2 Email</th>
                        <th>Member 2 Phone</th>
                        <th>Member 3 Name</th>
                        <th>Member 3 Email</th>
                        <th>Member 3 Phone</th>
                        <th>College</th>
                        <th>PPT</th>
                        <th>Download</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
    `;

    filteredHackathonData.forEach(registration => {
        const date = registration.timestamp ? new Date(registration.timestamp.seconds * 1000).toLocaleDateString() : 'N/A';
        
        // Check PPT status - prioritize pptSubmitted field, then fall back to pptFileName/pptUploaded
        let isPPTSubmitted = false;
        if (registration.pptSubmitted !== undefined && registration.pptSubmitted !== null) {
            isPPTSubmitted = registration.pptSubmitted === true || registration.pptSubmitted === 'yes';
        } else {
            isPPTSubmitted = !!(registration.pptFileName || registration.pptUploaded);
        }
        
        const pptStatusClass = isPPTSubmitted ? 'badge-success' : 'badge-warning';
        const pptStatusText = isPPTSubmitted ? 'Yes' : 'No';
        const currentStatus = isPPTSubmitted ? 'yes' : 'no';
        
        // Clickable PPT status badge
        const pptBadge = `<span class="badge ${pptStatusClass}" style="cursor: pointer;" onclick="markPPTStatus('${registration.id}', '${currentStatus}')" title="Click to toggle PPT status">${pptStatusText}</span>`;
        
        // Download button - only if pptFileName exists
        const downloadBtn = registration.pptFileName ? 
            `<button class="mark-paid-btn" onclick="downloadPPT('${registration.id}')" title="Download PPT" style="padding: 6px 12px; font-size: 11px; min-width: 80px;">📥 PPT</button>` : 
            '<span class="badge badge-danger" title="No PPT file">—</span>';
        
        // Safe field extraction - handle both old format (member2, member3) and new format (member2Name, etc.)
        const safe = (val) => val || 'N/A';
        
        // Member 2 fields - support both old and new format
        const member2Name = registration.member2Name || registration.member2 || 'N/A';
        const member2Email = registration.member2Email || 'N/A';
        const member2Phone = registration.member2Phone || 'N/A';
        
        // Member 3 fields - support both old and new format
        const member3Name = registration.member3Name || registration.member3 || 'N/A';
        const member3Email = registration.member3Email || 'N/A';
        const member3Phone = registration.member3Phone || 'N/A';
        
        tableHTML += `
            <tr>
                <td><strong style="color: #00d4ff;">${safe(registration.teamName)}</strong></td>
                <td>${safe(registration.leaderName)}</td>
                <td><a href="mailto:${safe(registration.leaderEmail)}" style="color: #00d4ff;">${safe(registration.leaderEmail)}</a></td>
                <td>${safe(registration.leaderPhone)}</td>
                <td>${member2Name}</td>
                <td>${member2Email !== 'N/A' ? `<a href="mailto:${member2Email}" style="color: #00d4ff;">${member2Email}</a>` : member2Email}</td>
                <td>${member2Phone}</td>
                <td>${member3Name}</td>
                <td>${member3Email !== 'N/A' ? `<a href="mailto:${member3Email}" style="color: #00d4ff;">${member3Email}</a>` : member3Email}</td>
                <td>${member3Phone}</td>
                <td>${safe(registration.college)}</td>
                <td>${pptBadge}</td>
                <td>${downloadBtn}</td>
                <td>${date}</td>
            </tr>
        `;
    });

    tableHTML += '</tbody></table></div>';
    container.innerHTML = tableHTML;
}

function displaySymposiumTable() {
    const container = document.getElementById('symposiumTableContainer');
    if (!container) return;

    if (filteredSymposiumData.length === 0) {
        container.innerHTML = symposiumData.length === 0 ?
            '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg><h3>No Registrations Found</h3><p>No symposium registrations yet.</p></div>' :
            '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg><h3>No Results Found</h3><p>No registrations match your search criteria.</p></div>';
        return;
    }

    // Helper function to safely get field values - supports both old and new format
    const safe = (val) => val || 'N/A';
    
    // Get team-based fields (new format) or individual fields (old format)
    const getTeamName = (reg) => reg.teamName || reg.name || 'N/A';
    const getLeaderName = (reg) => reg.leaderName || reg.name || 'N/A';
    const getLeaderEmail = (reg) => reg.leaderEmail || reg.email || 'N/A';
    const getLeaderPhone = (reg) => reg.leaderPhone || reg.phone || 'N/A';
    const getMember2Name = (reg) => reg.member2Name || 'N/A';
    const getMember2Email = (reg) => reg.member2Email || 'N/A';
    const getMember2Phone = (reg) => reg.member2Phone || 'N/A';
    const getMember3Name = (reg) => reg.member3Name || 'N/A';
    const getMember3Email = (reg) => reg.member3Email || 'N/A';
    const getMember3Phone = (reg) => reg.member3Phone || 'N/A';
    const getCollege = (reg) => reg.college || 'N/A';

    let tableHTML = `
        <div class="data-table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Team Name</th>
                        <th>Leader Name</th>
                        <th>Leader Email</th>
                        <th>Leader Phone</th>
                        <th>Member 2 Name</th>
                        <th>Member 2 Email</th>
                        <th>Member 2 Phone</th>
                        <th>Member 3 Name</th>
                        <th>Member 3 Email</th>
                        <th>Member 3 Phone</th>
                        <th>College</th>
                        <th>Technical Events</th>
                        <th>Non-Technical Events</th>
                        <th>Transaction ID</th>
                        <th>Payment App</th>
                        <th>Payment</th>
                        <th>Action</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
    `;

    filteredSymposiumData.forEach(registration => {
        const date = registration.timestamp ? new Date(registration.timestamp.seconds * 1000).toLocaleDateString() : 'N/A';
        const technicalEvents = (registration.technicalEvents || []).join(', ') || 'N/A';
        const nonTechnicalEvents = (registration.nonTechnicalEvents || []).join(', ') || 'N/A';
        const transactionId = registration.transactionId || 'N/A';
        const paymentApp = registration.paymentApp || 'N/A';
        
        const isPaid = registration.paymentStatus === 'paid';
        const paymentStatus = isPaid ?
            '<span class="badge badge-success">Paid</span>' :
            '<span class="badge badge-warning">Pending</span>';
        
        const actionButton = isPaid ?
            '<span class="badge badge-success">✓ Completed</span>' :
            `<button class="mark-paid-btn" onclick="markAsPaid('${registration.id}')" title="Mark as Paid">Mark as Paid</button>`;
            
        tableHTML += `
            <tr>
                <td><strong style="color: #00d4ff;">${getTeamName(registration)}</strong></td>
                <td>${getLeaderName(registration)}</td>
                <td>${getLeaderEmail(registration) !== 'N/A' ? `<a href="mailto:${getLeaderEmail(registration)}" style="color: #00d4ff;">${getLeaderEmail(registration)}</a>` : getLeaderEmail(registration)}</td>
                <td>${getLeaderPhone(registration)}</td>
                <td>${getMember2Name(registration)}</td>
                <td>${getMember2Email(registration) !== 'N/A' ? `<a href="mailto:${getMember2Email(registration)}" style="color: #00d4ff;">${getMember2Email(registration)}</a>` : getMember2Email(registration)}</td>
                <td>${getMember2Phone(registration)}</td>
                <td>${getMember3Name(registration)}</td>
                <td>${getMember3Email(registration) !== 'N/A' ? `<a href="mailto:${getMember3Email(registration)}" style="color: #00d4ff;">${getMember3Email(registration)}</a>` : getMember3Email(registration)}</td>
                <td>${getMember3Phone(registration)}</td>
                <td>${getCollege(registration)}</td>
                <td>${technicalEvents}</td>
                <td>${nonTechnicalEvents}</td>
                <td>${transactionId}</td>
                <td>${paymentApp}</td>
                <td>${paymentStatus}</td>
                <td>${actionButton}</td>
                <td>${date}</td>
            </tr>
        `;
    });

    tableHTML += '</tbody></table></div>';
    container.innerHTML = tableHTML;
}

// Function to mark payment as paid
window.markAsPaid = async function(registrationId) {
    try {
        await waitForFirebaseReady();
        
        if (!window.db || !window.doc || !window.updateDoc) {
            showNotification('Firebase not available. Please refresh the page.', 'error');
            return;
        }
        
        // Check if online
        if (!navigator.onLine) {
            showNotification('You are offline. Please connect to the internet to make changes.', 'error');
            return;
        }
        
        if (!confirm('Are you sure you want to mark this registration as paid?')) {
            return;
        }
        
        const registrationRef = window.doc(window.db, 'symposium_registrations', registrationId);
        await window.updateDoc(registrationRef, {
            paymentStatus: 'paid',
            paidAt: new Date().toISOString()
        });
        
        showNotification('Payment marked as paid successfully!', 'success');
        
        // Data will auto-refresh via onSnapshot
    } catch (error) {
        console.error('Error updating payment status:', error);
        showNotification('Failed to update payment status. Please try again.', 'error');
    }
};

function displaySubmissionsTable() {
    const container = document.getElementById('submissionsTableContainer');
    if (!container) return;

    if (filteredSubmissionsData.length === 0) {
        container.innerHTML = submissionsData.length === 0 ?
            '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg><h3>No Submissions Found</h3><p>No hackathon submissions yet.</p></div>' :
            '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg><h3>No Results Found</h3><p>No submissions match your search criteria.</p></div>';
        return;
    }

    let tableHTML = `
        <div class="data-table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Team Name</th>
                        <th>Leader Email</th>
                        <th>Problem Statement</th>
                        <th>Final</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
    `;

    filteredSubmissionsData.forEach(submission => {
        const date = submission.timestamp ? new Date(submission.timestamp.seconds * 1000).toLocaleDateString() : 'N/A';
        const finalStatus = submission.finalSubmission ?
            '<span class="badge badge-success">Yes</span>' :
            '<span class="badge badge-info">No</span>';
            
        tableHTML += `
            <tr>
                <td><strong>${submission.teamName || 'N/A'}</strong></td>
                <td>${submission.leaderEmail || 'N/A'}</td>
                <td>${submission.problemStatement || 'N/A'}</td>
                <td>${finalStatus}</td>
                <td>${date}</td>
            </tr>
        `;
    });

tableHTML += '</tbody></table></div>';
    container.innerHTML = tableHTML;
}

function displayEsportsTable() {
    const container = document.getElementById('esportsTableContainer');
    if (!container) return;

    if (filteredEsportsData.length === 0) {
        container.innerHTML = esportsData.length === 0 ?
            '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg><h3>No Registrations Found</h3><p>No esports registrations yet.</p></div>' :
            '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg><h3>No Results Found</h3><p>No registrations match your search criteria.</p></div>';
        return;
    }

    const safe = (val) => val || 'N/A';

    let tableHTML = `
        <div class="data-table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Team Name</th>
                        <th>Leader Name</th>
                        <th>Leader Phone</th>
                        <th>Leader FreeFire ID</th>
                        <th>Member 3 Name</th>
                        <th>Member 4 Name</th>
                        <th>College</th>
                        <th>Transaction ID</th>
                        <th>Payment App</th>
                        <th>Payment</th>
                        <th>Action</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
    `;

    filteredEsportsData.forEach(registration => {
        const date = registration.timestamp ? new Date(registration.timestamp.seconds * 1000).toLocaleDateString() : 'N/A';
        const transactionId = registration.transactionId || 'N/A';
        const paymentApp = registration.paymentApp || 'N/A';
        
        const isPaid = registration.paymentStatus === 'paid';
        const paymentStatus = isPaid ?
            '<span class="badge badge-success">Paid</span>' :
            '<span class="badge badge-warning">Pending</span>';
        
        const actionButton = isPaid ?
            '<span class="badge badge-success">✓ Completed</span>' :
            `<button class="mark-paid-btn" onclick="markEsportsAsPaid('${registration.id}')" title="Mark as Paid">Mark as Paid</button>`;
            
        tableHTML += `
            <tr>
                <td><strong style="color: #00d4ff;">${safe(registration.teamName)}</strong></td>
                <td>${safe(registration.leaderName)}</td>
                <td>${safe(registration.leaderPhone)}</td>
                <td>${safe(registration.leaderFreeId)}</td>
                <td>${safe(registration.member2Name)}</td>
                <td>${safe(registration.member3Name)}</td>
                <td>${safe(registration.member4Name)}</td>
                <td>${safe(registration.college)}</td>
                <td>${transactionId}</td>
                <td>${paymentApp}</td>
                <td>${paymentStatus}</td>
                <td>${actionButton}</td>
                <td>${date}</td>
            </tr>
        `;
    });

    tableHTML += '</tbody></table></div>';
    container.innerHTML = tableHTML;
}

// Function to mark esports payment as paid
window.markEsportsAsPaid = async function(registrationId) {
    try {
        await waitForFirebaseReady();
        
        if (!window.db || !window.doc || !window.updateDoc) {
            showNotification('Firebase not available. Please refresh the page.', 'error');
            return;
        }
        
        if (!navigator.onLine) {
            showNotification('You are offline. Please connect to the internet to make changes.', 'error');
            return;
        }
        
        if (!confirm('Are you sure you want to mark this esports registration as paid?')) {
            return;
        }
        
        const registrationRef = window.doc(window.db, 'esports_registrations', registrationId);
        await window.updateDoc(registrationRef, {
            paymentStatus: 'paid',
            paidAt: new Date().toISOString()
        });
        
        showNotification('Payment marked as paid successfully!', 'success');
    } catch (error) {
        console.error('Error updating payment status:', error);
        showNotification('Failed to update payment status. Please try again.', 'error');
    }
};

function loadAnalyticsData() {
    // Calculate global stats with null checks
    const totalRegistrations = (hackathonData?.length || 0) + (symposiumData?.length || 0);
    const totalPaid = (hackathonData?.filter(r => r.paymentStatus === 'paid').length || 0) +
                     (symposiumData?.filter(r => r.paymentStatus === 'paid').length || 0);
    const totalRevenue = ((hackathonData?.filter(r => r.paymentStatus === 'paid').length || 0) * 600) +
                        ((symposiumData?.filter(r => r.paymentStatus === 'paid').length || 0) * 200);
    const conversionRate = totalRegistrations > 0 ? Math.round((totalPaid / totalRegistrations) * 100) : 0;

    // Calculate average registrations per day
    const allDates = [...(hackathonData || []), ...(symposiumData || [])]
        .map(r => r.timestamp ? new Date(r.timestamp.seconds * 1000) : null)
        .filter(date => date)
        .sort((a, b) => a - b);

    let avgPerDay = 0;
    if (allDates.length > 0) {
        const firstDate = allDates[0];
        const lastDate = allDates[allDates.length - 1];
        const daysDiff = Math.max(1, Math.ceil((lastDate - firstDate) / (1000 * 60 * 60 * 24)));
        avgPerDay = Math.round(totalRegistrations / daysDiff);
    }

    // Update dashboard overview stats - with null checks
    const totalRegEl = document.getElementById('totalRegistrations');
    if (totalRegEl) totalRegEl.textContent = totalRegistrations;
    
    const totalPaidEl = document.getElementById('totalPaid');
    if (totalPaidEl) totalPaidEl.textContent = `₹${totalRevenue.toLocaleString()}`;
    
    const totalPendingEl = document.getElementById('totalPending');
    if (totalPendingEl) totalPendingEl.textContent = totalRegistrations - totalPaid;
    
    const totalSubsEl = document.getElementById('totalSubmissions');
    if (totalSubsEl) totalSubsEl.textContent = submissionsData.length;

    // Update analytics section stats - with null checks
    const analyticsTotalRegEl = document.getElementById('analyticsTotalReg');
    if (analyticsTotalRegEl) analyticsTotalRegEl.textContent = totalRegistrations;
    
    const analyticsRevenueEl = document.getElementById('analyticsTotalRevenue');
    if (analyticsRevenueEl) analyticsRevenueEl.textContent = `₹${totalRevenue.toLocaleString()}`;
    
    const analyticsConvEl = document.getElementById('analyticsConversionRate');
    if (analyticsConvEl) analyticsConvEl.textContent = `${conversionRate}%`;
    
    const analyticsAvgEl = document.getElementById('analyticsAvgPerDay');
    if (analyticsAvgEl) analyticsAvgEl.textContent = avgPerDay;

    // Create charts only if canvas elements exist
    const regCtx = document.getElementById('registrationChart')?.getContext('2d') || 
                   document.getElementById('analyticsRegistrationChart')?.getContext('2d');
    const eventCtx = document.getElementById('eventChart')?.getContext('2d') || 
                     document.getElementById('analyticsEventChart')?.getContext('2d');
    const payCtx = document.getElementById('paymentChart')?.getContext('2d') || 
                   document.getElementById('analyticsPaymentChart')?.getContext('2d');
    
    if (regCtx || eventCtx || payCtx) {
        createCharts();
    }
}

function createCharts() {
    // Registration Trends Chart
    const regCtx = document.getElementById('registrationChart')?.getContext('2d') || 
                   document.getElementById('analyticsRegistrationChart')?.getContext('2d');
    if (regCtx) {
        if (registrationChart) registrationChart.destroy();
        
        const dateGroups = {};
        [...(hackathonData || []), ...(symposiumData || [])].forEach(reg => {
            if (reg.timestamp) {
                const date = new Date(reg.timestamp.seconds * 1000).toLocaleDateString();
                dateGroups[date] = (dateGroups[date] || 0) + 1;
            }
        });

        const labels = Object.keys(dateGroups).sort();
        const data = labels.map(date => dateGroups[date]);

        registrationChart = new Chart(regCtx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Registrations',
                    data: data,
                    borderColor: '#00d4ff',
                    backgroundColor: 'rgba(0, 212, 255, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, ticks: { stepSize: 1, color: '#8a9aaa' } },
                    x: { ticks: { color: '#8a9aaa' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                }
            }
        });
    }

    // Event Distribution Chart
    const eventCtx = document.getElementById('eventChart')?.getContext('2d') || 
                    document.getElementById('analyticsEventChart')?.getContext('2d');
    if (eventCtx) {
        if (eventChart) eventChart.destroy();

        eventChart = new Chart(eventCtx, {
            type: 'doughnut',
            data: {
                labels: ['Hackathon', 'Symposium'],
                datasets: [{
                    data: [(hackathonData?.length || 0), (symposiumData?.length || 0)],
                    backgroundColor: ['#00d4ff', '#00b4a0'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { 
                    legend: { position: 'bottom', labels: { color: '#8a9aaa' } } 
                }
            }
        });
    }

    // Payment Status Chart
    const payCtx = document.getElementById('paymentChart')?.getContext('2d') || 
                   document.getElementById('analyticsPaymentChart')?.getContext('2d');
    if (payCtx) {
        if (paymentChart) paymentChart.destroy();

        const hackathonPaid = hackathonData?.filter(r => r.paymentStatus === 'paid').length || 0;
        const hackathonPending = (hackathonData?.length || 0) - hackathonPaid;
        const symposiumPaid = symposiumData?.filter(r => r.paymentStatus === 'paid').length || 0;
        const symposiumPending = (symposiumData?.length || 0) - symposiumPaid;

        paymentChart = new Chart(payCtx, {
            type: 'bar',
            data: {
                labels: ['Hackathon', 'Symposium'],
                datasets: [{
                    label: 'Paid',
                    data: [hackathonPaid, symposiumPaid],
                    backgroundColor: '#00b4a0'
                }, {
                    label: 'Pending',
                    data: [hackathonPending, symposiumPending],
                    backgroundColor: '#ff9800'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { 
                    legend: { position: 'bottom', labels: { color: '#8a9aaa' } } 
                },
                scales: {
                    x: { stacked: true, ticks: { color: '#8a9aaa' }, grid: { display: false } },
                    y: { stacked: true, beginAtZero: true, ticks: { stepSize: 1, color: '#8a9aaa' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                }
            }
        });
    }
}

async function exportToPDF(type) {
    try {
        // Load jsPDF dynamically
        const jspdf = await loadJSPDF();
        const { jsPDF } = jspdf;
        const doc = new jsPDF();

    // Add title
    doc.setFontSize(20);
    doc.setTextColor(0, 212, 255);
    doc.text(`AURISTRA'26 - ${type.charAt(0).toUpperCase() + type.slice(1)} Data`, 20, 20);

    // Add date
    doc.setFontSize(10);
    doc.setTextColor(138, 154, 170);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 30);

    let data = [];
    let headers = [];

    if (type === 'hackathon') {
        headers = ['Team Name', 'Leader', 'Email', 'College', 'PPT Status', 'Date'];
        data = filteredHackathonData.map(reg => [
            reg.teamName || '',
            reg.leaderName || '',
            reg.leaderEmail || '',
            reg.college || '',
            reg.pptFileName ? 'Submitted' : 'Pending',
            reg.timestamp ? new Date(reg.timestamp.seconds * 1000).toLocaleDateString() : ''
        ]);
    } else if (type === 'symposium') {
        headers = ['Team Name', 'Leader', 'Leader Email', 'Leader Phone', 'Member 2', 'Member 2 Email', 'Member 3', 'Member 3 Email', 'College', 'Tech Events', 'Non-Tech Events', 'Transaction ID', 'Payment App', 'Status', 'Date'];
        data = filteredSymposiumData.map(reg => [
            reg.teamName || reg.name || '',
            reg.leaderName || reg.name || '',
            reg.leaderEmail || reg.email || '',
            reg.leaderPhone || reg.phone || '',
            reg.member2Name || '',
            reg.member2Email || '',
            reg.member3Name || '',
            reg.member3Email || '',
            reg.college || '',
            (reg.technicalEvents || []).join(', ') || '',
            (reg.nonTechnicalEvents || []).join(', ') || '',
            reg.transactionId || '',
            reg.paymentApp || '',
            reg.paymentStatus || 'pending',
            reg.timestamp ? new Date(reg.timestamp.seconds * 1000).toLocaleDateString() : ''
        ]);
    } else if (type === 'esports') {
        headers = ['Team Name', 'Leader Name', 'Leader Phone', 'Leader FreeFire ID', 'Member 2 Name', 'Member 3 Name', 'Member 4 Name', 'College', 'Transaction ID', 'Payment App', 'Payment Status', 'Date'];
        data = filteredEsportsData.map(reg => [
            reg.teamName || '',
            reg.leaderName || '',
            reg.leaderPhone || '',
            reg.leaderFreeId || '',
            reg.member2Name || '',
            reg.member3Name || '',
            reg.member4Name || '',
            reg.college || '',
            reg.transactionId || '',
            reg.paymentApp || '',
            reg.paymentStatus || 'pending',
            reg.timestamp ? new Date(reg.timestamp.seconds * 1000).toLocaleDateString() : ''
        ]);
    } else if (type === 'submissions') {
        headers = ['Team', 'Email', 'Problem Statement', 'Final', 'Date'];
        data = filteredSubmissionsData.map(sub => [
            sub.teamName || '',
            sub.leaderEmail || '',
            sub.problemStatement || '',
            sub.finalSubmission ? 'Yes' : 'No',
            sub.timestamp ? new Date(sub.timestamp.seconds * 1000).toLocaleDateString() : ''
        ]);
    }

    doc.autoTable({
        head: [headers],
        body: data,
        startY: 40,
        styles: { fontSize: 7, cellPadding: 2 },
        headStyles: { fillColor: [0, 212, 255], textColor: 255 },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        columnStyles: {
            0: { cellWidth: 22 },
            1: { cellWidth: 20 },
            2: { cellWidth: 22 },
            3: { cellWidth: 20 },
            4: { cellWidth: 18 },
            5: { cellWidth: 18 },
            6: { cellWidth: 18 },
            7: { cellWidth: 20 },
            8: { cellWidth: 20 },
            9: { cellWidth: 18 },
            10: { cellWidth: 16 },
            11: { cellWidth: 18 }
        }
    });

    // Save
    const filename = `${type}_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(filename);
}

async function exportAllToPDF() {
    try {
        // Load jsPDF dynamically
        const jspdf = await loadJSPDF();
        const { jsPDF } = jspdf;
        const doc = new jsPDF();

    // Title
    doc.setFontSize(20);
    doc.setTextColor(0, 212, 255);
    doc.text("AURISTRA'26 - Complete Registration Report", 20, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(138, 154, 170);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 30);

    // Hackathon data
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text('Hackathon Registrations', 20, 45);
    
    const hackathonHeaders = ['Team Name', 'Leader', 'Email', 'College', 'PPT'];
    const hackathonDataArr = filteredHackathonData.map(reg => [
        reg.teamName || '', reg.leaderName || '', reg.leaderEmail || '', 
        reg.college || '', reg.pptFileName ? 'Yes' : 'No'
    ]);
    
    doc.autoTable({
        head: [hackathonHeaders],
        body: hackathonDataArr,
        startY: 50,
        styles: { fontSize: 7 },
        headStyles: { fillColor: [0, 212, 255] }
    });

    // Symposium data - with all fields
    const symposiumY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(14);
    doc.text('Symposium Registrations', 20, symposiumY);
    
    const symposiumHeaders = ['Name', 'Phone', 'Email', 'College', 'Dept', 'Tech Events', 'Non-Tech Events', 'Transaction ID', 'Payment', 'Status'];
    const symposiumDataFiltered = filteredSymposiumData.map(reg => [
        reg.name || '',
        reg.phone || '',
        reg.email || '',
        reg.college || '',
        reg.department || '',
        (reg.technicalEvents || []).join(', ').substring(0, 20) || '',
        (reg.nonTechnicalEvents || []).join(', ').substring(0, 20) || '',
        reg.transactionId ? (reg.transactionId.substring(0, 15) + (reg.transactionId.length > 15 ? '...' : '')) : '',
        reg.paymentApp || '',
        reg.paymentStatus || ''
    ]);
    
    doc.autoTable({
        head: [symposiumHeaders],
        body: symposiumDataFiltered,
        startY: symposiumY + 5,
        styles: { fontSize: 6, cellPadding: 1 },
        headStyles: { fillColor: [0, 180, 160] },
        columnStyles: {
            0: { cellWidth: 18 },
            1: { cellWidth: 15 },
            2: { cellWidth: 25 },
            3: { cellWidth: 20 },
            4: { cellWidth: 15 },
            5: { cellWidth: 18 },
            6: { cellWidth: 18 },
            7: { cellWidth: 18 },
            8: { cellWidth: 10 },
            9: { cellWidth: 10 }
        }
    });

    // Submissions data
    const submissionsY = doc.lastAutoTable.finalY + 15;
    doc.setFontSize(14);
    doc.text('Hackathon Submissions', 20, submissionsY);
    
    const submissionsHeaders = ['Team', 'Problem Statement', 'Final'];
    const submissionsDataFiltered = filteredSubmissionsData.map(sub => [
        sub.teamName || '', sub.problemStatement || '', sub.finalSubmission ? 'Yes' : 'No'
    ]);
    
    doc.autoTable({
        head: [submissionsHeaders],
        body: submissionsDataFiltered,
        startY: submissionsY + 5,
        styles: { fontSize: 7 },
        headStyles: { fillColor: [156, 39, 176] }
    });

doc.save(`auristra_full_report_${new Date().toISOString().split('T')[0]}.pdf`);
}

// ==========================================
// BACKUP FUNCTIONS - JSON/CSV Export
// ==========================================

// Map collection types to Firestore collection names
const collectionMap = {
    hackathon: 'hackathon_registrations',
    symposium: 'symposium_registrations',
    esports: 'esports_registrations',
    submissions: 'hackathon_submissions'
};

// Get data arrays for each type
function getDataForType(type) {
    switch(type) {
        case 'hackathon': return hackathonData;
        case 'symposium': return symposiumData;
        case 'esports': return esportsData;
        case 'submissions': return submissionsData;
        default: return [];
    }
}

// Convert data to CSV format
function convertToCSV(data, type) {
    if (!data || data.length === 0) return '';
    
    let headers = [];
    
    if (type === 'hackathon') {
        headers = ['id', 'teamName', 'leaderName', 'leaderEmail', 'leaderPhone', 'member2Name', 'member2Email', 'member2Phone', 'member3Name', 'member3Email', 'member3Phone', 'college', 'pptFileName', 'pptUploaded', 'amountPaid', 'submittedAt'];
    } else if (type === 'symposium') {
        headers = ['id', 'teamName', 'leaderName', 'leaderEmail', 'leaderPhone', 'member2Name', 'member2Email', 'member2Phone', 'member3Name', 'member3Email', 'member3Phone', 'college', 'technicalEvents', 'nonTechnicalEvents', 'transactionId', 'paymentApp', 'paymentStatus', 'amountPaid', 'submittedAt'];
    } else if (type === 'esports') {
        headers = ['id', 'teamName', 'leaderName', 'leaderEmail', 'leaderPhone', 'leaderFreeId', 'member2Name', 'member3Name', 'member4Name', 'college', 'transactionId', 'paymentApp', 'paymentStatus', 'amountPaid', 'submittedAt'];
    } else if (type === 'submissions') {
        headers = ['id', 'teamName', 'leaderEmail', 'leaderPhone', 'problemStatement', 'presentationFileName', 'finalSubmission', 'singleSubmission', 'submittedAt'];
    }
    
    const csvRows = [headers.join(',')];
    
    data.forEach(row => {
        const values = headers.map(header => {
            let value = row[header] || '';
            
            // Handle arrays
            if (Array.isArray(value)) {
                value = value.join('; ');
            }
            
            // Handle timestamps
            if (header === 'submittedAt' && row.timestamp) {
                value = new Date(row.timestamp.seconds * 1000).toISOString();
            }
            
            // Escape commas and quotes
            value = String(value).replace(/"/g, '""');
            if (value.includes(',') || value.includes('"') || value.includes('\n')) {
                value = `"${value}"`;
            }
            return value;
        });
        csvRows.push(values.join(','));
    });
    
    return csvRows.join('\n');
}

// Download file helper
function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// Backup collection to JSON
async function backupCollectionToJSON(type) {
    showNotification(`Starting ${type} backup...`, 'info');
    
    try {
        const data = getDataForType(type);
        
        if (!data || data.length === 0) {
            showNotification(`No data found for ${type}. Please load data first.`, 'warning');
            return;
        }
        
        // Create backup object with metadata
        const backup = {
            collection: collectionMap[type],
            exportedAt: new Date().toISOString(),
            totalRecords: data.length,
            data: data
        };
        
        const jsonContent = JSON.stringify(backup, null, 2);
        const filename = `auristra_${type}_backup_${new Date().toISOString().split('T')[0]}.json`;
        
        downloadFile(jsonContent, filename, 'application/json');
        
        showNotification(`${type} backup downloaded successfully! (${data.length} records)`, 'success');
        
    } catch (error) {
        console.error('Backup error:', error);
        showNotification('Backup failed: ' + error.message, 'error');
    }
}

// Backup all data at once
// ONE CLICK COMPLETE BACKUP - Saves JSON, PDF, and CSV automatically
async function oneClickCompleteBackup() {
    showNotification('🚀 Starting ONE-CLICK COMPLETE BACKUP...', 'info');
    
    try {
        const totalRecords = hackathonData.length + symposiumData.length + esportsData.length + submissionsData.length;
        
        if (totalRecords === 0) {
            showNotification('No data found. Please load data first.', 'warning');
            return;
        }
        
        const dateStr = new Date().toISOString().split('T')[0];
        
        // 1. Save FULL JSON Backup
        const fullBackup = {
            projectName: 'AURISTRA 26',
            exportedAt: new Date().toISOString(),
            exports: {
                hackathon: { collection: 'hackathon_registrations', count: hackathonData.length, records: hackathonData },
                symposium: { collection: 'symposium_registrations', count: symposiumData.length, records: symposiumData },
                esports: { collection: 'esports_registrations', count: esportsData.length, records: esportsData },
                submissions: { collection: 'hackathon_submissions', count: submissionsData.length, records: submissionsData }
            },
            summary: {
                totalRegistrations: hackathonData.length + symposiumData.length + esportsData.length,
                hackathonCount: hackathonData.length,
                symposiumCount: symposiumData.length,
                esportsCount: esportsData.length,
                submissionsCount: submissionsData.length
            }
        };
        
        downloadFile(JSON.stringify(fullBackup, null, 2), `auristra_complete_backup_${dateStr}.json`, 'application/json');
        
        // 2. Save PDF Report
        await exportAllToPDF();
        
        // 3. Save CSV for each collection
        await exportToCSV('hackathon');
        await exportToCSV('symposium');
        await exportToCSV('esports');
        
        // Update backup timestamp
        localStorage.setItem('auristra_last_backup', Date.now().toString());
        
        showNotification(`✅ COMPLETE BACKUP DONE! Files saved: JSON, PDF, CSV (${totalRecords} records)`, 'success');
        
    } catch (error) {
        console.error('One-click backup error:', error);
        showNotification('Backup failed: ' + error.message, 'error');
    }
}

// Keep backupAllData as alias for compatibility
async function backupAllData() {
    return oneClickCompleteBackup();
}

// Export to PPTX format using PptxGenJS
async function exportToPPT(type) {
    try {
        await loadPptxGenJS();
        
        showNotification(`Generating ${type} PPT...`, 'info');
        
        const pptx = new pptxLib();
        
        // Title slide
        let slide = pptx.addSlide();
        slide.addText(`AURISTRA'26 - ${type.charAt(0).toUpperCase() + type.slice(1)} Registrations`, {
            x: 0.5, y: 1.5, w: '90%', h: 1,
            fontSize: 32, bold: true, color: '00D4FF',
            align: 'center'
        });
        slide.addText(`Generated: ${new Date().toLocaleDateString()} | Total: ${getDataForType(type).length}`, {
            x: 0.5, y: 2.5, w: '90%', h: 0.5,
            fontSize: 14, color: '8A9AAA',
            align: 'center'
        });
        
        // Data table slide
        const data = getDataForType(type);
        if (data.length === 0) {
            slide.addText('No data available', { x: 1, y: 4, fontSize: 18, color: 'FF5252', align: 'center' });
        } else {
            slide = pptx.addSlide();
            
            // Headers based on type
            let headers = [];
            if (type === 'hackathon') {
                headers = ['Team', 'Leader', 'Email', 'College', 'PPT Status'];
            } else if (type === 'esports') {
                headers = ['Team', 'Leader', 'Phone', 'FreeFire ID', 'College', 'Payment'];
            }
            
            // Add table
            const tableData = [headers];
            data.slice(0, 20).forEach(row => {  // Limit to 20 rows per slide
                let rowData = [];
                if (type === 'hackathon') {
                    rowData = [
                        row.teamName || '',
                        row.leaderName || '',
                        row.leaderEmail || '',
                        row.college || '',
                        row.pptFileName ? 'Submitted' : 'Pending'
                    ];
                } else if (type === 'esports') {
                    rowData = [
                        row.teamName || '',
                        row.leaderName || '',
                        row.leaderPhone || '',
                        row.leaderFreeId || '',
                        row.college || '',
                        row.paymentStatus || 'Pending'
                    ];
                }
                tableData.push(rowData);
            });
            
            slide.addTable(tableData, { x: 0.2, y: 2, w: 8.6, h: 4.5, fontSize: 12 });
        }
        
        const filename = `auristra_${type}_registrations_${new Date().toISOString().split('T')[0]}.pptx`;
        pptx.writeFile(filename);
        
        showNotification(`${type} PPT exported! (${data.length} records)`, 'success');
        
    } catch (error) {
        console.error('PPT export error:', error);
        showNotification('PPT export failed: ' + error.message, 'error');
    }
}

// Export to CSV format
async function exportToCSV(type) {
    showNotification(`Exporting ${type} to CSV...`, 'info');
    
    try {
        const data = getDataForType(type);
        
        if (!data || data.length === 0) {
            showNotification(`No data found for ${type}. Please load data first.`, 'warning');
            return;
        }
        
        const csvContent = convertToCSV(data, type);
        const filename = `auristra_${type}_export_${new Date().toISOString().split('T')[0]}.csv`;
        
        downloadFile(csvContent, filename, 'text/csv');
        
        showNotification(`${type} CSV exported successfully! (${data.length} records)`, 'success');
        
    } catch (error) {
        console.error('CSV export error:', error);
        showNotification('CSV export failed: ' + error.message, 'error');
    }
}

// Make backup functions available globally
window.backupCollectionToJSON = backupCollectionToJSON;
window.backupAllData = backupAllData;
window.oneClickCompleteBackup = oneClickCompleteBackup;
window.exportToCSV = exportToCSV;


// Function to manually trigger auto-backup reminder
window.checkBackupStatus = function() {
    const lastBackup = localStorage.getItem('auristra_last_backup');
    const now = Date.now();
    
    if (!lastBackup) {
        showNotification('⚠️ No backup found! Please backup your data.', 'warning');
        return { hasBackup: false, daysSinceBackup: null };
    }
    
    const daysSinceBackup = Math.floor((now - parseInt(lastBackup)) / (24 * 60 * 60 * 1000));
    
    if (daysSinceBackup >= 1) {
        showNotification(`⚠️ Last backup was ${daysSinceBackup} day(s) ago. Consider backing up!`, 'warning');
    } else {
        showNotification('✓ Data backed up recently.', 'success');
    }
    
    return { hasBackup: true, daysSinceBackup: daysSinceBackup, lastBackupDate: new Date(parseInt(lastBackup)).toLocaleString() };
};

// Update last backup timestamp
function updateBackupTimestamp() {
    localStorage.setItem('auristra_last_backup', Date.now().toString());
}

// ==========================================
// CLOUD BACKUP FUNCTIONS
// ==========================================

// View cloud backups from Firebase Storage
window.viewCloudBackups = async function() {
    showNotification('Fetching cloud backups...', 'info');
    
    try {
        const response = await fetch(
            'https://us-central1-auristra26.cloudfunctions.net/listBackups?password=auristratu26'
        );
        
        if (!response.ok) {
            throw new Error('Failed to fetch backups');
        }
        
        const data = await response.json();
        
        if (data.backups && data.backups.length > 0) {
            let backupList = '📦 **Cloud Backups:**\n\n';
            data.backups.forEach((backup, index) => {
                const date = new Date(backup.created).toLocaleString();
                backupList += `${index + 1}. ${backup.name}\n   📅 ${date}\n\n`;
            });
            
            alert(backupList + 'Go to Firebase Console → Storage → backups/ folder to download.');
            showNotification(`Found ${data.backups.length} cloud backups!`, 'success');
        } else {
            showNotification('No cloud backups found yet.', 'warning');
        }
    } catch (error) {
        console.error('Error fetching cloud backups:', error);
        showNotification('Could not fetch cloud backups. Make sure cloud functions are deployed.', 'error');
    }
};

// Trigger manual cloud backup
window.triggerCloudBackup = async function() {
    showNotification('Starting cloud backup...', 'info');
    
    try {
        const response = await fetch(
            'https://us-central1-auristra26.cloudfunctions.net/triggerBackup?password=auristratu26'
        );
        
        if (!response.ok) {
            throw new Error('Backup failed');
        }
        
        const data = await response.json();
        
        if (data.status === 'success') {
            showNotification(`✅ Cloud backup completed! ${data.summary.totalRegistrations} records saved.`, 'success');
            console.log('Backup details:', data);
        } else {
            throw new Error(data.error || 'Unknown error');
        }
    } catch (error) {
        console.error('Cloud backup error:', error);
        showNotification('Cloud backup failed: ' + error.message + '. Make sure cloud functions are deployed!', 'error');
    }
};

// ==========================================
// PERSISTENT AUTOMATIC BACKUP SYSTEM
// Saves data automatically - survives database deletion!
// ==========================================

const PERSISTENT_BACKUP_KEY = 'auristra_persistent_backup';
const BACKUP_VERSION = '1.0';

// Save data to persistent localStorage backup (automatic)
function saveToPersistentBackup() {
    try {
        const backupData = {
            version: BACKUP_VERSION,
            savedAt: new Date().toISOString(),
            hackathon: hackathonData,
            symposium: symposiumData,
            esports: esportsData,
            submissions: submissionsData,
            stats: {
                hackathonCount: hackathonData.length,
                symposiumCount: symposiumData.length,
                esportsCount: esportsData.length,
                submissionsCount: submissionsData.length,
                totalRegistrations: hackathonData.length + symposiumData.length + esportsData.length
            }
        };
        
        safariSafeSet(PERSISTENT_BACKUP_KEY, JSON.stringify(backupData));
        console.log('✅ Persistent backup saved automatically!');
        return true;
    } catch (e) {
        console.error('Failed to save persistent backup:', e);
        return false;
    }
}

// Load data from persistent localStorage backup
function loadFromPersistentBackup() {
    try {
        const backupStr = safariSafeGet(PERSISTENT_BACKUP_KEY);
        if (!backupStr) {
            return null;
        }
        
        const backupData = JSON.parse(backupStr);
        console.log('📂 Persistent backup found! Records:', backupData.stats?.totalRegistrations || 0);
        return backupData;
    } catch (e) {
        console.error('Failed to load persistent backup:', e);
        return null;
    }
}

// Check if persistent backup exists
function hasPersistentBackup() {
    const backup = safariSafeGet(PERSISTENT_BACKUP_KEY);
    return backup !== null;
}

// Get backup info
function getPersistentBackupInfo() {
    const backup = loadFromPersistentBackup();
    if (!backup) {
        return { exists: false };
    }
    return {
        exists: true,
        savedAt: backup.savedAt,
        hackathonCount: backup.hackathon?.length || 0,
        symposiumCount: backup.symposium?.length || 0,
        esportsCount: backup.esports?.length || 0,
        submissionsCount: backup.submissions?.length || 0,
        totalRegistrations: (backup.hackathon?.length || 0) + (backup.symposium?.length || 0) + (backup.esports?.length || 0),
        type: 'local'
    };
}

// Fetch cloud backups from Firebase Storage
async function fetchCloudBackups() {
    try {
        const response = await fetch(
            'https://us-central1-auristra26.cloudfunctions.net/listBackups?password=auristratu26'
        );
        
        if (!response.ok) {
            throw new Error('Failed to fetch backups');
        }
        
        const data = await response.json();
        return data.backups || [];
    } catch (error) {
        console.error('Error fetching cloud backups:', error);
        return [];
    }
}

// Download and parse a cloud backup file
async function downloadCloudBackup(backupName) {
    try {
        // Use Firebase Storage to get the backup file
        const storageUrl = `https://storage.googleapis.com/auristra26.appspot.com/${backupName}`;
        
        const response = await fetch(storageUrl);
        if (!response.ok) {
            throw new Error('Failed to download backup');
        }
        
        const backupData = await response.json();
        return backupData;
    } catch (error) {
        console.error('Error downloading cloud backup:', error);
        return null;
    }
}

// Show backup selection modal
async function showBackupSelectionModal() {
    const localBackup = loadFromPersistentBackup();
    const cloudBackups = await fetchCloudBackups();
    
    let message = '📦 AVAILABLE BACKUPS:\n\n';
    
    // Local backup info
    if (localBackup) {
        const localDate = new Date(localBackup.savedAt).toLocaleString();
        const localTotal = (localBackup.hackathon?.length || 0) + (localBackup.symposium?.length || 0) + (localBackup.esports?.length || 0);
        message += `📱 LOCAL BACKUP:\n`;
        message += `   Date: ${localDate}\n`;
        message += `   Hackathon: ${localBackup.hackathon?.length || 0}\n`;
        message += `   Symposium: ${localBackup.symposium?.length || 0}\n`;
        message += `   Esports: ${localBackup.esports?.length || 0}\n`;
        message += `   Total: ${localTotal}\n\n`;
    } else {
        message += `📱 LOCAL BROWSER BACKUP: None\n\n`;
    }
    
    // Cloud backups info
    if (cloudBackups && cloudBackups.length > 0) {
        message += `☁️ CLOUD BACKUPS:\n`;
        cloudBackups.slice(0, 5).forEach((backup, index) => {
            const date = new Date(backup.created).toLocaleString();
            message += `   ${index + 1}. ${backup.name.split('/').pop()}\n`;
            message += `      Date: ${date}\n`;
        });
        if (cloudBackups.length > 5) {
            message += `   ... and ${cloudBackups.length - 5} more\n`;
        }
    } else {
        message += `☁️ CLOUD BACKUPS: None found\n`;
    }
    
    message += `\nEnter backup choice:\n`;
    message += `1 = Local Browser Backup\n`;
    message += `2 = Cloud Backup\n`;
    message += `3 = Upload JSON File\n`;
    message += `0 = Cancel`;
    
    const choice = prompt(message);
    return choice;
}

// Function to upload and restore from a JSON file
async function uploadAndRestoreFromFile() {
    return new Promise((resolve) => {
        // Create file input
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.json';
        fileInput.style.display = 'none';
        
        fileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) {
                resolve(null);
                return;
            }
            
            try {
                const text = await file.text();
                const backup = JSON.parse(text);
                resolve(backup);
            } catch (error) {
                console.error('Error reading backup file:', error);
                showNotification('❌ Error reading backup file. Make sure it\'s a valid JSON file.', 'error');
                resolve(null);
            }
        });
        
        document.body.appendChild(fileInput);
        fileInput.click();
        document.body.removeChild(fileInput);
    });
}

// Restore data from persistent backup (when database is deleted/empty)
async function restoreFromPersistentBackup() {
    // Show backup selection
    const choice = await showBackupSelectionModal();
    
    if (!choice || choice === '0') {
        return false;
    }
    
    let backup = null;
    let backupSource = '';
    
    if (choice === '1') {
        // Restore from local backup
        backup = loadFromPersistentBackup();
        backupSource = 'local';
    } else if (choice === '2') {
        // Restore from cloud backup
        showNotification('Fetching cloud backups...', 'info');
        const cloudBackups = await fetchCloudBackups();
        
        if (!cloudBackups || cloudBackups.length === 0) {
            showNotification('❌ No cloud backups found!', 'error');
            return false;
        }
        
        // Get the latest backup
        const latestBackup = cloudBackups[0];
        showNotification('Downloading latest cloud backup...', 'info');
        
        // Download the backup
        try {
            const storageUrl = `https://storage.googleapis.com/auristra26.appspot.com/${latestBackup.name}`;
            const response = await fetch(storageUrl);
            
            if (!response.ok) {
                throw new Error('Failed to download backup');
            }
            
            backup = await response.json();
            backupSource = 'cloud';
        } catch (error) {
            console.error('Error downloading cloud backup:', error);
            showNotification('❌ Failed to download cloud backup. Try again.', 'error');
            return false;
        }
    } else if (choice === '3') {
        // Upload and restore from JSON file
        showNotification('Please select a backup JSON file...', 'info');
        backup = await uploadAndRestoreFromFile();
        
        if (!backup) {
            showNotification('❌ No file selected or error reading file.', 'warning');
            return false;
        }
        backupSource = 'file';
    } else {
        showNotification('Invalid choice. Please enter 1, 2, 3, or 0.', 'error');
        return false;
    }
    
    if (!backup) {
        showNotification('❌ No backup found!', 'error');
        return false;
    }
    
    // Extract data from backup (handle both formats)
    let hackathonRecords = [];
    let symposiumRecords = [];
    let esportsRecords = [];
    let submissionsRecords = [];
    
    if (backupSource === 'local') {
        // Local backup format
        hackathonRecords = backup.hackathon || [];
        symposiumRecords = backup.symposium || [];
        esportsRecords = backup.esports || [];
        submissionsRecords = backup.submissions || [];
    } else if (backupSource === 'cloud') {
        // Cloud backup format - check both possible structures
        if (backup.exports) {
            // New format with exports object
            hackathonRecords = backup.exports.hackathon?.records || [];
            symposiumRecords = backup.exports.symposium?.records || [];
            esportsRecords = backup.exports.esports?.records || [];
            submissionsRecords = backup.exports.submissions?.records || [];
        } else if (backup.collections) {
            // Old format with collections object
            hackathonRecords = backup.collections.hackathon_registrations?.records || [];
            symposiumRecords = backup.collections.symposium_registrations?.records || [];
            esportsRecords = backup.collections.esports_registrations?.records || [];
            submissionsRecords = backup.collections.hackathon_submissions?.records || [];
        }
    } else if (backupSource === 'file') {
        // Uploaded JSON file - try multiple possible formats
        if (backup.exports) {
            // New format with exports object
            hackathonRecords = backup.exports.hackathon?.records || [];
            symposiumRecords = backup.exports.symposium?.records || [];
            esportsRecords = backup.exports.esports?.records || [];
            submissionsRecords = backup.exports.submissions?.records || [];
        } else if (backup.collections) {
            // Old format with collections object
            hackathonRecords = backup.collections.hackathon_registrations?.records || [];
            symposiumRecords = backup.collections.symposium_registrations?.records || [];
            esportsRecords = backup.collections.esports_registrations?.records || [];
            submissionsRecords = backup.collections.hackathon_submissions?.records || [];
        } else if (backup.hackathon) {
            // Direct format with top-level keys
            hackathonRecords = backup.hackathon || [];
            symposiumRecords = backup.symposium || [];
            esportsRecords = backup.esports || [];
            submissionsRecords = backup.submissions || [];
        }
    }
    
    const confirmRestore = confirm(`⚠️ RESTORE FROM ${backupSource.toUpperCase()} BACKUP?\n\nThis will restore:\n- Hackathon: ${hackathonRecords.length} records\n- Symposium: ${symposiumRecords.length} records\n- Esports: ${esportsRecords.length} records\n- Submissions: ${submissionsRecords.length} records\n\n⚠️ WARNING: This will replace current data!\n\nContinue?`);
    
    if (!confirmRestore) {
        return false;
    }
    
    // Restore data to variables
    hackathonData = hackathonRecords;
    symposiumData = symposiumRecords;
    esportsData = esportsRecords;
    submissionsData = submissionsRecords;
    
    // Update filtered data
    filteredHackathonData = [...hackathonData];
    filteredSymposiumData = [...symposiumData];
    filteredEsportsData = [...esportsData];
    filteredSubmissionsData = [...submissionsData];
    
    // Update UI
    updateHackathonStats();
    updateSymposiumStats();
    updateEsportsStats();
    updateSubmissionsStats();
    filterHackathonData();
    filterSymposiumData();
    filterEsportsData();
    filterSubmissionsData();
    loadAnalyticsData();
    
    // Update badges
    document.getElementById('hackathonBadge').textContent = hackathonData.length;
    document.getElementById('symposiumBadge').textContent = symposiumData.length;
    document.getElementById('esportsBadge').textContent = esportsData.length;
    document.getElementById('submissionsBadge').textContent = submissionsData.length;
    
    // Save to local backup as well
    saveToPersistentBackup();
    
const totalRestored = hackathonData.length + symposiumData.length + esportsData.length;
    
    // Ask user if they want to restore to Firebase database
    const restoreToDatabase = confirm(`⚠️ Do you want to restore this data to the Firebase database?\n\nClick OK to restore all ${totalRestored} records to Firebase.\nClick Cancel to only load data locally (browser will show data but database will remain empty).`);
    
    if (restoreToDatabase) {
        showNotification('🔄 Restoring data to Firebase database...', 'info');
        await restoreDataToFirebase(hackathonRecords, symposiumRecords, esportsRecords, submissionsRecords);
        showNotification(`✅ DATA RESTORED TO FIREBASE!\n\nHackathon: ${hackathonData.length}\nSymposium: ${symposiumData.length}\nEsports: ${esportsData.length}\nTotal: ${totalRestored}\n\nYour deleted data is back in the database!`, 'success');
    } else {
        showNotification(`✅ DATA LOADED LOCALLY!\n\nHackathon: ${hackathonData.length}\nSymposium: ${symposiumData.length}\nEsports: ${esportsData.length}\nTotal: ${totalRestored}\n\nData is loaded in browser but NOT written to database.`, 'success');
    }
    
    return true;
}

// Function to restore data to Firebase database
async function restoreDataToFirebase(hackathonRecords, symposiumRecords, esportsRecords, submissionsRecords) {
    try {
        // Ensure Firebase is ready
        await waitForFirebaseReady();
        
        if (!window.db || !window.doc || !window.setDoc || !window.collection || !window.addDoc) {
            showNotification('❌ Firebase APIs not available. Cannot restore to database.', 'error');
            return false;
        }
        
        let totalRestored = 0;
        
        // Restore hackathon records
        if (hackathonRecords && hackathonRecords.length > 0) {
            showNotification(`📝 Restoring ${hackathonRecords.length} hackathon records...`, 'info');
            for (const record of hackathonRecords) {
                try {
                    // Use the original document ID if available, otherwise create new
                    const docId = record.id || null;
                    if (docId) {
                        const docRef = window.doc(window.db, 'hackathon_registrations', docId);
                        await window.setDoc(docRef, record);
                    } else {
                        await window.addDoc(window.collection(window.db, 'hackathon_registrations'), record);
                    }
                    totalRestored++;
                } catch (e) {
                    console.warn('Error restoring hackathon record:', e);
                }
            }
        }
        
        // Restore symposium records
        if (symposiumRecords && symposiumRecords.length > 0) {
            showNotification(`📝 Restoring ${symposiumRecords.length} symposium records...`, 'info');
            for (const record of symposiumRecords) {
                try {
                    const docId = record.id || null;
                    if (docId) {
                        const docRef = window.doc(window.db, 'symposium_registrations', docId);
                        await window.setDoc(docRef, record);
                    } else {
                        await window.addDoc(window.collection(window.db, 'symposium_registrations'), record);
                    }
                    totalRestored++;
                } catch (e) {
                    console.warn('Error restoring symposium record:', e);
                }
            }
        }
        
        // Restore esports records
        if (esportsRecords && esportsRecords.length > 0) {
            showNotification(`📝 Restoring ${esportsRecords.length} esports records...`, 'info');
            for (const record of esportsRecords) {
                try {
                    const docId = record.id || null;
                    if (docId) {
                        const docRef = window.doc(window.db, 'esports_registrations', docId);
                        await window.setDoc(docRef, record);
                    } else {
                        await window.addDoc(window.collection(window.db, 'esports_registrations'), record);
                    }
                    totalRestored++;
                } catch (e) {
                    console.warn('Error restoring esports record:', e);
                }
            }
        }
        
        // Restore submissions records
        if (submissionsRecords && submissionsRecords.length > 0) {
            showNotification(`📝 Restoring ${submissionsRecords.length} submissions...`, 'info');
            for (const record of submissionsRecords) {
                try {
                    const docId = record.id || null;
                    if (docId) {
                        const docRef = window.doc(window.db, 'hackathon_submissions', docId);
                        await window.setDoc(docRef, record);
                    } else {
                        await window.addDoc(window.collection(window.db, 'hackathon_submissions'), record);
                    }
                    totalRestored++;
                } catch (e) {
                    console.warn('Error restoring submission record:', e);
                }
            }
        }
        
        console.log(`✅ Successfully restored ${totalRestored} records to Firebase`);
        return true;
        
    } catch (error) {
        console.error('Error restoring to Firebase:', error);
        showNotification('❌ Error restoring to Firebase: ' + error.message, 'error');
        return false;
    }
}

// Auto-save to persistent backup when data changes
function setupAutoBackup() {
    // Save to persistent backup whenever data is loaded
    const originalLoadHackathon = loadHackathonData;
    const originalLoadSymposium = loadSymposiumData;
    const originalLoadEsports = loadEsportsData;
    const originalLoadSubmissions = loadSubmissionsData;
    
    // Override load functions to auto-save
    loadHackathonData = async function(...args) {
        const result = await originalLoadHackathon.apply(this, args);
        saveToPersistentBackup();
        return result;
    };
    
    loadSymposiumData = async function(...args) {
        const result = await originalLoadSymposium.apply(this, args);
        saveToPersistentBackup();
        return result;
    };
    
    loadEsportsData = async function(...args) {
        const result = await originalLoadEsports.apply(this, args);
        saveToPersistentBackup();
        return result;
    };
    
    loadSubmissionsData = async function(...args) {
        const result = await originalLoadSubmissions.apply(this, args);
        saveToPersistentBackup();
        return result;
    };
}

// Check if data is empty and prompt for restore
function checkAndPromptRestore() {
    setTimeout(() => {
        const totalCurrent = hackathonData.length + symposiumData.length + esportsData.length;
        const backupInfo = getPersistentBackupInfo();
        
        if (totalCurrent === 0 && backupInfo.exists) {
            const restore = confirm(`⚠️ DATABASE APPEARS EMPTY!\n\nBut we found a backup from ${backupInfo.savedAt} with ${backupInfo.totalRegistrations} records.\n\nWould you like to restore your data?`);
            if (restore) {
                restoreFromPersistentBackup();
            }
        }
    }, 3000);
}

// Make functions available globally
window.saveToPersistentBackup = saveToPersistentBackup;
window.loadFromPersistentBackup = loadFromPersistentBackup;
window.restoreFromPersistentBackup = restoreFromPersistentBackup;
window.getPersistentBackupInfo = getPersistentBackupInfo;
window.hasPersistentBackup = hasPersistentBackup;

// Initialize auto-backup and check for restore on dashboard load
window.initDashboard = async function() {
    if (dashboardInitialized) return;
    
    await initializeFirebase();
    setupEventListeners();
    setupOfflineDetection();
    setupRegistrationListener();
    setupAutoBackup(); // Setup auto backup (wraps load functions to auto-save)
    startAutoBackup(); // Start the auto-backup timer
    
    // Check for backup before loading
    const backupInfo = getPersistentBackupInfo();
    if (backupInfo.exists) {
        console.log('📂 Found persistent backup with', backupInfo.totalRegistrations, 'records');
    }
    
    // Preload PPTX library
    loadPptxGenJS().catch(console.error);
    
    loadAllData();
    loadPendingRegistrations();
    
    // Check if we need to restore
    checkAndPromptRestore();
    
    dashboardInitialized = true;
}