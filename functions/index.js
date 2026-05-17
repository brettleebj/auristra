const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

// HTTP Function - API endpoint
exports.api = functions.https.onRequest((req, res) => {
  res.json({
    status: 'success',
    message: 'Auristra26 API is running',
    timestamp: new Date().toISOString()
  });
});

// HTTP Function - Get event stats
exports.getEventStats = functions.https.onCall(async (data, context) => {
  const db = admin.firestore();
  
  try {
    const registrationsSnapshot = await db.collection('registrations').get();
    const hackathonSnapshot = await db.collection('hackathon_submissions').get();
    const workshopsSnapshot = await db.collection('workshop_registrations').get();
    
    return {
      registrations: registrationsSnapshot.size,
      hackathonSubmissions: hackathonSnapshot.size,
      workshopRegistrations: workshopsSnapshot.size
    };
  } catch (error) {
    return { error: error.message };
  }
});

// Firestore Trigger - Log new registrations
exports.onRegistration = functions.firestore
  .document('registrations/{registrationId}')
  .onCreate((snap, context) => {
    const newValue = snap.data();
    console.log('New registration:', context.params.registrationId, newValue);
    return null;
  });

// Firestore Trigger - Log hackathon submissions
exports.onHackathonSubmission = functions.firestore
  .document('hackathon_submissions/{submissionId}')
  .onCreate((snap, context) => {
    const newValue = snap.data();
    console.log('New hackathon submission:', context.params.submissionId, newValue);
    return null;
  });

// Scheduled Function - Daily stats (runs every day at midnight)
exports.dailyStats = functions.pubsub
  .schedule('0 0 * * *')
  .timeZone('Asia/Kolkata')
  .onRun(async (context) => {
    const db = admin.firestore();
    const registrationsSnapshot = await db.collection('registrations').get();
    
    console.log(`Daily stats: ${registrationsSnapshot.size} registrations`);
    return null;
  });

// ==========================================
// AUTOMATIC CLOUD BACKUP FUNCTIONS
// ==========================================

// Function to backup all collections to Cloud Storage
async function backupAllCollections() {
  const db = admin.firestore();
  const bucket = admin.storage().bucket();
  
  const collections = [
    'hackathon_registrations',
    'symposium_registrations', 
    'esports_registrations',
    'hackathon_submissions'
  ];
  
  const backupData = {
    projectName: 'AURISTRA 26',
    backupTimestamp: new Date().toISOString(),
    collections: {}
  };
  
  // Fetch all collections
  for (const collectionName of collections) {
    const snapshot = await db.collection(collectionName).get();
    backupData.collections[collectionName] = {
      count: snapshot.size,
      records: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    };
  }
  
  // Calculate totals
  backupData.summary = {
    totalRegistrations: (backupData.collections.hackathon_registrations?.count || 0) +
                        (backupData.collections.symposium_registrations?.count || 0) +
                        (backupData.collections.esports_registrations?.count || 0),
    hackathonCount: backupData.collections.hackathon_registrations?.count || 0,
    symposiumCount: backupData.collections.symposium_registrations?.count || 0,
    esportsCount: backupData.collections.esports_registrations?.count || 0,
    submissionsCount: backupData.collections.hackathon_submissions?.count || 0
  };
  
  return backupData;
}

// Scheduled Function - Automatic daily backup to Cloud Storage (runs at 2 AM IST)
exports.dailyCloudBackup = functions.pubsub
  .schedule('0 2 * * *')
  .timeZone('Asia/Kolkata')
  .onRun(async (context) => {
    console.log('Starting daily cloud backup...');
    
    try {
      const backupData = await backupAllCollections();
      const bucket = admin.storage().bucket();
      
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `backups/auristra_backup_${timestamp}.json`;
      
      const file = bucket.file(filename);
      await file.save(JSON.stringify(backupData, null, 2), {
        contentType: 'application/json',
        metadata: {
          metadata: {
            type: 'auristra-backup',
            createdAt: new Date().toISOString()
          }
        }
      });
      
      console.log(`✅ Cloud backup saved: ${filename}`);
      console.log(`   Total records: ${backupData.summary.totalRegistrations}`);
      
      return null;
    } catch (error) {
      console.error('Cloud backup failed:', error);
      return null;
    }
  });

// HTTP Function - Manual backup trigger
exports.triggerBackup = functions.https.onRequest(async (req, res) => {
  // Add simple password protection
  const password = req.query.password;
  if (password !== 'auristratu26') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  
  try {
    const backupData = await backupAllCollections();
    const bucket = admin.storage().bucket();
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `backups/manual/auristra_backup_${timestamp}.json`;
    
    const file = bucket.file(filename);
    await file.save(JSON.stringify(backupData, null, 2), {
      contentType: 'application/json'
    });
    
    res.json({
      status: 'success',
      message: 'Backup completed successfully',
      filename: filename,
      summary: backupData.summary,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// HTTP Function - List all backups
exports.listBackups = functions.https.onRequest(async (req, res) => {
  const password = req.query.password;
  if (password !== 'auristratu26') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  
  try {
    const bucket = admin.storage().bucket();
    const [files] = await bucket.getFiles({ prefix: 'backups/' });
    
    const backups = files.map(file => ({
      name: file.name,
      created: file.metadata.timeCreated
    }));
    
    res.json({ backups });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Firestore Trigger - Auto-backup on new registration (real-time)
exports.backupOnNewRegistration = functions.firestore
  .document('hackathon_registrations/{docId}')
  .onCreate(async (snap, context) => {
    console.log('New hackathon registration detected, adding to backup...');
    // Real-time backup is handled by scheduled daily backup
    return null;
  });

exports.backupOnNewSymposium = functions.firestore
  .document('symposium_registrations/{docId}')
  .onCreate(async (snap, context) => {
    console.log('New symposium registration detected');
    return null;
  });

exports.backupOnNewEsports = functions.firestore
  .document('esports_registrations/{docId}')
  .onCreate(async (snap, context) => {
    console.log('New esports registration detected');
    return null;
  });
