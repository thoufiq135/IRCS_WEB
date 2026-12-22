import React, { useState } from "react";

const API_BASE = "https://ircshrmbackend.stackenzo.com";
// const API_BASE = "http://localhost:3002";

const IN_API = `${API_BASE}/api/fill/in-timeCCTV`;
const OUT_API = `${API_BASE}/api/fill/in-timeCCTV`;

const ROSTER_API = `${API_BASE}/api/fill`;
const UPDATE_ROSTER_API = `${ROSTER_API}/roster/update`;

const SHIFTS_API = `${API_BASE}/api/hr/get/master?type=shifts`;

const DEFAULT_CAMERA_ID =
  "58c80ba6-cfce-4aad-8c39-756d565ad08d";

// ==========================================
// DATE HELPERS
// ==========================================

const today = () => {
  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const currentDateTime = (hour) =>
  `${today()}T${String(hour).padStart(2, "0")}:00`;

const toIndiaISO = (value) => {
  if (!value) return null;
  return `${value}:00+05:30`;
};

// ==========================================
// SAFE VALUE FORMATTER
// ==========================================

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "object") {
    if (
      "hours" in value ||
      "minutes" in value ||
      "seconds" in value
    ) {
      const hours = Number(value.hours || 0);
      const minutes = Number(value.minutes || 0);
      const seconds = Number(value.seconds || 0);
      const milliseconds = Number(value.milliseconds || 0);

      const totalSeconds =
        hours * 3600 +
        minutes * 60 +
        seconds +
        milliseconds / 1000;

      const formattedHours = Math.floor(totalSeconds / 3600);
      const formattedMinutes = Math.floor(
        (totalSeconds % 3600) / 60
      );
      const formattedSeconds = Math.floor(totalSeconds % 60);

      return (
        `${String(formattedHours).padStart(2, "0")}:` +
        `${String(formattedMinutes).padStart(2, "0")}:` +
        `${String(formattedSeconds).padStart(2, "0")}`
      );
    }

    if (value instanceof Date) {
      return Number.isNaN(value.getTime())
        ? "—"
        : value.toLocaleString("en-IN");
    }

    try {
      return JSON.stringify(value);
    } catch {
      return "[Object]";
    }
  }

  return String(value);
};

// ==========================================
// API RESPONSE HANDLER
// ==========================================

async function readApiResponse(response) {
  const text = await response.text();

  let result = {};

  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    result = { message: text };
  }

  if (!response.ok || result.success === false) {
    let message =
      result.message ||
      result.error ||
      result.details ||
      result.msg ||
      `Request failed (${response.status})`;

    message = formatValue(message);

    if (response.status === 401) {
      message = "Session expired. Please login again.";
    }

    if (response.status === 403) {
      message = "You are not authorized to perform this action.";
    }

    if (response.status === 404) {
      message =
        result.message || "Requested employee or API route not found.";
    }

    if (response.status === 429) {
      message = "Too many requests. Please try again later.";
    }

    if (response.status >= 500) {
      message =
        result.message || "Internal server error. Contact IT support.";
    }

    const error = new Error(message);
    error.status = response.status;
    error.details = result;

    throw error;
  }

  return result;
}

// ==========================================
// FORMAT DATETIME
// ==========================================

const formatDateTime = (value) => {
  if (!value) return "Not marked";

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return formatValue(value);
  }

  return parsed.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "medium",
  });
};

// ==========================================
// REUSABLE DETAIL COMPONENT
// ==========================================

function Detail({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-400 mb-1">
        {label}
      </p>

      <p className="text-sm text-white break-words">
        {formatValue(value)}
      </p>
    </div>
  );
}

// ==========================================
// ATTENDANCE CARD
// ==========================================

