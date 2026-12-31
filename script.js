
// =====================================
// ATOZ ATTENDANCE SYSTEM
// Employee + Face + GPS + Attendance
// Demo storage: Browser localStorage
// =====================================

const EMPLOYEE_KEY = "atoz_employees";
const FACE_KEY = "atoz_face_templates";
const ATTENDANCE_KEY = "atoz_attendance";

const MODEL_URL =
  "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/";

let employees = JSON.parse(localStorage.getItem(EMPLOYEE_KEY) || "[]");
let cameraStream = null;
let modelsReady = false;

const $ = id => document.getElementById(id);

const employeeForm = $("employeeForm");
const employeeTable = $("employeeTable");
const faceEmployee = $("faceEmployee");
const camera = $("faceCamera");
const faceMessage = $("faceMessage");
const modelStatus = $("modelStatus");

// ---------- STORAGE ----------

function getFaces() {
  return JSON.parse(localStorage.getItem(FACE_KEY) || "{}");
}

function getRecords() {
  return JSON.parse(localStorage.getItem(ATTENDANCE_KEY) || "[]");
}

function saveEmployees() {
  localStorage.setItem(EMPLOYEE_KEY, JSON.stringify(employees));
}

function showMessage(element, text) {
  element.textContent = text;
}

// ---------- EMPLOYEE REGISTRATION ----------

function addEmployee(event) {
  event.preventDefault();

  const employee = {
    code: $("employeeCode").value.trim().toUpperCase(),
    name: $("employeeName").value.trim(),
    father: $("fatherName").value.trim(),
    designation: $("designation").value.trim(),
    site: $("siteName").value.trim(),
    mobile: $("mobile").value.trim()
  };

  if (employees.some(emp => emp.code === employee.code)) {
    showMessage($("employeeMessage"), "Employee Code already exists.");
    return;
  }

  if (employees.length >= 50) {
    showMessage($("employeeMessage"), "Maximum 50 employees allowed.");
    return;
  }

  employees.push(employee);
  saveEmployees();

  employeeForm.reset();
  showMessage($("employeeMessage"), "Employee saved successfully.");

  renderEmployees();
}

employeeForm.addEventListener("submit", addEmployee);

// ---------- EMPLOYEE LIST ----------

function renderEmployees() {
  const term = $("searchEmployee").value.toLowerCase();

  employeeTable.innerHTML = "";
  faceEmployee.innerHTML = '<option value="">Select Employee</option>';

  employees.forEach(emp => {
    const option = document.createElement("option");
    option.value = emp.code;
    option.textContent = emp.code + " - " + emp.name;
    faceEmployee.appendChild(option);

    const matches = [
      emp.code, emp.name, emp.site, emp.designation
    ].some(value => value.toLowerCase().includes(term));

    if (!matches) return;

    const row = document.createElement("tr");

    [emp.code, emp.name, emp.designation, emp.site].forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = value || "-";
      row.appendChild(cell);
    });

    const actionCell = document.createElement("td");
    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => {
      if (!confirm("Delete this employee and their saved face template?")) {
        return;
      }

      employees = employees.filter(item => item.code !== emp.code);
      saveEmployees();

      const faces = getFaces();
      delete faces[emp.code];
      localStorage.setItem(FACE_KEY, JSON.stringify(faces));

      renderEmployees();
      renderAttendance();

      showMessage($("employeeMessage"), "Employee deleted.");
    });

    actionCell.appendChild(deleteButton);
    row.appendChild(actionCell);
    employeeTable.appendChild(row);
  });

  $("totalEmployees").textContent = employees.length;
}

$("searchEmployee").addEventListener("input", renderEmployees);

// ---------- FACE MODEL LOADING ----------

async function loadFaceModels() {
  try {
    if (!window.faceapi) {
      throw new Error("Face recognition library did not load.");
    }

    modelStatus.textContent = "Loading face recognition models...";

    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
    ]);

    modelsReady = true;
    modelStatus.textContent = "Face models loaded successfully.";
  } catch (error) {
    modelStatus.textContent =
      "Model loading failed. Check internet and reload the page.";
    console.error(error);
  }
}

// ---------- CAMERA ----------

$("startCamera").addEventListener("click", async () => {
  try {
    if (!modelsReady) {
      throw new Error("Please wait for face models to load.");
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera requires HTTPS or localhost.");
    }

    stopCamera();

    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    });

    camera.srcObject = cameraStream;

    await new Promise(resolve => {
      camera.onloadedmetadata = resolve;
    });

    await camera.play();

    showMessage(faceMessage, "Camera started. Look at the camera.");
  } catch (error) {
    showMessage(faceMessage, error.message);
  }
});

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  camera.srcObject = null;
}

$("stopCamera").addEventListener("click", () => {
  stopCamera();
  showMessage(faceMessage, "Camera stopped.");
});

// ---------- GET LIVE FACE ----------

