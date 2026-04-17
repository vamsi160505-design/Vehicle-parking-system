const API_URL = '/api/vehicles';
const HISTORY_URL = '/api/history';
let currentVehicles = [];

document.addEventListener('DOMContentLoaded', () => {
    fetchVehicles();

    // Form submission
    const form = document.getElementById('addVehicleForm');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await addVehicle();
    });

    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.addEventListener('input', handleSearch);

    const cancelBtn = document.getElementById('cancelCheckoutBtn');
    if (cancelBtn) cancelBtn.addEventListener('click', closeCheckoutModal);

    const printBtn = document.getElementById('printReceiptBtn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());

    const exportBtn = document.getElementById('exportCsvBtn');
    if (exportBtn) exportBtn.addEventListener('click', exportToCSV);

    // View Tabs Logic
    const liveTabBtn = document.getElementById('liveTabBtn');
    const historyTabBtn = document.getElementById('historyTabBtn');
    
    if (liveTabBtn && historyTabBtn) {
        liveTabBtn.addEventListener('click', () => {
            document.getElementById('liveSection').classList.remove('hidden');
            document.getElementById('historySection').classList.add('hidden');
            liveTabBtn.classList.add('active');
            historyTabBtn.classList.remove('active');
            
            document.querySelector('.add-vehicle-section').classList.remove('hidden');
            document.getElementById('dashboardSection').classList.remove('hidden');
            fetchVehicles();
        });
        
        historyTabBtn.addEventListener('click', () => {
            document.getElementById('liveSection').classList.add('hidden');
            document.getElementById('historySection').classList.remove('hidden');
            liveTabBtn.classList.remove('active');
            historyTabBtn.classList.add('active');
            
            document.querySelector('.add-vehicle-section').classList.add('hidden');
            document.getElementById('dashboardSection').classList.add('hidden');
            fetchHistory();
        });
    }
});

async function fetchVehicles() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();
        
        if (data.message === 'success') {
            renderTable(data.data);
        } else {
            console.error('Failed to fetch vehicles:', data.error);
            showFallback();
        }
    } catch (error) {
        console.error('Error fetching data:', error);
        showFallback();
    }
}

async function fetchHistory() {
    try {
        const response = await fetch(HISTORY_URL);
        const data = await response.json();
        if (data.message === 'success') {
            renderHistoryTable(data.data);
        }
    } catch (error) {
        console.error('Error fetching history:', error);
    }
}

async function addVehicle() {
    const numberInput = document.getElementById('vehicleNumber');
    const typeInput = document.getElementById('vehicleType');
    const ownerInput = document.getElementById('ownerName');
    const phoneInput = document.getElementById('ownerPhone');
    
    const btnText = document.querySelector('.btn-text');
    const loader = document.querySelector('.loader');
    
    btnText.classList.add('hidden');
    loader.classList.remove('hidden');

    const newVehicle = {
        number: numberInput.value.trim(),
        type: typeInput.value,
        ownerName: ownerInput.value.trim(),
        phone: phoneInput.value.trim()
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newVehicle)
        });

        const data = await response.json();

        if (data.message === 'success') {
            numberInput.value = '';
            typeInput.value = 'Car';
            ownerInput.value = '';
            phoneInput.value = '';
            fetchVehicles();
        } else {
            alert('Error adding vehicle: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error adding vehicle:', error);
        alert('Server unreachable. Is the backend running?');
    } finally {
        btnText.classList.remove('hidden');
        loader.classList.add('hidden');
    }
}

function handleSearch(e) {
    const term = e.target.value.toLowerCase();
    const rows = document.querySelectorAll('#parkingTableBody tr:not(#emptyState)');
    
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(term) ? '' : 'none';
    });
}

function initiateCheckout(id) {
    const vehicle = currentVehicles.find(v => v.id === id);
    if (!vehicle) return;
    
    const now = new Date();
    const arrival = new Date(vehicle.arrivalTime);
    const diffMs = Math.max(0, now - arrival);
    const diffHrs = diffMs / (1000 * 60 * 60);

    let timeStr = '';
    const h = Math.floor(diffHrs);
    const m = Math.floor((diffHrs - h) * 60);
    if (h > 0) timeStr += `${h}h `;
    timeStr += `${m}m`;
    if (h === 0 && m === 0) timeStr = 'Just now';

    // Dynamic Pricing Engine
    let baseFee = 50.00;
    let hourlyRate = 20.00;
    
    const vType = vehicle.type.toLowerCase();
    if (vType === 'bike') {
        baseFee = 20.00;
        hourlyRate = 10.00;
    } else if (vType === 'truck') {
        baseFee = 100.00;
        hourlyRate = 50.00;
    }

    const cost = baseFee + (diffHrs * hourlyRate);

    // Populate Modal
    document.getElementById('receiptVehicle').textContent = vehicle.number;
    document.getElementById('receiptOwner').textContent = vehicle.ownerName || 'Unknown';
    document.getElementById('receiptTime').textContent = timeStr;
    document.getElementById('receiptCost').textContent = `₹${cost.toFixed(2)}`;

    const confirmBtn = document.getElementById('confirmCheckoutBtn');
    confirmBtn.onclick = async () => {
        confirmBtn.disabled = true;
        await removeVehicle(id, cost);
        closeCheckoutModal();
        confirmBtn.disabled = false;
    };

    document.getElementById('checkoutModal').classList.remove('hidden');
}

