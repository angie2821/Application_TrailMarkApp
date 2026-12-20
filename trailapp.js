// State
let hikes = JSON.parse(localStorage.getItem('trailmark_hikes')) || [];
let isEditing = false;
let hikeToDeleteId = null; 
let currentPhotoBase64 = "";

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    renderLog();
    populateFilters();
});

// Navigation
function openForm() {
    document.getElementById('main-view').classList.remove('active');
    document.getElementById('form-view').classList.add('active');
    document.getElementById('hike-form').reset();
    document.getElementById('edit-id').value = '';
    document.getElementById('form-title').textContent = 'Log a New Hike';
    document.getElementById('date').valueAsDate = new Date();
    isEditing = false;
    currentPhotoBase64 = "";
    document.getElementById('photo-preview-container').classList.add('hidden');
    
    document.querySelector('.ui-section').scrollIntoView({ behavior: 'smooth' });
}

function closeForm() {
    document.getElementById('form-view').classList.remove('active');
    document.getElementById('main-view').classList.add('active');
}

// Photo Handling
function previewPhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 400;
            const scaleSize = MAX_WIDTH / img.width;
            canvas.width = MAX_WIDTH;
            canvas.height = img.height * scaleSize;
            
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            
            currentPhotoBase64 = canvas.toDataURL('image/jpeg', 0.7);
            document.getElementById('photo-preview').src = currentPhotoBase64;
            document.getElementById('photo-preview-container').classList.remove('hidden');
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function removePhoto() {
    currentPhotoBase64 = "";
    document.getElementById('photo').value = '';
    document.getElementById('photo-preview-container').classList.add('hidden');
}

// Add / Edit Submit
function handleFormSubmit(e) {
    e.preventDefault();
    
    const id = document.getElementById('edit-id').value;
    const name = document.getElementById('trail-name').value.trim();
    const distance = parseFloat(document.getElementById('distance').value);
    const date = document.getElementById('date').value;
    const note = document.getElementById('note').value.trim();

    if (isEditing) {
        const index = hikes.findIndex(h => h.id === id);
        if (index !== -1) {
            hikes[index] = { id, name, distance, date, note, photo: currentPhotoBase64 };
        }
    } else {
        const newHike = { id: Date.now().toString(), name, distance, date, note, photo: currentPhotoBase64 };
        hikes.push(newHike);
    }

    saveData();
    renderLog(); 
    populateFilters();
    closeForm();
}

// Edit
function editHike(id) {
    const hike = hikes.find(h => h.id === id);
    if (!hike) return;

    document.getElementById('edit-id').value = hike.id;
    document.getElementById('trail-name').value = hike.name;
    document.getElementById('distance').value = hike.distance;
    document.getElementById('date').value = hike.date;
    document.getElementById('note').value = hike.note;

    currentPhotoBase64 = hike.photo || "";
    if (currentPhotoBase64) {
        document.getElementById('photo-preview').src = currentPhotoBase64;
        document.getElementById('photo-preview-container').classList.remove('hidden');
    } else {
        document.getElementById('photo-preview-container').classList.add('hidden');
    }

    document.getElementById('form-title').textContent = 'Edit Hike';
    isEditing = true;

    document.getElementById('main-view').classList.remove('active');
    document.getElementById('form-view').classList.add('active');
}

// Delete
function deleteHike(id) {
    hikeToDeleteId = id;
    document.getElementById('delete-modal').classList.add('active');
}

function closeDeleteModal() {
    hikeToDeleteId = null;
    document.getElementById('delete-modal').classList.remove('active');
}

function confirmDelete() {
    if (hikeToDeleteId) {
        hikes = hikes.filter(h => h.id !== hikeToDeleteId);
        saveData();
        renderLog(); 
        populateFilters();
    }
    closeDeleteModal();
}

// Filtering Logic
function populateFilters() {
    const yearSelect = document.getElementById('filter-year');
    const monthSelect = document.getElementById('filter-month');
    
    const currentYearVal = yearSelect.value;
    const currentMonthVal = monthSelect.value;
    
    const years = new Set();
    const months = new Set();
    
    hikes.forEach(h => {
        const d = new Date(h.date);
        d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
        years.add(d.getFullYear().toString());
        months.add(d.toLocaleDateString('en-US', { month: 'long' }));
    });

    // Sort Years in Ascending Order
    yearSelect.innerHTML = '<option value="">All Years</option>';
    Array.from(years).sort((a, b) => parseInt(a) - parseInt(b)).forEach(y => {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        yearSelect.appendChild(opt);
    });
    yearSelect.value = currentYearVal;

    // Sort Months in Chronological Order (Jan -> Dec)
    const monthOrder = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    monthSelect.innerHTML = '<option value="">All Months</option>';
    Array.from(months).sort((a, b) => monthOrder.indexOf(a) - monthOrder.indexOf(b)).forEach(m => {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        monthSelect.appendChild(opt);
    });
    monthSelect.value = currentMonthVal;
}