async function getLiveDescriptor() {
  if (!modelsReady) {
    throw new Error("Face models are not ready.");
  }

  if (!cameraStream || camera.readyState < 2) {
    throw new Error("Start the camera first.");
  }

  const result = await faceapi
    .detectSingleFace(
      camera,
      new faceapi.TinyFaceDetectorOptions({
        inputSize: 320,
        scoreThreshold: 0.5
      })
    )
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!result) {
    throw new Error("Face not detected. Look at the camera clearly.");
  }

  return Array.from(result.descriptor);
}

function getSelectedEmployee() {
  const code = faceEmployee.value;
  const emp = employees.find(item => item.code === code);

  if (!emp) {
    throw new Error("Please select an employee.");
  }

  return emp;
}

// ---------- REGISTER FACE ----------

$("registerFace").addEventListener("click", async () => {
  try {
    const emp = getSelectedEmployee();

    if (!$("faceConsent").checked) {
      throw new Error("Employee consent is required.");
    }

    const descriptor = await getLiveDescriptor();

    const faces = getFaces();

    faces[emp.code] = {
      descriptor,
      registeredAt: new Date().toISOString()
    };

    localStorage.setItem(FACE_KEY, JSON.stringify(faces));

    showMessage(
      faceMessage,
      "Face registered successfully for " + emp.name + "."
    );
  } catch (error) {
    showMessage(faceMessage, error.message);
  }
});

// ---------- FACE VERIFICATION ----------

async function verifyFace() {
  if (!$("faceConsent").checked) {
    throw new Error("Please confirm employee consent first.");
  }

  const emp = getSelectedEmployee();
  const saved = getFaces()[emp.code];

  if (!saved) {
    throw new Error("Face is not registered for this employee.");
  }

  const liveDescriptor = await getLiveDescriptor();

  let sum = 0;

  for (let i = 0; i < liveDescriptor.length; i++) {
    sum += Math.pow(
      liveDescriptor[i] - saved.descriptor[i], 2
    );
  }

  const distance = Math.sqrt(sum);

  // Demo-only threshold. Not a certified security setting.
  if (distance > 0.50) {
    throw new Error("Face not matched. Please try again.");
  }

  return emp;
}

// ---------- GPS LOCATION ----------

function getGPSLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("GPS is not supported by this browser."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      position => {
        resolve({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
          accuracy: Math.round(position.coords.accuracy)
        });
      },
      error => {
        reject(new Error(
          "GPS unavailable. Allow location permission and try again."
        ));
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  });
}

// ---------- ATTENDANCE ----------

function localDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

async function markAttendance(action) {
  try {
    showMessage(faceMessage, "Verifying face...");

    const emp = await verifyFace();

    showMessage(faceMessage, "Face matched. Getting GPS location...");

    const location = await getGPSLocation();

    const records = getRecords();
    const date = localDate();

    let record = records.find(
      item => item.code === emp.code && item.date === date
    );

    if (action === "IN") {
      if (record?.checkIn) {
        throw new Error("Check-In already recorded today.");
      }

      if (!record) {
        record = {
          code: emp.code,
          date,
          checkIn: null,
          checkOut: null,
          gpsIn: null,
          gpsOut: null
        };

        records.push(record);
      }

      record.checkIn = new Date().toISOString();
      record.gpsIn = location;
    }

    if (action === "OUT") {
      if (!record || !record.checkIn) {
        throw new Error("Please Check-In first.");
      }

      if (record.checkOut) {
        throw new Error("Check-Out already recorded today.");
      }

      record.checkOut = new Date().toISOString();
      record.gpsOut = location;
    }

    localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(records));

    renderAttendance();

    showMessage(
      faceMessage,
      `Face matched. ${action === "IN" ? "Check-In" : "Check-Out"} successful for ${emp.name}. GPS accuracy: ${location.accuracy} metres.`
    );

  } catch (error) {
    showMessage(faceMessage, error.message);
  }
}

$("checkIn").addEventListener("click", () => markAttendance("IN"));
$("checkOut").addEventListener("click", () => markAttendance("OUT"));

// ---------- ATTENDANCE HISTORY ----------

function formatTime(value) {
  if (!value) return "-";

  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatGPS(location) {
  if (!location) return "-";

  return `${location.latitude}, ${location.longitude}`;
}

function renderAttendance() {
  const table = $("attendanceTable");
  table.innerHTML = "";

  getRecords().slice().reverse().forEach(record => {
    const row = document.createElement("tr");

    const values = [
      record.code,
      record.date,
      formatTime(record.checkIn),
      formatTime(record.checkOut),
      formatGPS(record.gpsIn),
      formatGPS(record.gpsOut)
    ];

    values.forEach(value => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    table.appendChild(row);
  });
}

// ---------- INITIALIZE ----------

renderEmployees();
renderAttendance();
loadFaceModels();
