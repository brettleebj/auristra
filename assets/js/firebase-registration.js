window.handleFormSubmit = async function(e, eventType) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }

    console.log("Form submit:", eventType);

    const form = e.target;

    const data = await collectFormData(form, eventType);

    try {
        const result = await submitToFirestore(data);
        showSuccessMessage(result.id, eventType);
    } catch (error) {
        console.error("Submission failed:", error);
        alert(error.message);
    }
};


// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDvGF1NYc_eyNJdbXFOahPt7jO_9WEFz4Y",
    authDomain: "auristra26.firebaseapp.com",
    projectId: "auristra26",
    storageBucket: "auristra26.firebasestorage.app",
    messagingSenderId: "313304481369",
    appId: "1:313304481369:web:fd81bf8ed451ad5b683b48",
    measurementId: "G-6PG1S0NPB4"
};

let firebase = window.firebase; // Global from compat SDKs

// Initialize Firebase
let app, dbRef, storageRef;
try {
    app = firebase.initializeApp(firebaseConfig);
    firebase.analytics();
    dbRef = firebase.firestore();
    storageRef = firebase.storage();
    console.log('Firebase compat initialized successfully');
} catch (error) {
    console.error('Firebase initialization error:', error);
}

// Make Firebase services available globally (compat refs)
window.firebaseApp = app;
window.db = dbRef;
window.storage = storageRef;
window.firebaseReady = true;
window.firebase = firebase;

// Make Firestore compat methods available globally for admin dashboard
window.collection = (path) => dbRef.collection(path);
window.onSnapshot = (collRef, callback) => collRef.onSnapshot(callback);
window.doc = (path) => dbRef.doc(path);
window.updateDoc = (docRef, data) => docRef.update(data);
window.deleteDoc = (docRef) => docRef.delete();
window.serverTimestamp = firebase.firestore.FieldValue.serverTimestamp;
window.getDocs = (collRef) => collRef.get();
window.addDoc = (collRef, data) => collRef.add(data);

/**
 * AURISTRA'26 Firebase Registration System
 * Handles form submission and Firestore data storage
 */

let registrationForm;
let isSubmitting = false;

// DOMContentLoaded handled by inline script in HTML - initializeForm() called safely
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeForm);
} else {
    initializeForm();
}

function initializeForm() {
    console.log('=== INITIALIZING FORMS ===');
    
    // Note: Event listeners are already added in registration.html inline scripts
    // We just add validation listeners here
    
    // Add validation to Hackathon Form inputs
    const hackathonForm = document.getElementById('hackathonForm');
    if (hackathonForm) {
        console.log('Found hackathonForm, adding validation listeners');
        const hackInputs = hackathonForm.querySelectorAll('input, select, textarea');
        hackInputs.forEach(input => {
            input.addEventListener('blur', validateField);
            input.addEventListener('input', clearFieldError);
        });
    } else {
        console.log('hackathonForm NOT found');
    }

    // Add validation to Symposium Payment Form inputs
    const symposiumPaymentForm = document.getElementById('symposiumFormPayment');
    if (symposiumPaymentForm) {
        console.log('Found symposiumFormPayment, adding validation listeners');
        const paymentInputs = symposiumPaymentForm.querySelectorAll('input, select, textarea');
        paymentInputs.forEach(input => {
            input.addEventListener('blur', validateField);
            input.addEventListener('input', clearFieldError);
        });
    } else {
        console.log('symposiumFormPayment NOT found');
    }

    // Add validation to Symposium Team Form inputs
    const symposiumForm = document.getElementById('symposiumForm');
    if (symposiumForm) {
        console.log('Found symposiumForm for team details');
        const sympInputs = symposiumForm.querySelectorAll('input, select, textarea');
        sympInputs.forEach(input => {
            input.addEventListener('blur', validateField);
            input.addEventListener('input', clearFieldError);
        });
    }

    // Add validation to Esports Form inputs
    const esportsForm = document.getElementById('esportsForm');
    if (esportsForm) {
        console.log('Found esportsForm for team details');
        const esportsInputs = esportsForm.querySelectorAll('input, select, textarea');
        esportsInputs.forEach(input => {
            input.addEventListener('blur', validateField);
            input.addEventListener('input', clearFieldError);
        });
    }

    // Add validation to Esports Payment Form inputs
    const esportsPaymentForm = document.getElementById('esportsFormPayment');
    if (esportsPaymentForm) {
        console.log('Found esportsFormPayment');
        const paymentInputs = esportsPaymentForm.querySelectorAll('input, select, textarea');
        paymentInputs.forEach(input => {
            input.addEventListener('blur', validateField);
            input.addEventListener('input', clearFieldError);
        });
    }
    
    console.log('=== FORMS INITIALIZED ===');
}
// Debug function to check Firebase status
window.checkFirebaseStatus = function() {
    console.log('=== Firebase Status Check ===');
    console.log('Firebase app:', !!window.firebaseApp);
    console.log('Firestore:', !!window.db);
    console.log('Storage:', !!window.storage);
    console.log('Firebase ready:', !!window.firebaseReady);
    return {
        app: !!window.firebaseApp,
        db: !!window.db,
        storage: !!window.storage,
        ready: !!window.firebaseReady
    };
};



