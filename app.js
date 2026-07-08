const SERVICES = [
  { id: 'haircut', name: "Haircut & Style", price: 45, duration: 45, emoji: '✂️', desc: 'Precision cut finished with a blowout style.' },
  { id: 'color', name: 'Full Color', price: 95, duration: 90, emoji: '🎨', desc: 'Single-process color from root to tip.' },
  { id: 'highlights', name: 'Highlights', price: 120, duration: 120, emoji: '✨', desc: 'Partial or full foil highlights.' },
  { id: 'blowout', name: 'Blowout', price: 35, duration: 30, emoji: '💨', desc: 'Wash and professional blow-dry styling.' },
  { id: 'treatment', name: 'Deep Conditioning', price: 40, duration: 30, emoji: '💆', desc: 'Restorative treatment for damaged hair.' },
  { id: 'updo', name: 'Special Occasion Updo', price: 75, duration: 60, emoji: '👰', desc: 'Elegant styling for weddings and events.' },
];

const STYLISTS = [
  { id: 'ava', name: 'Ava Martinez', emoji: '💇‍♀️', desc: 'Master colorist, 12 years experience.' },
  { id: 'noah', name: 'Noah Kim', emoji: '💇‍♂️', desc: 'Precision cuts and modern fades.' },
  { id: 'sofia', name: 'Sofia Rossi', emoji: '🌸', desc: 'Bridal and event styling specialist.' },
  { id: 'liam', name: 'Liam Chen', emoji: '⭐', desc: 'Texture expert: curls, waves, and perms.' },
];

const OPEN_HOUR = 9;
const CLOSE_HOUR = 18;
const STORAGE_KEY = 'salon-appointments';

function loadAppointments() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveAppointments(appointments) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
}

function formatTime(hour, minute) {
  const h12 = ((hour + 11) % 12) + 1;
  const ampm = hour < 12 ? 'AM' : 'PM';
  return `${h12}:${String(minute).padStart(2, '0')} ${ampm}`;
}

function generateSlots() {
  const slots = [];
  for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) {
    slots.push({ hour: h, minute: 0 });
    slots.push({ hour: h, minute: 30 });
  }
  return slots;
}

function renderServices() {
  const container = document.getElementById('serviceCards');
  container.innerHTML = SERVICES.map(s => `
    <div class="card">
      <div class="emoji">${s.emoji}</div>
      <h3>${s.name}</h3>
      <p class="price">$${s.price} · ${s.duration} min</p>
      <p class="desc">${s.desc}</p>
    </div>
  `).join('');
}

function renderStylists() {
  const container = document.getElementById('stylistCards');
  container.innerHTML = STYLISTS.map(s => `
    <div class="card">
      <div class="emoji">${s.emoji}</div>
      <h3>${s.name}</h3>
      <p class="desc">${s.desc}</p>
    </div>
  `).join('');
}

function populateSelects() {
  const serviceSel = document.getElementById('service');
  serviceSel.innerHTML = SERVICES.map(s =>
    `<option value="${s.id}">${s.name} — $${s.price}</option>`
  ).join('');

  const stylistSel = document.getElementById('stylist');
  stylistSel.innerHTML = STYLISTS.map(s =>
    `<option value="${s.id}">${s.name}</option>`
  ).join('');
}

let selectedTime = null;

function renderTimeSlots() {
  const date = document.getElementById('date').value;
  const stylist = document.getElementById('stylist').value;
  const container = document.getElementById('timeSlots');
  selectedTime = null;

  if (!date) {
    container.innerHTML = '<p class="hint">Select a date to see available times.</p>';
    return;
  }

  const day = new Date(date + 'T00:00:00').getDay();
  if (day === 0 || day === 1) {
    container.innerHTML = '<p class="hint">We are closed Sundays and Mondays. Please pick another day.</p>';
    return;
  }

  const booked = loadAppointments()
    .filter(a => a.date === date && a.stylist === stylist)
    .map(a => a.time);

  container.innerHTML = generateSlots().map(({ hour, minute }) => {
    const label = formatTime(hour, minute);
    const disabled = booked.includes(label) ? 'disabled' : '';
    return `<button type="button" class="slot" data-time="${label}" ${disabled}>${label}</button>`;
  }).join('');

  container.querySelectorAll('.slot:not(:disabled)').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.slot').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedTime = btn.dataset.time;
    });
  });
}

function renderAppointments() {
  const container = document.getElementById('appointmentList');
  const appointments = loadAppointments().sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time)
  );

  if (appointments.length === 0) {
    container.innerHTML = '<p class="empty">No appointments yet. Book one above!</p>';
    return;
  }

  container.innerHTML = appointments.map(a => {
    const service = SERVICES.find(s => s.id === a.service);
    const stylist = STYLISTS.find(s => s.id === a.stylist);
    return `
      <div class="appointment">
        <div class="info">
          <strong>${service.name} with ${stylist.name}</strong>
          <span>${a.date} at ${a.time} · ${a.name}</span>
        </div>
        <button class="cancel" data-id="${a.id}">Cancel</button>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.cancel').forEach(btn => {
    btn.addEventListener('click', () => {
      saveAppointments(loadAppointments().filter(a => a.id !== btn.dataset.id));
      renderAppointments();
      renderTimeSlots();
    });
  });
}

function showError(message) {
  const el = document.getElementById('formError');
  el.textContent = message;
  el.hidden = !message;
}

function handleSubmit(event) {
  event.preventDefault();
  showError('');

  const date = document.getElementById('date').value;
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const email = document.getElementById('email').value.trim();

  if (!date) return showError('Please select a date.');
  if (!selectedTime) return showError('Please select an available time slot.');
  if (!name || !phone || !email) return showError('Please fill in your name, phone, and email.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('Please enter a valid email address.');

  const appointment = {
    id: String(Date.now()),
    service: document.getElementById('service').value,
    stylist: document.getElementById('stylist').value,
    date,
    time: selectedTime,
    name,
    phone,
    email,
  };

  saveAppointments([...loadAppointments(), appointment]);

  const service = SERVICES.find(s => s.id === appointment.service);
  const stylist = STYLISTS.find(s => s.id === appointment.stylist);
  document.getElementById('confirmationDetails').textContent =
    `${service.name} with ${stylist.name} on ${date} at ${selectedTime}. A confirmation has been sent to ${email}.`;

  document.getElementById('bookingForm').hidden = true;
  document.getElementById('confirmation').hidden = false;
  renderAppointments();
}

function init() {
  renderServices();
  renderStylists();
  populateSelects();
  renderAppointments();

  const dateInput = document.getElementById('date');
  dateInput.min = new Date().toISOString().split('T')[0];
  dateInput.addEventListener('change', renderTimeSlots);
  document.getElementById('stylist').addEventListener('change', renderTimeSlots);
  document.getElementById('bookingForm').addEventListener('submit', handleSubmit);
  document.getElementById('bookAnother').addEventListener('click', () => {
    document.getElementById('bookingForm').reset();
    document.getElementById('timeSlots').innerHTML = '<p class="hint">Select a date to see available times.</p>';
    selectedTime = null;
    document.getElementById('confirmation').hidden = true;
    document.getElementById('bookingForm').hidden = false;
  });
}

init();
