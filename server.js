const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// ... (Rest of your helpers and routes are above) ...

// Middleware
app.use(cors());
app.use(express.json());

// Serve the frontend site dynamically!
app.use(express.static(path.join(__dirname, '../frontend')));

const dbPath = path.resolve(__dirname, 'parking.json');
const historyPath = path.resolve(__dirname, 'history.json');

// Initialize JSON databases if they don't exist
if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify([]));
}
if (!fs.existsSync(historyPath)) {
    fs.writeFileSync(historyPath, JSON.stringify([]));
}

// Helpers for active vehicles
function getVehicles() {
    const data = fs.readFileSync(dbPath, 'utf8');
    try { return JSON.parse(data); } catch { return []; }
}
function saveVehicles(vehicles) {
    fs.writeFileSync(dbPath, JSON.stringify(vehicles, null, 2));
}

// Helpers for history ledger
function getHistory() {
    const data = fs.readFileSync(historyPath, 'utf8');
    try { return JSON.parse(data); } catch { return []; }
}
function saveHistory(history) {
    fs.writeFileSync(historyPath, JSON.stringify(history, null, 2));
}

// Routes

// 1. Get all parked vehicles
app.get('/api/vehicles', (req, res) => {
    try {
        const vehicles = getVehicles();
        // Sort by arrivalTime descending
        vehicles.sort((a, b) => new Date(b.arrivalTime) - new Date(a.arrivalTime));
        res.json({ message: 'success', data: vehicles });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 2. Park a new vehicle
app.post('/api/vehicles', (req, res) => {
    const { number, type, ownerName, phone } = req.body;
    
    if (!number || !type) {
        return res.status(400).json({ error: 'Please provide both vehicle number and type.' });
    }

    try {
        const vehicles = getVehicles();
        
        if (vehicles.length >= 50) {
            return res.status(400).json({ error: 'Parking is full! Maximum capacity of 50 vehicles reached.' });
        }

        // Check for duplicates
        const existingVehicle = vehicles.find(v => v.number.toLowerCase() === number.toLowerCase());
        if (existingVehicle) {
            return res.status(400).json({ error: 'Duplicate! A vehicle with this registration number is already parked.' });
        }
        
        // Find max ID
        const maxId = vehicles.reduce((max, v) => (v.id > max ? v.id : max), 0);
        
        const newVehicle = {
            id: maxId + 1,
            number,
            type,
            ownerName: ownerName || 'Unknown',
            phone: phone || 'N/A',
            arrivalTime: new Date().toISOString()
        };
        
        vehicles.push(newVehicle);
        saveVehicles(vehicles);
        
        res.json({ message: 'success', data: newVehicle });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 3. Remove a parked vehicle (and append to History)
app.delete('/api/vehicles/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const cost = req.query.cost || 0; // Get exact cost from frontend
    
    try {
        let vehicles = getVehicles();
        const initialLength = vehicles.length;
        
        // Find the specific vehicle before deletion
        const vehicleToCheckout = vehicles.find(v => v.id === id);
        if (!vehicleToCheckout) {
            return res.status(404).json({ error: 'Vehicle not found' });
        }
        
        // Remove from active list
        vehicles = vehicles.filter(v => v.id !== id);
        saveVehicles(vehicles);

        // Save to History Ledger
        const history = getHistory();
        history.push({
            ...vehicleToCheckout,
            checkoutTime: new Date().toISOString(),
            totalPaid: cost
        });
        saveHistory(history);

        res.json({ message: 'deleted', changes: initialLength - vehicles.length });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 4. Get all Historical records
app.get('/api/history', (req, res) => {
    try {
        const history = getHistory();
        // Sort by checkoutTime descending
        history.sort((a, b) => new Date(b.checkoutTime) - new Date(a.checkoutTime));
        res.json({ message: 'success', data: history });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