function closeCheckoutModal() {
    document.getElementById('checkoutModal').classList.add('hidden');
}

async function removeVehicle(id, cost) {
    try {
        const response = await fetch(`${API_URL}/${id}?cost=${cost.toFixed(2)}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.message === 'deleted') {
            fetchVehicles(); // Refresh active UI
        } else {
            alert('Error removing vehicle.');
        }
    } catch (error) {
        console.error('Error removing vehicle:', error);
    }
}

function exportToCSV() {
    if (currentVehicles.length === 0) {
        alert('No data to export!');
        return;
    }
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ID,Registration Number,Vehicle Type,Owner Name,Phone Number,Arrival Time\n";
    
    currentVehicles.forEach(v => {
        let row = [
            v.id,
            `"${v.number}"`,
            `"${v.type}"`,
            `"${v.ownerName || 'Unknown'}"`,
            `"${v.phone || 'N/A'}"`,
            `"${v.arrivalTime}"`
        ];
        csvContent += row.join(",") + "\n";
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `parking_live_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function renderTable(vehicles) {
    currentVehicles = vehicles;
    
    const tbody = document.getElementById('parkingTableBody');
    const totalCount = document.getElementById('totalCount');
    const fullBanner = document.getElementById('fullBanner');
    const parkBtn = document.getElementById('parkBtn');
    
    const dashAvailable = document.getElementById('dashAvailable');
    const dashCars = document.getElementById('dashCars');
    const dashBikes = document.getElementById('dashBikes');
    const dashTrucks = document.getElementById('dashTrucks');

    tbody.innerHTML = '';
    
    if (totalCount) totalCount.textContent = vehicles.length;
    
    if (dashAvailable) dashAvailable.textContent = 50 - vehicles.length;
    if (dashCars) dashCars.textContent = vehicles.filter(v => v.type.toLowerCase() === 'car').length;
    if (dashBikes) dashBikes.textContent = vehicles.filter(v => v.type.toLowerCase() === 'bike').length;
    if (dashTrucks) dashTrucks.textContent = vehicles.filter(v => v.type.toLowerCase() === 'truck').length;

    if (vehicles.length >= 50 && parkBtn) {
        if(fullBanner) fullBanner.classList.remove('hidden');
        parkBtn.disabled = true;
    } else if (parkBtn) {
        if(fullBanner) fullBanner.classList.add('hidden');
        parkBtn.disabled = false;
    }

    if (vehicles.length === 0) {
        tbody.innerHTML = `<tr class="empty-row" id="emptyState"><td colspan="6">No vehicles parked currently.</td></tr>`;
        return;
    }

    vehicles.forEach(v => {
        const tr = document.createElement('tr');
        
        let dateStr = v.arrivalTime;
        if(dateStr && dateStr.includes('T')) {
            const dateObj = new Date(dateStr);
            dateStr = dateObj.toLocaleString();
        }

        tr.innerHTML = `
            <td><strong>${v.number}</strong></td>
            <td><span class="type-badge type-${v.type.toLowerCase()}">${v.type}</span></td>
            <td>${v.ownerName || 'Unknown'}</td>
            <td>${v.phone || 'N/A'}</td>
            <td>${dateStr}</td>
            <td>
                <button class="btn-delete" onclick="initiateCheckout(${v.id})">Checkout</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
    
    const searchInput = document.getElementById('searchInput');
    if(searchInput && searchInput.value) searchInput.dispatchEvent(new Event('input'));
}

function renderHistoryTable(history) {
    const tbody = document.getElementById('historyTableBody');
    tbody.innerHTML = '';
    
    if (history.length === 0) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="6">No history records found yet. Check out a vehicle to see it here!</td></tr>`;
        return;
    }

    history.forEach(v => {
        const tr = document.createElement('tr');
        
        let arrivalStr = v.arrivalTime ? new Date(v.arrivalTime).toLocaleString() : 'N/A';
        let checkoutStr = v.checkoutTime ? new Date(v.checkoutTime).toLocaleString() : 'N/A';

        tr.innerHTML = `
            <td><strong>${v.number}</strong></td>
            <td><span class="type-badge type-${v.type.toLowerCase()}">${v.type}</span></td>
            <td>${v.ownerName || 'Unknown'}</td>
            <td>${arrivalStr}</td>
            <td>${checkoutStr}</td>
            <td><strong style="color:var(--accent)">₹${parseFloat(v.totalPaid || 0).toFixed(2)}</strong></td>
        `;
        tbody.appendChild(tr);
    });
}

function showFallback() {
    const tbody = document.getElementById('parkingTableBody');
    if (tbody) {
        tbody.innerHTML = `
            <tr class="empty-row" id="emptyState">
                <td colspan="6" style="color: var(--danger)">
                    Backend server not responding.<br>
                    Please ensure 'node server.js' is running in the backend directory.
                </td>
            </tr>
        `;
    }
    const totalCount = document.getElementById('totalCount');
    if (totalCount) totalCount.textContent = 'Error';
}