async function previewDataEsports(form) {
    if (!form || form.id !== 'esportsForm') {
        console.error('Invalid form for esports preview');
        return null;
    }
    
    const formData = new FormData(form);
    const data = {
        teamName: formData.get('teamName')?.trim() || 'Not filled',
        leaderName: formData.get('leaderName')?.trim() || 'Not filled',
        leaderPhone: formData.get('leaderPhone')?.trim() || 'Not filled',
        leaderEmail: formData.get('leaderEmail')?.trim()?.toLowerCase() || 'Not filled',
        leaderFreeId: formData.get('leaderFreeId')?.trim() || 'Not filled',
        member2Name: formData.get('member2Name')?.trim() || 'Not filled',
        member2Phone: formData.get('member2Phone')?.trim() || 'Not filled',
        member2Email: formData.get('member2Email')?.trim()?.toLowerCase() || 'Not filled',
        member3Name: formData.get('member3Name')?.trim() || 'Not filled',
        member3Phone: formData.get('member3Phone')?.trim() || 'Not filled',
        member3Email: formData.get('member3Email')?.trim()?.toLowerCase() || 'Not filled',
        member4Name: formData.get('member4Name')?.trim() || 'Not filled',
        member4Phone: formData.get('member4Phone')?.trim() || 'Not filled',
        member4Email: formData.get('member4Email')?.trim()?.toLowerCase() || 'Not filled',
        college: formData.get('college')?.trim() || 'Not filled'
    };
    
    console.log('✅ Esports preview data collected:', data);
    return data;
}

