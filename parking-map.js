
/* ParkOnGIU - Interactive Parking Map */

const map = document.getElementById("parkingMap");
const previewPin = document.getElementById("previewPin");
const pinsLayer = document.getElementById("pinsLayer");

const confirmButton =
  document.getElementById("confirmParking");

const cancelButton =
  document.getElementById("cancelSelection");

const filter =
  document.getElementById("openingsOnly");

const message =
  document.getElementById("mapMessage");

const SESSION_KEY = "parkongiu_active_session";

let selectedPosition = null;

// Read the student's saved parking session
function getActiveSession() {
  const saved = localStorage.getItem(SESSION_KEY);

  if (!saved) {
    return null;
  }

  try {
    return JSON.parse(saved);
  } catch (error) {
    return null;
  }
}

// Place an element at map coordinates
function positionPin(element, position) {
  element.style.left = position.x + "%";
  element.style.top = position.y + "%";
}

// Display the saved parking pin
function renderPins() {
  pinsLayer.innerHTML = "";

  const session = getActiveSession();

  if (!session || filter.checked) {
    if (filter.checked) {
      message.textContent =
        "No recent openings reported.";
    }
    return;
  }

  const pin = document.createElement("button");

  pin.type = "button";
  pin.className = "saved-parking-pin";
  pin.textContent = "●";
  pin.setAttribute(
    "aria-label",
    "Your occupied parking spot"
  );

  positionPin(pin, session);

  pin.addEventListener("click", function(event) {
    event.stopPropagation();

    const time = new Date(
      session.checkInTime
    ).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });

    message.textContent =
      "Your car is parked here. Check-in: " + time;
  });

  pinsLayer.appendChild(pin);
}

// Tap anywhere on the map
map.addEventListener("click", function(event) {
  if (event.target.closest("button")) {
    return;
  }

  if (filter.checked) {
    message.textContent =
      "Turn off Show openings only to select a spot.";
    return;
  }

  if (getActiveSession()) {
    message.textContent =
      "End your current session first.";
    return;
  }

  const rect = map.getBoundingClientRect();

  const x = (
    (event.clientX - rect.left) / rect.width
  ) * 100;

  const y = (
    (event.clientY - rect.top) / rect.height
  ) * 100;

  selectedPosition = {
    x: Math.max(0, Math.min(100, x)),
    y: Math.max(0, Math.min(100, y))
  };

  positionPin(previewPin, selectedPosition);

  previewPin.hidden = false;
  confirmButton.disabled = false;

  message.textContent =
    "Location selected. Tap again to move " +
    "your pin, or confirm your check-in.";
});

// Confirm parking location
confirmButton.addEventListener("click", function() {
  if (getActiveSession()) {
    message.textContent =
      "End your current session first.";
    return;
  }

  if (!selectedPosition) {
    message.textContent =
      "Choose where you parked.";
    return;
  }

  const session = {
    id: Date.now().toString(),
    x: selectedPosition.x,
    y: selectedPosition.y,
    checkInTime: new Date().toISOString(),
    status: "occupied"
  };

  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify(session)
  );

  selectedPosition = null;
  previewPin.hidden = true;
  confirmButton.disabled = true;

  renderPins();

  message.textContent =
    "Check-in successful! Your parking " +
    "location has been saved.";
});

// Cancel the selected position
cancelButton.addEventListener("click", function() {
  selectedPosition = null;
  previewPin.hidden = true;
  confirmButton.disabled = true;

  message.textContent =
    "Selection cancelled. Tap the map " +
    "to choose another location.";
});

// Filter for recently freed spots
filter.addEventListener("change", function() {
  selectedPosition = null;
  previewPin.hidden = true;
  confirmButton.disabled = true;

  if (!filter.checked) {
    message.textContent =
      "Tap the map to choose where you parked.";
  }

  renderPins();
});

// Initial display
renderPins();