function AttendanceCard({
  title,
  marked,
  time,
  late,
  camera,
}) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

      <div className="flex justify-between items-center mb-5">
        <h3 className="font-semibold">
          {title}
        </h3>

        <span
          className={`text-xs px-3 py-1 rounded-full ${
            marked
              ? "bg-emerald-950 text-emerald-400"
              : "bg-red-950 text-red-400"
          }`}
        >
          {marked ? "Recorded" : "Missing"}
        </span>
      </div>

      <p className="text-xs text-slate-400 mb-2">
        Attendance Time (IST)
      </p>

      <p className="text-lg font-semibold break-words">
        {formatValue(time)}
      </p>

      {late && (
        <p className="text-amber-400 text-sm mt-3">
          Late arrival
        </p>
      )}

      {camera && (
        <p className="text-xs text-slate-500 mt-3">
          CCTV: {formatValue(camera)}
        </p>
      )}
    </div>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function ManualCCTVAttendance() {
  const [employeeCode, setEmployeeCode] = useState("");

  const [date, setDate] = useState(today());

  const [inDateTime, setInDateTime] = useState(
    currentDateTime(9)
  );

  const [outDateTime, setOutDateTime] = useState(
    currentDateTime(18)
  );

  const [cameraId, setCameraId] = useState(DEFAULT_CAMERA_ID);

  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(false);

  const [marking, setMarking] = useState("");

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");

  // ========================================
  // ROSTER STATES
  // ========================================

  const [roster, setRoster] = useState([]);

  const [availableShifts, setAvailableShifts] = useState([]);

  const [rosterDrafts, setRosterDrafts] = useState({});

  const [rosterLoading, setRosterLoading] = useState(false);

  const [savingAllRoster, setSavingAllRoster] = useState(false);

  const [bulkShiftId, setBulkShiftId] = useState("__unchanged__");

  const [rosterError, setRosterError] = useState("");

  const [rosterSuccess, setRosterSuccess] = useState("");

  // ========================================
  // NORMALIZE ROSTER RESPONSE
  // ========================================

  const extractRosterRows = (result) => {
    const possibleRows = [
      result?.data?.roster,
      result?.roster,
      result?.data?.schedule,
      result?.schedule,
      result?.data?.rows,
      result?.rows,
      Array.isArray(result?.data) ? result.data : null,
    ];

    return possibleRows.find(Array.isArray) || [];
  };

  // ========================================
  // FETCH EMPLOYEE ROSTER AND ALL SHIFTS
  // ========================================

  const fetchRosterAndShifts = async (code) => {
    if (!code?.trim()) return;

    setRosterLoading(true);
    setRosterError("");
    setRosterSuccess("");

    try {
      const encodedCode = encodeURIComponent(code.trim());

      const [rosterResponse, shiftsResponse] = await Promise.all([
        fetch(
          `${ROSTER_API}/current-month/${encodedCode}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
          }
        ),

        fetch(SHIFTS_API, {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
        }),
      ]);

      const [rosterResult, shiftsResult] = await Promise.all([
        readApiResponse(rosterResponse),
        readApiResponse(shiftsResponse),
      ]);

      const rosterRows = extractRosterRows(rosterResult);

      const shiftRows = Array.isArray(shiftsResult.data)
        ? shiftsResult.data
        : [];

      setRoster(rosterRows);
      setAvailableShifts(shiftRows);

      // Initialize editable values from backend roster.

      const drafts = {};

      rosterRows.forEach((item) => {
        const rosterDate = String(
          item.roster_date || ""
        ).slice(0, 10);

        if (rosterDate) {
          drafts[rosterDate] = item.shift_id || "";
        }
      });

      setRosterDrafts(drafts);
      setBulkShiftId("__unchanged__");

    } catch (err) {
      console.error("ROSTER FETCH ERROR:", err);

      setRoster([]);
      setAvailableShifts([]);
      setRosterDrafts({});

      setRosterError(
        err.message || "Unable to fetch roster and available shifts."
      );

    } finally {
      setRosterLoading(false);
    }
  };

  // ========================================
  // CHANGE INDIVIDUAL ROSTER DATE
  // ========================================

  const handleRosterDraftChange = (rosterDate, shiftId) => {
    setRosterDrafts((previous) => ({
      ...previous,
      [rosterDate]: shiftId,
    }));

    setRosterError("");
    setRosterSuccess("");
  };

  // ========================================
  // APPLY ONE SHIFT TO ALL ROSTER DATES
  // ========================================

  const applyShiftToAllDates = (shiftId) => {
    setBulkShiftId(shiftId);

    if (shiftId === "__unchanged__") {
      return;
    }

    const nextDrafts = {};

    roster.forEach((item) => {
      const rosterDate = String(
        item.roster_date || ""
      ).slice(0, 10);

      if (rosterDate) {
        nextDrafts[rosterDate] = shiftId;
      }
    });

    setRosterDrafts((previous) => ({
      ...previous,
      ...nextDrafts,
    }));

    setRosterError("");
    setRosterSuccess("");
  };

  // ========================================
  // SAVE ALL CHANGED ROSTER DATES
  // ========================================

  const saveAllRosterShifts = async () => {
    if (!data?.employee?.employee_code) {
      setRosterError("Fetch employee details first.");
      return;
    }

    const changedRows = roster
      .map((item) => {
        const rosterDate = String(
          item.roster_date || ""
        ).slice(0, 10);

        const currentShiftId = item.shift_id || "";

        const selectedShiftId =
          rosterDrafts[rosterDate] ?? currentShiftId;

        return {
          rosterDate,
          shiftId: selectedShiftId || null,

          changed:
            String(selectedShiftId || "") !==
            String(currentShiftId || ""),
        };
      })
      .filter((item) => item.rosterDate && item.changed);

    if (changedRows.length === 0) {
      setRosterError("No roster changes to save.");
      return;
    }

    const confirmed = window.confirm(
      `Save ${changedRows.length} roster date(s)?\n\n` +
      `Employee: ${data.employee.employee_code}\n` +
      `All changed dates will be submitted.`
    );

    if (!confirmed) return;

    setSavingAllRoster(true);
    setRosterError("");
    setRosterSuccess("");

    const failedDates = [];
    let savedCount = 0;

    try {
      // Existing backend API accepts one roster_date per request.
      // Submit every changed date using the existing API contract.

      for (const item of changedRows) {
        try {
          const response = await fetch(UPDATE_ROSTER_API, {
            method: "PUT",

            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },

            body: JSON.stringify({
              employee_code: data.employee.employee_code,
              roster_date: item.rosterDate,
              shift_id: item.shiftId,
            }),
          });

          await readApiResponse(response);

          savedCount++;

        } catch (err) {
          console.error(
            `ROSTER UPDATE FAILED (${item.rosterDate}):`,
            err
          );

          failedDates.push(item.rosterDate);
        }
      }

      await fetchRosterAndShifts(
        data.employee.employee_code
      );

      if (failedDates.length > 0) {
        setRosterError(
          `Saved ${savedCount} of ${changedRows.length} dates. ` +
          `Failed dates: ${failedDates.join(", ")}. ` +
          `Please review and try again.`
        );
      } else {
        setRosterSuccess(
          `Successfully saved all ${savedCount} roster date(s).`
        );

        setBulkShiftId("__unchanged__");
      }

    } catch (err) {
      console.error("BULK ROSTER UPDATE ERROR:", err);

      setRosterError(
        err.message || "Unable to save roster changes."
      );

    } finally {
      setSavingAllRoster(false);
    }
  };

  // ========================================
  // FETCH EMPLOYEE AND ATTENDANCE
  // ========================================

  const fetchAttendance = async (options = {}) => {
    const {
      silent = false,
      preserveMessages = false,
    } = options;

    if (!employeeCode.trim()) {
      setError("Please enter employee code.");
      return false;
    }

    if (!date) {
      setError("Please select attendance date.");
      return false;
    }

    if (!silent) {
      setLoading(true);
    }

    if (!preserveMessages) {
      setError("");
      setSuccess("");
    }

    try {
      const url =
        `${API_BASE}/api/fill/manual-attendance/` +
        `${encodeURIComponent(employeeCode.trim())}` +
        `?date=${encodeURIComponent(date)}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await readApiResponse(response);

      if (!result.employee) {
        throw new Error(
          "Employee details are missing in API response."
        );
      }

      setData(result);

      // Fetch roster and available shifts.
      // Roster errors do not invalidate attendance data.

      fetchRosterAndShifts(
        result.employee.employee_code
      );

      return true;

    } catch (err) {
      console.error("ATTENDANCE FETCH ERROR:", err);

      setData(null);
      setRoster([]);
      setAvailableShifts([]);
      setRosterDrafts({});

      if (err instanceof TypeError) {
        setError(
          "Network error. Unable to connect to attendance backend. Check server and CORS."
        );
      } else {
        setError(
          err.message || "Unable to fetch employee attendance."
        );
      }

      return false;

    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  // ========================================
  // MARK IN / OUT ATTENDANCE
  // ========================================

  const markAttendance = async (type) => {
    if (!data?.employee) {
      setError("Please fetch employee details first.");
      return;
    }

    if (!cameraId.trim()) {
      setError("Camera ID is required.");
      return;
    }

    const isIn = type === "IN";

    const allowed = isIn
      ? data.available_actions?.can_mark_in
      : data.available_actions?.can_mark_out;

    if (!allowed) {
      setError(
        isIn
          ? "IN attendance cannot be marked. It may already exist or the employee is inactive."
          : "OUT attendance cannot be marked. Check whether IN is recorded and OUT is missing."
      );

      return;
    }

    const selectedDateTime = isIn
      ? inDateTime
      : outDateTime;

    if (!selectedDateTime) {
      setError(`Please select ${type} date and time.`);
      return;
    }

    const selectedDate = selectedDateTime.slice(0, 10);
    const selectedTime = selectedDateTime.slice(11, 16);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ||
      !/^\d{2}:\d{2}$/.test(selectedTime)
    ) {
      setError("Invalid date or time format.");
      return;
    }

    const [year, month, day] = selectedDate
      .split("-")
      .map(Number);

    const [hour, minute] = selectedTime
      .split(":")
      .map(Number);

    const validDate = new Date(
      Date.UTC(year, month - 1, day)
    );

    if (
      validDate.getUTCFullYear() !== year ||
      validDate.getUTCMonth() !== month - 1 ||
      validDate.getUTCDate() !== day ||
      hour > 23 ||
      minute > 59
    ) {
      setError("Invalid calendar date or time.");
      return;
    }

    const timestamp = toIndiaISO(selectedDateTime);

    if (selectedDate !== date) {
      const proceed = window.confirm(
        `Lookup date: ${date}\n` +
        `Selected ${type} date: ${selectedDate}\n\n` +
        `The selected date differs from the fetched attendance date. Continue?`
      );

      if (!proceed) return;
    }

    const endpoint = isIn ? IN_API : OUT_API;

    const payload = {
      employee_id: data.employee.employee_code,
      camera_id: cameraId.trim(),
      time: timestamp,
    };

    const confirmed = window.confirm(
      `Confirm ${type} Attendance?\n\n` +
      `Employee: ${data.employee.name}\n` +
      `Employee Code: ${data.employee.employee_code}\n` +
      `Date: ${selectedDate}\n` +
      `Time: ${selectedTime}\n` +
      `Timezone: Asia/Kolkata\n` +
      `Camera: ${cameraId}`
    );

    if (!confirmed) return;

    setMarking(type);
    setError("");
    setSuccess("");

    try {
      console.log(`${type} ATTENDANCE REQUEST:`, payload);

      const response = await fetch(endpoint, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },

        body: JSON.stringify(payload),
      });

      const result = await readApiResponse(response);

      console.log(`${type} ATTENDANCE RESPONSE:`, result);

      const successMessage =
        result.message ||
        `${type} attendance marked successfully.`;

      setSuccess(successMessage);

      const refreshed = await fetchAttendance({
        silent: true,
        preserveMessages: true,
      });

      if (!refreshed) {
        setSuccess(
          `${successMessage} However, refreshing attendance failed. Please fetch again.`
        );
      }

    } catch (err) {
      console.error(`${type} ATTENDANCE ERROR:`, err);
      console.error("ERROR DETAILS:", err.details || err);

      if (err instanceof TypeError) {
        setError(
          "Network error. Unable to reach attendance backend. Check internet, server and CORS."
        );
      } else {
        setError(
          err.message || `Failed to mark ${type} attendance.`
        );
      }

    } finally {
      setMarking("");
    }
  };

  // ========================================
  // DATA
  // ========================================

  const employee = data?.employee;
  const attendance = data?.attendance;
  const shift = data?.shift;
  const status = data?.attendance_status;
  const actions = data?.available_actions;

  // ========================================
  // UI
  // ========================================

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto">

        {/* HEADER */}

        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            Manual CCTV Attendance
          </h1>

          <p className="text-slate-400 mt-2">
            Fetch employee details, manage monthly roster and
            manually record missing CCTV IN / OUT attendance.
          </p>
        </div>

        {/* ATTENDANCE ERROR */}

        {error && (
          <div
            role="alert"
            className="bg-red-950/70 border border-red-700 rounded-xl p-4 mb-5"
          >
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-semibold text-red-300">
                  Attendance Error
                </p>

                <p className="text-sm text-red-200 mt-2 whitespace-pre-wrap break-words">
                  {error}
                </p>
              </div>

              <button
                onClick={() => setError("")}
                className="text-red-300 hover:text-white"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* ATTENDANCE SUCCESS */}

        {success && (
          <div
            role="status"
            className="bg-emerald-950/70 border border-emerald-700 rounded-xl p-4 mb-5"
          >
            <p className="font-semibold text-emerald-300">
              Success
            </p>

            <p className="text-sm text-emerald-200 mt-2">
              {success}
            </p>
          </div>
        )}

        {/* EMPLOYEE SEARCH */}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 mb-6">

          <h2 className="font-semibold text-lg mb-5">
            Employee Lookup
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

            <div>
              <label className="text-sm text-slate-400 block mb-2">
                Employee Code
              </label>

              <input
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") fetchAttendance();
                }}
                placeholder="IRCSCH/227"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-sm text-slate-400 block mb-2">
                Attendance Lookup Date
              </label>

              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setData(null);
                  setRoster([]);
                  setAvailableShifts([]);
                  setRosterDrafts({});
                  setBulkShiftId("__unchanged__");
                  setError("");
                  setSuccess("");
                  setRosterError("");
                  setRosterSuccess("");
                }}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 outline-none"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={() => fetchAttendance()}
                disabled={loading || marking !== ""}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg py-3 font-semibold"
              >
                {loading ? "Fetching..." : "Fetch Attendance"}
              </button>
            </div>

          </div>
        </div>

        {/* EMPLOYEE DETAILS */}

        {employee && (
          <>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 mb-6">

              <div className="flex justify-between flex-wrap gap-4">

                <div>
                  <p className="text-sm text-slate-400">
                    Employee
                  </p>

                  <h2 className="text-2xl font-bold mt-1">
                    {formatValue(employee.name)}
                  </h2>

                  <p className="text-blue-400 mt-1">
                    {formatValue(employee.employee_code)}
                  </p>
                </div>

                <span
                  className={`h-fit px-3 py-2 rounded-full text-sm ${
                    employee.active
                      ? "bg-emerald-950 text-emerald-400"
                      : "bg-red-950 text-red-400"
                  }`}
                >
                  {employee.active ? "Active" : "Inactive"}
                </span>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-7">
                <Detail label="Email" value={employee.email} />
                <Detail label="Mobile" value={employee.mobile} />
                <Detail label="Designation" value={employee.designation} />
                <Detail label="Department ID" value={employee.department_id} />
              </div>

              {/* CURRENT ASSIGNED SHIFT */}

              <div className="border-t border-slate-800 mt-6 pt-5">

                <h3 className="font-semibold mb-4">
                  Assigned Shift
                </h3>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

                  <Detail label="Shift" value={shift?.name} />

                  <Detail label="Start Time" value={shift?.start_time} />

                  <Detail label="End Time" value={shift?.end_time} />

                  <Detail
                    label="Grace Period"
                    value={
                      shift?.grace_period_minutes != null
                        ? `${formatValue(shift.grace_period_minutes)} minutes`
                        : "—"
                    }
                  />

                  <Detail
                    label="Overnight Shift"
                    value={
                      shift?.is_overnight == null
                        ? "—"
                        : shift.is_overnight
                          ? "Yes"
                          : "No"
                    }
                  />

                </div>
              </div>
            </div>

            {/* ========================================
                MONTHLY ROSTER MANAGEMENT
            ======================================== */}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 mb-6">

              <div className="flex flex-wrap justify-between items-center gap-3 mb-5">

                <div>
                  <h2 className="text-lg font-semibold">
                    Monthly Roster Management
                  </h2>

                  <p className="text-sm text-slate-400 mt-1">
                    View and update the employee's assigned shifts.
                  </p>
                </div>

                <button
                  onClick={() =>
                    fetchRosterAndShifts(employee.employee_code)
                  }
                  disabled={rosterLoading || savingAllRoster}
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-4 py-2 rounded-lg text-sm font-semibold"
                >
                  {rosterLoading ? "Refreshing..." : "Refresh Roster"}
                </button>

              </div>

              {/* ROSTER ERROR */}

              {rosterError && (
                <div className="bg-red-950/60 border border-red-800 text-red-300 rounded-lg p-3 mb-4 text-sm">
                  {rosterError}
                </div>
              )}

              {/* ROSTER SUCCESS */}

              {rosterSuccess && (
                <div className="bg-emerald-950/60 border border-emerald-800 text-emerald-300 rounded-lg p-3 mb-4 text-sm">
                  {rosterSuccess}
                </div>
              )}

              {/* ROSTER LOADING */}

              {rosterLoading ? (
                <div className="text-center py-8 text-slate-400">
                  Loading employee roster and available shifts...
                </div>
              ) : roster.length === 0 ? (
                <div className="text-center py-8 text-slate-400">
                  No roster entries found for this employee in the current month.
                </div>
              ) : (
                <>

                  {/* BULK SHIFT ASSIGNMENT */}

                  <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-4 mb-5">

                    <label className="block text-sm font-semibold text-slate-200 mb-2">
                      Apply One Shift to All Dates
                    </label>

                    <select
                      value={bulkShiftId}
                      onChange={(e) =>
                        applyShiftToAllDates(e.target.value)
                      }
                      disabled={savingAllRoster}
                      className="w-full md:max-w-md bg-slate-950 border border-slate-700 rounded-lg px-3 py-3 outline-none focus:border-blue-500 disabled:opacity-50"
                    >

                      <option value="__unchanged__">
                        Choose a shift to apply to every date...
                      </option>

                      <option value="">
                        Weekly Off
                      </option>

                      {availableShifts.map((shiftItem) => (
                        <option
                          key={shiftItem.id}
                          value={shiftItem.id}
                        >
                          {shiftItem.name} (
                          {formatValue(shiftItem.start_time)}
                          {" - "}
                          {formatValue(shiftItem.end_time)}
                          )
                        </option>
                      ))}

                    </select>

                    <p className="text-xs text-slate-400 mt-2">
                      Choosing a shift updates the selections for every date below.
                      You can still edit individual dates before saving.
                    </p>

                  </div>

                  {/* ROSTER SUMMARY AND SAVE ALL */}

                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">

                    <div className="flex flex-wrap gap-4 text-xs text-slate-400">

                      <span>
                        Available shifts: {availableShifts.length}
                      </span>

                      <span>
                        Roster days: {roster.length}
                      </span>

                      <span>
                        Pending changes: {
                          roster.filter((item) => {
                            const rosterDate = String(
                              item.roster_date || ""
                            ).slice(0, 10);

                            const selected =
                              rosterDrafts[rosterDate] ??
                              (item.shift_id || "");

                            return (
                              String(selected || "") !==
                              String(item.shift_id || "")
                            );
                          }).length
                        }
                      </span>

                    </div>

                    <button
                      onClick={saveAllRosterShifts}
                      disabled={
                        savingAllRoster ||
                        !roster.some((item) => {
                          const rosterDate = String(
                            item.roster_date || ""
                          ).slice(0, 10);

                          const selected =
                            rosterDrafts[rosterDate] ??
                            (item.shift_id || "");

                          return (
                            String(selected || "") !==
                            String(item.shift_id || "")
                          );
                        })
                      }
                      className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 px-5 py-3 rounded-lg text-sm font-semibold whitespace-nowrap"
                    >
                      {savingAllRoster
                        ? "Saving All..."
                        : "Save All Changes"}
                    </button>

                  </div>

                  {/* ROSTER TABLE */}

                  <div className="overflow-x-auto">

                    <table className="w-full text-sm min-w-[650px]">

                      <thead>
                        <tr className="text-left text-slate-400 border-b border-slate-700">
                          <th className="py-3 px-3">Date</th>
                          <th className="py-3 px-3">Day</th>
                          <th className="py-3 px-3">Current Shift</th>
                          <th className="py-3 px-3">Update Shift</th>
                        </tr>
                      </thead>

                      <tbody>

                        {roster.map((item, index) => {
                          const rosterDate = String(
                            item.roster_date || ""
                          ).slice(0, 10);

                          const currentShiftId = item.shift_id || "";

                          const currentShift = availableShifts.find(
                            (shiftItem) =>
                              shiftItem.id === currentShiftId
                          );

                          const selectedShiftId =
                            rosterDrafts[rosterDate] ?? currentShiftId;

                          const dateObject = new Date(
                            `${rosterDate}T00:00:00`
                          );

                          const dayName = Number.isNaN(
                            dateObject.getTime()
                          )
                            ? "—"
                            : dateObject.toLocaleDateString("en-IN", {
                                weekday: "long",
                              });

                          const currentShiftName =
                            item.shift_name ||
                            item.name ||
                            currentShift?.name;

                          const currentStartTime =
                            item.start_time ||
                            currentShift?.start_time;

                          const currentEndTime =
                            item.end_time ||
                            currentShift?.end_time;

                          const isWeeklyOff = !currentShiftId;

                          return (
                            <tr
                              key={item.id || rosterDate || index}
                              className="border-b border-slate-800 hover:bg-slate-800/50"
                            >

                              <td className="py-3 px-3 font-medium">
                                {rosterDate}
                              </td>

                              <td className="py-3 px-3 text-slate-400">
                                {dayName}
                              </td>

                              <td className="py-3 px-3">

                                {isWeeklyOff ? (
                                  <span className="text-amber-400 font-medium">
                                    Weekly Off
                                  </span>
                                ) : (
                                  <div>
                                    <p className="font-medium">
                                      {formatValue(currentShiftName)}
                                    </p>

                                    <p className="text-xs text-slate-500 mt-1">
                                      {formatValue(currentStartTime)}
                                      {" - "}
                                      {formatValue(currentEndTime)}
                                    </p>
                                  </div>
                                )}

                              </td>

                              <td className="py-3 px-3">

                                <select
                                  value={selectedShiftId}
                                  onChange={(e) =>
                                    handleRosterDraftChange(
                                      rosterDate,
                                      e.target.value
                                    )
                                  }
                                  disabled={savingAllRoster}
                                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 w-full outline-none focus:border-blue-500 disabled:opacity-50"
                                >

                                  <option value="">
                                    Weekly Off
                                  </option>

                                  {availableShifts.map((shiftItem) => (
                                    <option
                                      key={shiftItem.id}
                                      value={shiftItem.id}
                                    >
                                      {shiftItem.name} (
                                      {formatValue(shiftItem.start_time)}
                                      {" - "}
                                      {formatValue(shiftItem.end_time)}
                                      )
                                    </option>
                                  ))}

                                </select>

                              </td>

                            </tr>
                          );
                        })}

                      </tbody>
                    </table>

                  </div>

                  <div className="mt-4 text-xs text-slate-500">
                    Select a shift to change the roster for that date.
                    Select Weekly Off to set a null shift_id.
                    Use Save All Changes to submit every modified date together.
                  </div>

                </>
              )}

            </div>

            {/* ATTENDANCE CARDS */}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">

              <AttendanceCard
                title="IN Attendance"
                marked={Boolean(attendance?.in_time)}
                time={formatDateTime(attendance?.in_time)}
                late={attendance?.in_time_late}
                camera={attendance?.cctv_in}
              />

              <AttendanceCard
                title="OUT Attendance"
                marked={Boolean(attendance?.out_time)}
                time={formatDateTime(attendance?.out_time)}
                camera={attendance?.cctv_out}
              />

            </div>

            {/* ATTENDANCE STATUS */}

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 mb-6">

              <h3 className="font-semibold mb-2">
                Attendance Status
              </h3>

              <p className="text-slate-300 break-words">
                {formatValue(status?.message)}
              </p>

              <p className="text-xs text-slate-500 mt-2">
                Status code: {formatValue(status?.code)}
              </p>

              {status?.is_waiting_for_approval && (
                <p className="text-amber-400 mt-3 text-sm">
                  Pending approval request exists.
                </p>
              )}

              {attendance?.total_hours_worked != null && (
                <p className="text-slate-400 text-sm mt-3">
                  Total hours worked:{" "}
                  {formatValue(attendance.total_hours_worked)}
                </p>
              )}

            </div>

            {/* MANUAL ATTENDANCE ENTRY */}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6">

              <h2 className="text-lg font-semibold mb-2">
                Manual Attendance Entry
              </h2>

              <p className="text-sm text-slate-400 mb-6">
                Select independent dates and exact times for IN and OUT.
                All selected times are interpreted as IST.
              </p>

              {/* IN / OUT DATETIME */}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                {/* IN */}

                <div className="bg-slate-800/70 rounded-xl p-4">

                  <label className="block text-emerald-400 font-semibold mb-3">
                    IN Date & Time
                  </label>

                  <input
                    type="datetime-local"
                    value={inDateTime}
                    onChange={(e) => setInDateTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-emerald-500 [color-scheme:dark]"
                  />

                  <p className="text-xs text-slate-500 mt-2">
                    Select exact IN attendance date and time.
                  </p>

                  {attendance?.in_time && (
                    <p className="text-xs text-emerald-400 mt-3">
                      IN already recorded.
                    </p>
                  )}

                </div>

                {/* OUT */}

                <div className="bg-slate-800/70 rounded-xl p-4">

                  <label className="block text-orange-400 font-semibold mb-3">
                    OUT Date & Time
                  </label>

                  <input
                    type="datetime-local"
                    value={outDateTime}
                    onChange={(e) => setOutDateTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-orange-500 [color-scheme:dark]"
                  />

                  <p className="text-xs text-slate-500 mt-2">
                    Select exact OUT attendance date and time.
                  </p>

                  {attendance?.out_time && (
                    <p className="text-xs text-emerald-400 mt-3">
                      OUT already recorded.
                    </p>
                  )}

                </div>

              </div>

              {/* CAMERA ID */}

              <div className="mt-5">

                <label className="block text-sm text-slate-400 mb-2">
                  Camera ID
                </label>

                <input
                  value={cameraId}
                  onChange={(e) => setCameraId(e.target.value)}
                  placeholder="Enter camera UUID"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
                />

              </div>

              {/* ACTION BUTTONS */}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">

                <button
                  onClick={() => markAttendance("IN")}
                  disabled={
                    !actions?.can_mark_in ||
                    marking !== "" ||
                    loading
                  }
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 rounded-xl py-4 font-bold transition"
                >
                  {marking === "IN"
                    ? "Marking IN..."
                    : "Mark IN"}
                </button>

                <button
                  onClick={() => markAttendance("OUT")}
                  disabled={
                    !actions?.can_mark_out ||
                    marking !== "" ||
                    loading
                  }
                  className="bg-orange-600 hover:bg-orange-500 disabled:bg-slate-700 disabled:text-slate-500 rounded-xl py-4 font-bold transition"
                >
                  {marking === "OUT"
                    ? "Marking OUT..."
                    : "Mark OUT"}
                </button>

              </div>

              <p className="text-xs text-slate-500 mt-4">
                IN and OUT buttons are enabled according to the
                backend available_actions response.
              </p>

            </div>

            {/* APPROVAL REQUESTS */}

            {data.requests?.length > 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mt-6">

                <h3 className="font-semibold mb-4">
                  Attendance Requests
                </h3>

                <div className="space-y-3">

                  {data.requests.map((request, index) => (
                    <div
                      key={request.id || index}
                      className="bg-slate-800 rounded-lg p-4"
                    >

                      <div className="flex justify-between flex-wrap gap-2">

                        <p className="font-medium">
                          {formatValue(request.request_type)}
                        </p>

                        <span className="text-sm text-amber-400">
                          {formatValue(request.status)}
                        </span>

                      </div>

                      <p className="text-sm text-slate-400 mt-2">
                        Requested: {formatDateTime(request.requested_time)}
                      </p>

                      <p className="text-sm text-slate-400 mt-1">
                        Reason: {formatValue(request.reason)}
                      </p>

                      <p className="text-sm text-slate-400 mt-1">
                        Approved At: {formatDateTime(request.approved_at)}
                      </p>

                    </div>
                  ))}

                </div>
              </div>
            )}

          </>
        )}

      </div>
    </div>
  );
}