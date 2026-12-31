
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AtoZ Employee Attendance</title>

    <style>
        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            padding: 20px;
            background: #eef2f7;
            font-family: Arial, sans-serif;
            color: #1e293b;
        }

        .container {
            max-width: 500px;
            margin: 30px auto;
        }

        .card {
            background: white;
            padding: 25px;
            border-radius: 15px;
            box-shadow: 0 4px 15px #00000012;
            margin-bottom: 20px;
        }

        h1 {
            color: #174ea6;
            text-align: center;
            font-size: 25px;
        }

        h2 {
            font-size: 19px;
        }

        label {
            display: block;
            margin-top: 15px;
            font-weight: bold;
        }

        input {
            width: 100%;
            padding: 12px;
            margin-top: 7px;
            border: 1px solid #ccc;
            border-radius: 7px;
            font-size: 16px;
        }

        button {
            width: 100%;
            padding: 13px;
            margin-top: 15px;
            border: none;
            border-radius: 8px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
        }

        .checkin {
            background: #198754;
            color: white;
        }

        .checkout {
            background: #dc3545;
            color: white;
        }

        .location {
            background: #174ea6;
            color: white;
        }

        .status {
            background: #f1f5f9;
            padding: 12px;
            border-radius: 8px;
            margin-top: 15px;
            line-height: 1.6;
            overflow-wrap: anywhere;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13px;
        }

        th, td {
            border-bottom: 1px solid #ddd;
            padding: 9px 5px;
            text-align: left;
        }

        .small {
            font-size: 12px;
            color: #64748b;
            text-align: center;
        }
    </style>
</head>

<body>

<div class="container">

    <div class="card">
        <h1>ATOZ GROUP</h1>
        <h2 style="text-align:center">Employee Attendance System</h2>

        <label>Employee Name</label>
        <input type="text" id="empName" placeholder="Enter Employee Name">

        <label>Employee Code</label>
        <input type="text" id="empCode" placeholder="Enter Employee Code">

        <button class="location" onclick="getLocation()">
            Get Current Location
        </button>

        <div class="status" id="gpsStatus">
            Location not captured
        </div>

        <button class="checkin" onclick="checkIn()">
            CHECK IN
        </button>

        <button class="checkout" onclick="checkOut()">
            CHECK OUT
        </button>

        <div class="status" id="attendanceStatus">
            Attendance not marked
        </div>
    </div>

    <div class="card">
        <h2>Attendance History</h2>

        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Employee</th>
                    <th>In</th>
                    <th>Out</th>
                </tr>
            </thead>

            <tbody id="history"></tbody>
        </table>
    </div>

    <p class="small">
        AtoZ Attendance Demo | GPS permission required
    </p>

</div>

<script>
    let currentLocation = null;

    let attendance = JSON.parse(
        localStorage.getItem("atozAttendance") || "[]"
    );

    function getLocation() {

        if (!navigator.geolocation) {
            alert("GPS is not supported by this browser.");
            return;
        }

        document.getElementById("gpsStatus").innerText =
            "Getting location...";

        navigator.geolocation.getCurrentPosition(

            function(position) {

                currentLocation = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };

                document.getElementById("gpsStatus").innerText =
                    "Latitude: " + currentLocation.latitude +
                    "\nLongitude: " + currentLocation.longitude;

            },

            function(error) {

                document.getElementById("gpsStatus").innerText =
                    "Location permission denied or unavailable.";

            },

            {
                enableHighAccuracy: true,
                timeout: 20000,
                maximumAge: 0
            }

        );
    }

    function checkIn() {

        const name = document.getElementById("empName").value.trim();
        const code = document.getElementById("empCode").value.trim();

        if (!name || !code) {
            alert("Please enter Employee Name and Code.");
            return;
        }

        if (!currentLocation) {
            alert("Please capture GPS location first.");
            return;
        }

        const date = new Date().toLocaleDateString("en-IN");

        const alreadyMarked = attendance.find(
            item => item.code === code && item.date === date
        );

        if (alreadyMarked) {
            alert("Check-In already marked today.");
            return;
        }

        const record = {
            name: name,
            code: code,
            date: date,
            checkIn: new Date().toLocaleTimeString(),
            checkOut: "",
            inLocation: currentLocation,
            outLocation: null
        };

        attendance.push(record);

        saveAttendance();

        document.getElementById("attendanceStatus").innerText =
            "Check-In Successful\n" +
            "Employee: " + name + "\n" +
            "Time: " + record.checkIn;

        renderHistory();
    }

    function checkOut() {

        const code = document.getElementById("empCode").value.trim();

        if (!code) {
            alert("Please enter Employee Code.");
            return;
        }

        if (!currentLocation) {
            alert("Please capture GPS location first.");
            return;
        }

        const date = new Date().toLocaleDateString("en-IN");

        const record = attendance.find(
            item => item.code === code &&
                    item.date === date &&
                    item.checkIn &&
                    !item.checkOut
        );

        if (!record) {
            alert("No active Check-In found for today.");
            return;
        }

        record.checkOut = new Date().toLocaleTimeString();
        record.outLocation = currentLocation;

        saveAttendance();

        document.getElementById("attendanceStatus").innerText =
            "Check-Out Successful\n" +
            "Employee: " + record.name + "\n" +
            "Time: " + record.checkOut;

        renderHistory();
    }

    function saveAttendance() {

        localStorage.setItem(
            "atozAttendance",
            JSON.stringify(attendance)
        );

    }

    function renderHistory() {

        const history = document.getElementById("history");

        history.innerHTML = "";

        attendance.forEach(function(item) {

            const row = document.createElement("tr");

            [item.date, item.name, item.checkIn, item.checkOut || "-"]
                .forEach(function(value) {
                    const cell = document.createElement("td");
                    cell.textContent = value;
                    row.appendChild(cell);
                });

            history.appendChild(row);

        });
    }

    renderHistory();
</script>

</body>
</html>