async function collectFormData(form, eventType) {
    const formData = new FormData(form);
    let data = {
        eventType: eventType,
        transactionId: formData.get('transactionId')?.trim() || '',
        paymentApp: formData.get('paymentApp')?.trim() || '',
        paymentStatus: 'pending',
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        submittedAt: new Date().toISOString()
    };

    // For symposium, also collect data from the team details form (symposiumForm)
    if (eventType === 'symposium') {
        const teamForm = document.getElementById('symposiumForm');
        if (teamForm) {
            const teamFormData = new FormData(teamForm);
            // Add team data first
            data = {
                ...data,
                teamName: teamFormData.get('teamName')?.trim(),
                leaderName: teamFormData.get('leaderName')?.trim(),
                leaderPhone: teamFormData.get('leaderPhone')?.trim(),
                leaderEmail: teamFormData.get('leaderEmail')?.trim().toLowerCase(),
                member2Name: teamFormData.get('member2Name')?.trim(),
                member2Email: teamFormData.get('member2Email')?.trim().toLowerCase(),
                member2Phone: teamFormData.get('member2Phone')?.trim(),
                member3Name: teamFormData.get('member3Name')?.trim(),
                member3Email: teamFormData.get('member3Email')?.trim().toLowerCase(),
                member3Phone: teamFormData.get('member3Phone')?.trim(),
                college: teamFormData.get('college')?.trim()
            };
        }
    }

    if (eventType === 'hackathon') {
        const pptFile = form.querySelector('[name="pptUpload"]')?.files[0];
        data = {
            ...data,
            teamName: formData.get('teamName')?.trim(),
            leaderName: formData.get('leaderName')?.trim(),
            leaderPhone: formData.get('leaderPhone')?.trim(),
            leaderEmail: formData.get('leaderEmail')?.trim().toLowerCase(),
            member2Name: formData.get('member2Name')?.trim(),
            member2Email: formData.get('member2Email')?.trim().toLowerCase(),
            member2Phone: formData.get('member2Phone')?.trim(),
            member3Name: formData.get('member3Name')?.trim(),
            member3Email: formData.get('member3Email')?.trim().toLowerCase(),
            member3Phone: formData.get('member3Phone')?.trim(),
            pptUploaded: document.getElementById('pptUploaded')?.checked || false,
            college: formData.get('college')?.trim(),
            pptFileName: pptFile ? pptFile.name : '',
            amountPaid: 0 // No payment for hackathon
        };
        // Upload PPT file if present
        if (pptFile) {
            const fileName = `${data.teamName}_${pptFile.name}`;
            const filePath = `hackathon-presentations/${fileName}`;
            data.pptFileUrl = await uploadFileToStorage(pptFile, filePath);
        }
    } else if (eventType === 'symposium') {
        // Collect selected events
        const technicalEvents = [];
        const nonTechnicalEvents = [];

        document.querySelectorAll('input[name="technical"]:checked').forEach(checkbox => {
            technicalEvents.push(checkbox.value);
        });

        document.querySelectorAll('input[name="nontechnical"]:checked').forEach(checkbox => {
            nonTechnicalEvents.push(checkbox.value);
        });

        // Add events and amount to existing data (team data already added above)
        data = {
            ...data,
            technicalEvents: technicalEvents,
            nonTechnicalEvents: nonTechnicalEvents,
            amountPaid: 750
        };
    }

    // For esports
    if (eventType === 'esports') {
        const teamForm = document.getElementById('esportsForm');
        if (teamForm) {
            const teamFormData = new FormData(teamForm);
            data = {
                ...data,
                teamName: teamFormData.get('teamName')?.trim() || '',
                leaderName: teamFormData.get('leaderName')?.trim() || '',
                leaderPhone: teamFormData.get('leaderPhone')?.trim() || '',
                leaderEmail: teamFormData.get('leaderEmail')?.trim().toLowerCase() || '',
                leaderFreeFireId: teamFormData.get('leaderFreeId')?.trim() || '',
                member2Name: teamFormData.get('member2Name')?.trim() || '',
                member2Phone: teamFormData.get('member2Phone')?.trim() || '',
                member2Email: teamFormData.get('member2Email')?.trim() || '',
                member3Name: teamFormData.get('member3Name')?.trim() || '',
                member3Phone: teamFormData.get('member3Phone')?.trim() || '',
                member3Email: teamFormData.get('member3Email')?.trim() || '',
                member4Name: teamFormData.get('member4Name')?.trim() || '',
                member4Phone: teamFormData.get('member4Phone')?.trim() || '',
                member4Email: teamFormData.get('member4Email')?.trim() || '',
                college: teamFormData.get('college')?.trim() || '',
                transactionId: formData.get('transactionId')?.trim() || '',
                amountPaid: 400 // Assuming 400 per team as per registration.html
            };
        }

        const paymentScreenshotFile = form.querySelector('#esportsPaymentScreenshot')?.files[0];
        if (paymentScreenshotFile) {
            const fileName = `${data.teamName}_${paymentScreenshotFile.name}`;
            const filePath = `esports-payments/${fileName}`;
            data.paymentScreenshotUrl = await uploadFileToStorage(paymentScreenshotFile, filePath);
        }
    }

    return data;
}

