const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// CORS middleware for local development
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }
  next();
});

// Serve static files
app.use(express.static(path.join(__dirname)));

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const alertsFile = path.join(dataDir, 'alerts.json');
const helpFile = path.join(dataDir, 'helpRequests.json');
const contactsFile = path.join(dataDir, 'contacts.json');

// In-memory call state and SSE clients
let calls = readJson(path.join(dataDir, 'calls.json'), []);
const sseClients = new Set();

function broadcastEvent(eventName, payload) {
  const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try { res.write(data); } catch (e) { /* ignore broken clients */ }
  }
}

function readJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify(fallback, null, 2));
      return fallback;
    }
    const raw = fs.readFileSync(file);
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading', file, err);
    return fallback;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// Initialize data files
const initialAlerts = [
  {
    type: 'Flood Warning',
    severity: 'severe',
    location: 'Mumbai Coastal Areas',
    time: '2 hours ago',
    description: 'Heavy rainfall expected to continue for next 24 hours. Water levels rising in low-lying areas.',
    actions: 'Evacuate if in low-lying areas. Move to higher ground. Avoid walking through flood waters.'
  },
  {
    type: 'Earthquake Detected',
    severity: 'moderate',
    location: 'Northern Region',
    time: '5 hours ago',
    description: 'Magnitude 5.3 earthquake detected. Aftershocks possible.',
    actions: 'Drop, cover, and hold on. Stay away from windows. Check for gas leaks after shaking stops.'
  },
  {
    type: 'Cyclone Alert',
    severity: 'moderate',
    location: 'Eastern Coastal Areas',
    time: '1 day ago',
    description: 'Cyclone forming in Bay of Bengal, expected to make landfall in 48 hours.',
    actions: 'Secure outdoor items. Prepare emergency kit. Follow evacuation orders if issued.'
  },
  {
    type: 'Landslide Risk',
    severity: 'low',
    location: 'Himalayan Foothills',
    time: '3 days ago',
    description: 'Heavy rains increasing landslide risk in hilly areas.',
    actions: 'Avoid travel in hilly regions. Be alert for falling debris.'
  }
];

readJson(alertsFile, initialAlerts);
readJson(helpFile, []);
readJson(contactsFile, []);

// API: get alerts
app.get('/api/alerts', (req, res) => {
  const alerts = readJson(alertsFile, initialAlerts);
  res.json(alerts);
});

// API: get help requests (from JSON)
app.get('/api/help', (req, res) => {
  const helps = readJson(helpFile, []);
  res.json(helps);
});

// API: submit help request
app.post('/api/help', (req, res) => {
  const payload = req.body;
  if (!payload || !payload.name || !payload.description) {
    return res.status(400).json({ error: 'Missing required fields (name, description).' });
  }
  const current = readJson(helpFile, []);
  const record = Object.assign({ id: Date.now(), time: new Date().toISOString() }, payload);
  current.push(record);
  writeJson(helpFile, current);
  console.log('Help request received:', record);
  // also create a short-lived call record if this was an emergency (optional)
  // not creating server call unless client explicitly initiates call via /api/call
  res.json({ success: true, id: record.id });
});

// API: create a live call (user clicked call button)
app.post('/api/call', (req, res) => {
  const { number, label, callerName } = req.body || {};
  if (!number) return res.status(400).json({ error: 'Missing number' });
  const call = { id: Date.now(), number, label: label || '', callerName: callerName || 'Unknown', time: new Date().toISOString(), status: 'ringing' };
  calls.push(call);
  // persist calls snapshot (not required but helpful)
  try { writeJson(path.join(dataDir, 'calls.json'), calls); } catch (e) {}
  // notify SSE clients
  broadcastEvent('call', call);
  console.log('Call created', call);
  res.json({ success: true, id: call.id });
});

// API: answer a call
app.post('/api/call/:id/answer', (req, res) => {
  const id = parseInt(req.params.id);
  const idx = calls.findIndex(c => c.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Call not found' });
  calls[idx].status = 'answered';
  calls[idx].answeredAt = new Date().toISOString();
  try { writeJson(path.join(dataDir, 'calls.json'), calls); } catch (e) {}
  broadcastEvent('call-updated', calls[idx]);
  console.log('Call answered', calls[idx]);
  res.json({ success: true });
});

// API: list active calls (for admin initial load)
app.get('/api/calls', (req, res) => {
  res.json(calls.filter(c => c.status !== 'ended'));
});

// SSE endpoint for real-time events
app.get('/api/events', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  });
  res.write(': connected\n\n');
  sseClients.add(res);
  req.on('close', () => { sseClients.delete(res); });
});

// API: edit help request (JSON)
app.put('/api/help/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const { description } = req.body;
  if (!description) return res.status(400).json({ error: 'Missing description' });
  
  let helps = readJson(helpFile, []);
  const index = helps.findIndex(h => h.id === id);
  if (index === -1) return res.status(404).json({ error: 'Not found' });
  
  helps[index].description = description;
  writeJson(helpFile, helps);
  res.json({ success: true });
});

// API: resolve help request (JSON)
app.put('/api/help/:id/resolve', (req, res) => {
  const id = parseInt(req.params.id);
  
  let helps = readJson(helpFile, []);
  const index = helps.findIndex(h => h.id === id);
  if (index === -1) return res.status(404).json({ error: 'Not found' });
  
  helps[index].resolved = true;
  writeJson(helpFile, helps);
  res.json({ success: true });
});

// API: get contacts (from JSON)
app.get('/api/contact', (req, res) => {
  const contacts = readJson(contactsFile, []);
  res.json(contacts);
});

// API: submit contact message
app.post('/api/contact', (req, res) => {
  const payload = req.body;
  if (!payload || !payload.name || !payload.email || !payload.message) {
    return res.status(400).json({ error: 'Missing required fields (name, email, message).' });
  }
  const current = readJson(contactsFile, []);
  const record = Object.assign({ id: Date.now(), time: new Date().toISOString() }, payload);
  current.push(record);
  writeJson(contactsFile, current);
  console.log('Contact message received:', record);
  res.json({ success: true, id: record.id });
});

// Fallback: serve index.html for unmatched GET requests
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

// Error handling
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
