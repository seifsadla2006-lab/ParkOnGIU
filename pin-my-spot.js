
/*
  ParkOnGIU - Pin My Spot
  Owner: Seif Samir
  Student ID: 19002410
*/

// Shared key for the active parking session
const SESSION_KEY = "parkongiu_active_session";

// Page elements
const map = document.getElementById("pinMap");
const mapImage = document.getElementById("pinMapImage");

const previewPin = document.getElementById("previewPin");
const savedPin = document.getElementById("savedPin");

const confirmButton = document.getElementById("confirmPin");
const cancelButton = document.getElementById("cancelPin");

const message = document.getElementById("pinMessage");

const activeDetails = document.getElementById("activeDetails");
const checkInDetails = document.getElementById("checkInDetails");

// Currently selected location
let selectedLocation = null;

// Read an existing parking session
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

// Position a pin using percentage coordinates
function positionPin(pin, location) {
  pin.style.left = location.x + "%";
  pin.style.top = location.y + "%";
}

// Show the current saved parking session
function displayActiveSession() {
  const session = getActiveSession();

  if (!session) {
    savedPin.hidden = true;
    activeDetails.hidden = true;
    return;
  }

  positionPin(savedPin, session);
  savedPin.hidden = false;

  previewPin.hidden = true;
  confirmButton.disabled = true;
  selectedLocation = null;

  const checkInTime = new Date(
    session.checkInTime
  ).toLocaleString();

  checkInDetails.textContent =
    "Checked in: " + checkInTime;

  activeDetails.hidden = false;

  message.textContent =
    "You already have an active parking session. " +
    "End your current session first.";
}

// Select any location on the map
map.addEventListener("click", function(event) {

  // Prevent checking in twice
  if (getActiveSession()) {
    message.textContent =
      "End your current session first.";
    return;
  }

  const rect = mapImage.getBoundingClientRect();

  if (rect.width === 0 || rect.height === 0) {
    message.textContent = "Map image is not ready.";
    return;
  }

  // Convert the selected position to percentages
  const x = (
    (event.clientX - rect.left) / rect.width
  ) * 100;

  const y = (
    (event.clientY - rect.top) / rect.height
  ) * 100;

  // Keep the selected position inside the map
  selectedLocation = {
    x: Math.max(0, Math.min(100, x)),
    y: Math.max(0, Math.min(100, y))
  };

  // Display or move the preview pin
  positionPin(previewPin, selectedLocation);
  previewPin.hidden = false;

  confirmButton.disabled = false;

  message.textContent =
    "Location selected! Tap somewhere else " +
    "to move the pin, or press Confirm Check-in.";
});

// Confirm the parking location
confirmButton.addEventListener("click", function() {

  if (getActiveSession()) {
    displayActiveSession();
    return;
  }

  if (!selectedLocation) {
    message.textContent =
      "Choose where you parked.";
    return;
  }

  // Create a parking session
  const session = {
    id: Date.now().toString(),
    x: selectedLocation.x,
    y: selectedLocation.y,
    checkInTime: new Date().toISOString(),
    status: "occupied",
    leavingSoon: false
  };

  // Save the session in the browser
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(session)
    );
  } catch (error) {
    message.textContent =
      "Unable to save your parking session.";
    return;
  }

  previewPin.hidden = true;
  selectedLocation = null;

  displayActiveSession();

  message.textContent =
    "Check-in successful! Your parking " +
    "location has been saved.";
});

// Cancel an unsaved selection
cancelButton.addEventListener("click", function() {

  if (getActiveSession()) {
    message.textContent =
      "Your parking session is already saved. " +
      "Use Free Up My Spot when you leave.";
    return;
  }

  selectedLocation = null;
  previewPin.hidden = true;
  confirmButton.disabled = true;

  message.textContent =
    "Selection cancelled. Tap the map " +
    "to choose another location.";
});

// Load the saved location when the page opens
displayActiveSession();

if (!getActiveSession()) {
  message.textContent =
    "Map ready! Tap anywhere on the image to select.";
}