function collectSubmissionFormData(form) {
    const formData = new FormData(form);
    const data = {
        eventType: 'hackathon_submission',
        teamName: formData.get('teamName')?.trim(),
        leaderEmail: formData.get('leaderEmail')?.trim().toLowerCase(),
        leaderPhone: formData.get('leaderPhone')?.trim(),
        problemStatement: formData.get('problemStatement')?.trim(),
        presentationFileName: formData.get('presentation')?.name || '',
        finalSubmission: formData.get('finalSubmission') === 'on',
        singleSubmission: formData.get('singleSubmission') === 'on',
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        submittedAt: new Date().toISOString()
    };
    return data;
}

// Save registration to localStorage as fallback
function saveToLocalFallback(data) {
    try {
        const fallbackKey = 'auristra_registration_fallback';
        let pendingRegistrations = [];
        
        try {
            const existing = localStorage.getItem(fallbackKey);
            if (existing) {
                pendingRegistrations = JSON.parse(existing);
            }
        } catch (e) {
            console.log('No existing fallback data');
        }
        
        // Generate a local ID
        const localId = 'LOCAL-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
        
        const fallbackEntry = {
            id: localId,
            data: data,
            timestamp: new Date().toISOString(),
            status: 'pending_sync',
            eventType: data.eventType
        };
        
        pendingRegistrations.push(fallbackEntry);
        localStorage.setItem(fallbackKey, JSON.stringify(pendingRegistrations));
        
        console.log('✓ Registration saved to localStorage fallback:', localId);
        return localId;
    } catch (e) {
        console.error('Failed to save to localStorage fallback:', e);
        return null;
    }
}

// Get all pending registrations from localStorage fallback
function getPendingRegistrations() {
    try {
        const fallbackKey = 'auristra_registration_fallback';
        const existing = localStorage.getItem(fallbackKey);
        if (existing) {
            return JSON.parse(existing);
        }
        return [];
    } catch (e) {
        console.error('Error reading pending registrations:', e);
        return [];
    }
}

// Expose functions globally for admin to call
window.getPendingRegistrations = getPendingRegistrations;

async function submitToFirestore(data) {
    console.log('=== FIREBASE SUBMISSION START ===');
    console.log('Database available:', !!db);
    console.log('Event type:', data.eventType);
    
    // Ensure Firebase is properly initialized
    if (!dbRef || !window.db) {
        console.error('Firebase Database (Firestore) is NOT initialized!');
        // Compat SDK fallback not needed - already loaded in HTML
        const localId = saveToLocalFallback(data);
        if (localId) {
            throw new Error('Registration saved locally (ID: ' + localId + '). Please contact admin.');
        } else {
            throw new Error('Firebase not connected. Refresh page.');
        }
    }
    
    // Use compat Firestore
    const firestore = dbRef || window.db;
    
    try {
        let collectionName;
        if (data.eventType === 'hackathon') {
            collectionName = 'hackathon_registrations';
        } else if (data.eventType === 'esports') {
            collectionName = 'esports_registrations';
        } else {
            collectionName = 'symposium_registrations';
        }
        console.log('Target collection:', collectionName);
        console.log('Data being submitted:', JSON.stringify(data, null, 2));
        
        const collRef = firestore.collection(collectionName);
        const docRef = await collRef.add(data);
        console.log('✓ Document successfully written with ID:', docRef.id);
        console.log('Collection path:', collectionName + '/' + docRef.id);
        console.log('=== FIREBASE SUBMISSION SUCCESS ===');
        
        // Dispatch event to notify admin dashboard
        window.dispatchEvent(new CustomEvent('registrationSubmitted', { 
            detail: { 
                id: docRef.id, 
                collection: collectionName,
                eventType: data.eventType 
            } 
        }));
        
        // Notify other tabs
        try {
            localStorage.setItem('auristra_registration_update', Date.now().toString());
        } catch (e) {
            console.log('Could not notify other tabs');
        }
        
        return { id: docRef.id };
    } catch (error) {
        console.error('✗ Error adding document to Firestore:', error);
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
        
        // Save to localStorage fallback on any error
        const localId = saveToLocalFallback(data);
        
        // Provide more specific error messages with local backup info
        if (error.code === 'permission-denied') {
            // Even with permission error, data is saved locally - show success with note
            if (localId) {
                throw new Error('Registration saved locally (ID: ' + localId + '). Due to a permission issue, please contact admin to confirm your registration.');
            } else {
                throw new Error('Permission denied. Please contact the administrator.');
            }
        } else if (error.code === 'network-request-failed') {
            if (localId) {
                throw new Error('Network error. Your registration has been saved locally (ID: ' + localId + '). It will be synced when connection is restored.');
            } else {
                throw new Error('Network error. Please check your internet connection and try again.');
            }
        } else if (error.code === 'quota-exceeded') {
            if (localId) {
                throw new Error('Database quota exceeded. Your registration has been saved locally (ID: ' + localId + '). Please contact admin to confirm.');
            } else {
                throw new Error('Database quota exceeded. Please try again later.');
            }
        } else {
            if (localId) {
                throw new Error('Registration saved locally (ID: ' + localId + '). Error: ' + error.message + '. Please contact admin.');
            } else {
                throw new Error('Failed to save registration: ' + error.message);
            }
        }
    }
}