// Render UI
function renderLog() {
    const list = document.getElementById('log-list');
    list.innerHTML = '';

    const filterName = document.getElementById('filter-name').value.toLowerCase();
    const filterYear = document.getElementById('filter-year').value;
    const filterMonth = document.getElementById('filter-month').value;

    let filtered = hikes.filter(h => h.name.toLowerCase().includes(filterName));
    
    if (filterYear) {
        filtered = filtered.filter(h => {
            const d = new Date(h.date);
            d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
            return d.getFullYear().toString() === filterYear;
        });
    }

    if (filterMonth) {
        filtered = filtered.filter(h => {
            const d = new Date(h.date);
            d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
            return d.toLocaleDateString('en-US', { month: 'long' }) === filterMonth;
        });
    }

    // Log still sorts newest first for viewing
    const sorted = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date));

    if (sorted.length === 0) {
        list.innerHTML = '<p style="font-style: italic; opacity: 0.7; font-family: sans-serif; text-align: center; padding: 20px;">No hikes found.</p>';
    } else {
        sorted.forEach(hike => {
            const d = new Date(hike.date);
            d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
            const formattedDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

            const card = document.createElement('div');
            card.className = 'hike-card';
            
            let photoHtml = hike.photo ? `<img src="${hike.photo}" class="hike-photo" alt="Hike photo">` : '';

            card.innerHTML = `
                ${photoHtml}
                <div class="hike-content">
                    <div class="hike-info">
                        <h3>${hike.name}</h3>
                        <p>${formattedDate}</p>
                        ${hike.note ? `<span class="hike-note">"${hike.note}"</span>` : ''}
                    </div>
                    <div class="card-actions">
                        <button class="btn-icon" onclick="editHike('${hike.id}')">Edit</button>
                        <button class="btn-icon" onclick="deleteHike('${hike.id}')">Delete</button>
                    </div>
                </div>
                <div class="hike-distance">${hike.distance} mi</div>
            `;
            list.appendChild(card);
        });
    }

    updateStats(filtered);
}

// Update Stats & Personal Best
function updateStats(dataToProcess) {
    const totalHikes = dataToProcess.length;
    const totalMiles = dataToProcess.reduce((sum, h) => sum + h.distance, 0);
    const uniqueTrails = new Set(dataToProcess.map(h => h.name.toLowerCase())).size;
    
    let personalBest = 0;
    let pbTrailName = "";
    if (dataToProcess.length > 0) {
        const maxHike = dataToProcess.reduce((prev, current) => (prev.distance > current.distance) ? prev : current);
        personalBest = maxHike.distance;
        pbTrailName = maxHike.name;
    }

    document.getElementById('stat-total-hikes').textContent = totalHikes;
    document.getElementById('stat-total-miles').textContent = totalMiles.toFixed(1);
    document.getElementById('stat-unique-trails').textContent = uniqueTrails;
    document.getElementById('stat-personal-best').textContent = personalBest.toFixed(1);

    const pbBanner = document.getElementById('personal-best-banner');
    if (personalBest > 0) {
        pbBanner.classList.remove('hidden');
        document.getElementById('pb-value').textContent = `${personalBest.toFixed(1)} miles`;
        document.getElementById('pb-trail').textContent = `at ${pbTrailName}`;
    } else {
        pbBanner.classList.add('hidden');
    }

    renderMonthlySummary(dataToProcess);
}

// Monthly Summary Chart
function renderMonthlySummary(dataToProcess) {
    const container = document.getElementById('monthly-bars');
    container.innerHTML = '';

    if (dataToProcess.length === 0) {
        container.innerHTML = '<p style="font-family: sans-serif; color: var(--text-muted);">No data for this selection.</p>';
        return;
    }

    const monthlyData = {};
    dataToProcess.forEach(hike => {
        const d = new Date(hike.date);
        d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
        const monthYear = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        if (!monthlyData[monthYear]) monthlyData[monthYear] = 0;
        monthlyData[monthYear] += hike.distance;
    });

    // Ensure months on the chart are sorted chronologically (Ascending)
    const sortedMonths = Object.keys(monthlyData).sort((a, b) => new Date(a) - new Date(b));
    const maxMiles = Math.max(...Object.values(monthlyData));

    sortedMonths.forEach(month => {
        const miles = monthlyData[month];
        const heightPercent = (miles / maxMiles) * 100;

        const barWrapper = document.createElement('div');
        barWrapper.className = 'bar-wrapper';
        barWrapper.innerHTML = `
            <span class="bar-value">${miles.toFixed(1)}</span>
            <div class="bar" style="height: ${heightPercent}%"></div>
            <span class="bar-label">${month}</span>
        `;
        container.appendChild(barWrapper);
    });
}

function saveData() {
    try {
        localStorage.setItem('trailmark_hikes', JSON.stringify(hikes));
    } catch (e) {
        alert("Storage limit reached! Try using smaller photos.");
    }
}