async function submitSubmissionToFirestore(data) {
    if (!dbRef) {
        console.log('Firebase not initialized. Demo mode.');
        console.log('Submission data:', data);
        await new Promise(resolve => setTimeout(resolve, 1500));
        return { id: 'demo-submission-' + Date.now(), demo: true };
    }
    try {
        const collRef = dbRef.collection('hackathon_submissions');
        const docRef = await collRef.add(data);
        console.log('Submission document written with ID:', docRef.id);
        return { id: docRef.id };
    } catch (error) {
        console.error('Error adding submission document:', error);
        throw new Error('Failed to submit presentation. Please try again.');
    }
}

async function validateTeamRegistration(form) {
    if (!dbRef) {
        console.log('Firebase not initialized. Demo mode - assuming valid team.');
        return true;
    }

    const teamName = form.querySelector('[name="teamName"]').value.trim();
    const leaderEmail = form.querySelector('[name="leaderEmail"]').value.trim().toLowerCase();
    const leaderPhone = form.querySelector('[name="leaderPhone"]').value.trim();

    try {
        const collRef = dbRef.collection('hackathon_registrations');
        const q = collRef.where('teamName', '==', teamName)
                         .where('leaderEmail', '==', leaderEmail)
                         .where('leaderPhone', '==', leaderPhone);
        const querySnapshot = await q.get();

        return !querySnapshot.empty;
    } catch (error) {
        console.error('Error validating team registration:', error);
        return false;
    }
}

async function checkDuplicateSubmission(form) {
    if (!dbRef) {
        console.log('Firebase not initialized. Demo mode - assuming no duplicate.');
        return false;
    }

    const teamName = form.querySelector('[name="teamName"]').value.trim();

    try {
        const collRef = dbRef.collection('hackathon_submissions');
        const q = collRef.where('teamName', '==', teamName);
        const querySnapshot = await q.get();

        return !querySnapshot.empty;
    } catch (error) {
        console.error('Error checking duplicate submission:', error);
        return false;
    }
}

function validateForm(form, eventType) {
    let isValid = true;
    let requiredFields = [];
    let formsToValidate = [form];

    if (eventType === 'hackathon') {
        requiredFields = ['teamName', 'leaderName', 'leaderPhone', 'leaderEmail', 'member2Name', 'member2Email', 'member2Phone', 'member3Name', 'member3Email', 'member3Phone', 'college'];
    } else if (eventType === 'symposium') {
        // For symposium payment form, also validate team details form
        if (form.id === 'symposiumFormPayment') {
            const teamForm = document.getElementById('symposiumForm');
            if (teamForm) {
                formsToValidate.push(teamForm);
            }
        }
        requiredFields = ['teamName', 'leaderName', 'leaderPhone', 'leaderEmail', 'member2Name', 'member2Email', 'member2Phone', 'member3Name', 'member3Email', 'member3Phone', 'college', 'transactionId'];
    } else if (eventType === 'esports') {
        // For esports payment form, also validate team details form
        if (form.id === 'esportsFormPayment') {
            const teamForm = document.getElementById('esportsForm');
            if (teamForm) {
                formsToValidate.push(teamForm);
            }
        }
        requiredFields = ['teamName', 'leaderName', 'leaderPhone', 'leaderEmail', 'leaderFreeId', 'member2Name', 'member3Name', 'member4Name', 'college', 'transactionId'];
    }

    requiredFields.forEach(fieldName => {
        for (const formToCheck of formsToValidate) {
            const field = formToCheck.querySelector(`[name="${fieldName}"]`);
            if (field && !validateField({ target: field })) {
                isValid = false;
            }
        }
    });

    return isValid;
}

function validateSubmissionForm(form) {
    let isValid = true;
    const requiredFields = ['teamName', 'leaderEmail', 'leaderPhone', 'problemStatement', 'presentation', 'finalSubmission', 'singleSubmission'];

    requiredFields.forEach(fieldName => {
        const field = form.querySelector(`[name="${fieldName}"]`);
        if (field) {
            if (field.type === 'checkbox' && !field.checked) {
                isValid = false;
                showFieldError(field, 'This field is required');
            } else if (field.type !== 'checkbox' && !validateField({ target: field })) {
                isValid = false;
            }
        }
    });

    return isValid;
}

function validateField(e) {
    const field = e.target;
    const value = field.value.trim();
    let isValid = true;
    let errorMessage = '';
    switch (field.name) {
        case 'name':
            if (!value) { errorMessage = 'Full name is required'; isValid = false; }
            else if (value.length < 2) { errorMessage = 'Name must be at least 2 characters'; isValid = false; }
            break;
        case 'email':
            if (!value) { errorMessage = 'Email is required'; isValid = false; }
            else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { errorMessage = 'Please enter a valid email address'; isValid = false; }
            break;
        case 'phone':
            if (!value) { errorMessage = 'Phone number is required'; isValid = false; }
            else if (!/^[6-9]\d{9}$/.test(value.replace(/\s/g, ''))) { errorMessage = 'Please enter a valid 10-digit phone number'; isValid = false; }
            break;
        case 'college':
            if (!value) { errorMessage = 'College name is required'; isValid = false; }
            break;
        case 'transactionId':
            if (!value) { errorMessage = 'Transaction ID is required'; isValid = false; }
            else if (value.length < 5) { errorMessage = 'Transaction ID seems too short'; isValid = false; }
            break;
    }
    if (!isValid) {
        showFieldError(field, errorMessage);
    } else {
        clearFieldError(field);
    }
    return isValid;
}

function showFieldError(field, message) {
    if (!field) return;
    clearFieldError(field);
    const formGroup = field.closest('.form-group') || field.parentElement;
    if (!formGroup) return;
    const errorEl = document.createElement('div');
    errorEl.className = 'field-error';
    errorEl.style.cssText = 'color: #ff6b6b; font-size: 0.85rem; margin-top: 5px; display: flex; align-items: center; gap: 5px;';
    errorEl.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>' + message;
    formGroup.appendChild(errorEl);
    field.style.borderColor = '#ff6b6b';
}

function clearFieldError(e) {
    const field = e.target || e;
    const formGroup = field.closest('.form-group') || field.parentElement;
    if (!formGroup) return;
    const errorEl = formGroup.querySelector('.field-error');
    if (errorEl) { errorEl.remove(); }
    field.style.borderColor = '';
}

function updateAmountDisplay() {
    const paymentMode = document.getElementById('paymentMode')?.value || 'online';
    const events = registrationForm.querySelectorAll('input[name="events"]:checked');
    const eventValues = Array.from(events).map(e => e.value);
    let amount = paymentMode === 'offline' ? FEES.offline : FEES.online;
    let amountText = '₹' + amount;
    if (eventValues.includes('hackathon')) {
        amount = FEES.hackathon;
        amountText = '₹' + amount + ' (Hackathon)';
    }
    const amountDisplay = document.getElementById('calculatedAmount');
    if (amountDisplay) {
        amountDisplay.textContent = amountText;
    }
}

function showSuccessMessage(registrationId, eventType) {
    console.log('=== SHOWING SUCCESS MESSAGE ===');
    console.log('Registration ID:', registrationId);
    console.log('Event Type:', eventType);
    
    // For symposium, the form submitted is symposiumFormPayment, not symposiumForm
    // For hackathon, it's hackathonForm
    // For esports, it's esportsFormPayment
    let formId, successId;
    
    if (eventType === 'hackathon') {
        formId = 'hackathonForm';
        successId = 'hackathonSuccess';
    } else if (eventType === 'esports') {
        formId = 'esportsForm';
        successId = 'esportsSuccess';
    } else {
        // Symposium - need to hide the payment form (symposiumFormPayment) 
        // and also hide the team form (symposiumForm) if visible
        formId = 'symposiumFormPayment';
        successId = 'symposiumSuccess';
    }

    const form = document.getElementById(formId);
    const successMessage = document.getElementById(successId);

    console.log('Looking for form:', formId, 'Found:', !!form);
    console.log('Looking for success:', successId, 'Found:', !!successMessage);

    // If elements aren't found by ID, try to find them another way
    if (!form || !successMessage) {
        console.log('Trying alternative element finding...');
        
        // Find the current step container
        const stepContainer = document.querySelector('.symposium-step.active') || document.querySelector('.hackathon-step.active') || document.querySelector('.esports-step.active');
        
        if (stepContainer) {
            console.log('Found active step container:', stepContainer.id);
            stepContainer.style.display = 'none';
        }
        
        // Find the success message
        const altSuccess = document.querySelector('.success-message');
        if (altSuccess) {
            console.log('Found alternative success message');
            altSuccess.style.display = 'block';
            altSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
    }

    if (form && successMessage) {
        // Hide the submitted form
        form.style.display = 'none';
        
        // Also hide the step container for symposium if it's visible
        if (eventType === 'symposium') {
            const step3 = document.getElementById('symposiumStep3');
            if (step3) {
                step3.style.display = 'none';
            }
            // Also hide the parent registration card section
            const symposiumSection = document.getElementById('symposiumSection');
            if (symposiumSection) {
                symposiumSection.querySelectorAll('.symposium-step').forEach(step => {
                    step.style.display = 'none';
                });
            }
        } else if (eventType === 'hackathon') {
            const step2 = document.getElementById('hackathonStep2');
            if (step2) {
                step2.style.display = 'none';
            }
        } else if (eventType === 'esports') {
            const step3 = document.getElementById('esportsStep3');
            if (step3) {
                step3.style.display = 'none';
            }
            // Also hide the parent registration card section
            const esportsSection = document.getElementById('esportsSection');
            if (esportsSection) {
                esportsSection.querySelectorAll('.esports-step').forEach(step => {
                    step.style.display = 'none';
                });
            }
        }
        
        // Show success message
        successMessage.style.display = 'block';
        console.log('Success message display set to block');
        
        // Add registration ID if element exists
        const regIdEl = successMessage.querySelector('.registration-id');
        if (regIdEl) { 
            regIdEl.textContent = registrationId; 
        }
        
        // Add Firebase confirmation details
        const existingDetails = successMessage.querySelector('.firebase-confirmation');
        if (!existingDetails) {
            const detailsDiv = document.createElement('div');
            detailsDiv.className = 'firebase-confirmation';
            detailsDiv.style.cssText = 'margin-top: 15px; padding: 10px; background: rgba(0, 180, 160, 0.1); border-radius: 8px; border: 1px solid rgba(0, 180, 160, 0.3);';
            detailsDiv.innerHTML = `
                <p style="color: #00b4a0; font-size: 0.9rem; margin: 0;">
                    ✓ Registration saved to Firebase Firestore
                </p>
                <p style="color: #8a9aaa; font-size: 0.8rem; margin: 5px 0 0 0;">
                    ID: ${registrationId}
                </p>
            `;
            successMessage.appendChild(detailsDiv);
        }
        
        // Scroll to success message
        setTimeout(() => {
            successMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
        
        console.log('Success message displayed successfully');
        console.log('=== REGISTRATION COMPLETE ===');
    } else {
        console.error('Could not find form or success message elements');
        console.log('Form ID:', formId, 'Form found:', !!form);
        console.log('Success ID:', successId, 'Success found:', !!successMessage);
        
        // Try to show a simple alert as fallback
        alert('Registration Successful! Your registration ID is: ' + registrationId);
    }
}

// Function to show hackathon steps (defined in registration.html)
function showHackathonStep(step) {
    if (typeof window.showHackathonStep === 'function') {
        window.showHackathonStep(step);
    }
}

function showSubmissionSuccessMessage(teamName, problemStatement) {
    const form = document.getElementById('submissionForm');
    const successMessage = document.getElementById('submissionSuccess');

    if (form && successMessage) {
        form.style.display = 'none';
        successMessage.style.display = 'block';
        document.getElementById('submittedTeamName').textContent = teamName;
        document.getElementById('submittedPS').textContent = problemStatement;
        successMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

function showError(message) {
    if (!registrationForm) {
        console.error('registrationForm not set for showError');
        return;
    }
    let alertEl = document.querySelector('.form-alert');
    if (!alertEl) {
        alertEl = document.createElement('div');
        alertEl.className = 'form-alert';
        alertEl.style.cssText = 'background: rgba(255, 107, 107, 0.1); border: 1px solid rgba(255, 107, 107, 0.3); border-radius: 10px; padding: 20px; margin-bottom: 25px; color: #ff6b6b; display: flex; align-items: flex-start; gap: 15px;';
        const formHeader = registrationForm.querySelector('.section-header')?.parentElement;
        if (formHeader) {
            formHeader.insertBefore(alertEl, formHeader.children[1]);
        } else {
            registrationForm.insertBefore(alertEl, registrationForm.firstChild);
        }
    }
    alertEl.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink: 0; margin-top: 2px;"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg><div><strong>Registration Failed</strong><p style="margin: 5px 0 0 0; color: #ff9999;">' + message + '</p></div>';
    setTimeout(() => { alertEl.remove(); }, 5000);
    alertEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
}



// ✅ ESPORTS-SPECIFIC INIT CHECK - Runs after DOM ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('🎮 ESPORTS SYSTEM READY CHECK');
    
    // Test critical elements
    const esportsBtn = document.getElementById('esportsBtn');
    const esportsSection = document.getElementById('esportsSection');
    const esportsNextBtn = document.getElementById('esportsNextBtn');
    
    console.log('Esports Button:', !!esportsBtn);
    console.log('Esports Section:', !!esportsSection);
    console.log('Next Button:', !!esportsNextBtn);
    console.log('showEsportsStep:', typeof window.showEsportsStep);
    
    if (esportsNextBtn && typeof window.showEsportsStep === 'function') {
        console.log('✅ ESPORTS FULLY OPERATIONAL');
    } else {
        console.error('❌ ESPORTS SETUP INCOMPLETE');
    }
});

// ESPORTS STEP SWITCHING DEBUG - Force test after 2s
setTimeout(() => {
    if (typeof window.showEsportsStep === 'function') {
        console.log('🧪 Testing esports step switching...');
        window.showEsportsStep(1);
    }
}, 2000);



console.log('🔥 AURISTRA Firebase Registration System - ESPORTS READY');