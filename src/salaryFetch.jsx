


import React, { useCallback, useEffect, useMemo, useState } from "react";

const API_BASE = "https://ircshrmbackend.stackenzo.com";
// const API_BASE = "http://localhost:3002";
const MONTHLY_API = `${API_BASE}/api/fill/attendance_payslip`;
const DETAIL_API = `${API_BASE}/api/fill/getAttendanceAdmin`;
const SAVE_PAYSLIP_API = `${API_BASE}/api/fill/savePayslip`;

// Editable default contribution percentages.
const DEFAULT_PF_PERCENTAGE = 12;
const DEFAULT_ESI_PERCENTAGE = 0.75;

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const fmtDate = (date) => {
  if (!date) return "-";

  return new Date(`${String(date).slice(0, 10)}T00:00:00`).toLocaleDateString(
    "en-IN",
    { day: "2-digit", month: "short", year: "numeric" }
  );
};

const fmtTime = (value) => {
  if (!value) return "-";

  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const statusClass = {
  PRESENT: "bg-emerald-500/15 text-emerald-400",
  PAID_LEAVE: "bg-blue-500/15 text-blue-400",
  HALF_DAY_PAID: "bg-blue-500/15 text-blue-400",
  PARTIALLY_PAID_LEAVE: "bg-indigo-500/15 text-indigo-400",
  LOP: "bg-red-500/15 text-red-400",
  HOLIDAY: "bg-purple-500/15 text-purple-400",
  WEEKLY_OFF: "bg-slate-700 text-slate-300",
  WORKOFF: "bg-orange-500/15 text-orange-400",
  PENDING: "bg-amber-500/15 text-amber-400",
  LEAVE_PENDING: "bg-amber-500/15 text-amber-400",
  FUTURE: "bg-slate-700 text-slate-400",
  ROSTER_NOT_ASSIGNED: "bg-rose-500/15 text-rose-400",
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        statusClass[status] || "bg-slate-700 text-slate-300"
      }`}
    >
      {(status || "UNKNOWN").replaceAll("_", " ")}
    </span>
  );
}

function SummaryCard({ label, value, description, color = "blue" }) {
  const styles = {
    blue: "border-blue-500/20 bg-blue-500/10",
    green: "border-emerald-500/20 bg-emerald-500/10",
    red: "border-red-500/20 bg-red-500/10",
    orange: "border-orange-500/20 bg-orange-500/10",
    purple: "border-purple-500/20 bg-purple-500/10",
    gray: "border-slate-700 bg-slate-800/60",
  };

  return (
    <div
      className={`rounded-xl border p-4 transition hover:-translate-y-0.5 ${styles[color]}`}
    >
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-bold text-white">{value}</p>
      {description && (
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      )}
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-700 bg-[#101a2b] p-3">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <div className="mt-1 break-words text-sm font-semibold text-slate-100">
        {value === true ? "Yes" : value === false ? "No" : value ?? "-"}
      </div>
    </div>
  );
}

function YesNo({ value }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        value
          ? "bg-emerald-500/15 text-emerald-400"
          : "bg-slate-700 text-slate-400"
      }`}
    >
      {value ? "Yes" : "No"}
    </span>
  );
}

// ============================================================
// ATTENDANCE DETAILS POPUP
// ============================================================

function AttendanceModal({ day, detail, loading, error, onClose }) {
  if (!day) return null;

  const record = detail?.attendance?.[0] || null;
  const employee = record?.employee;
  const department = record?.department;
  const inLocation = record?.in_location || {};
  const outLocation = record?.out_location || {};
  const cctv = record?.CCTV || {};

  const Section = ({ title, children }) => (
    <section className="space-y-3">
      <h3 className="border-b border-slate-700 pb-2 text-sm font-bold uppercase tracking-wide text-slate-300">
        {title}
      </h3>
      {children}
    </section>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm md:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#151f32] shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-700 p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-400">
              Attendance details
            </p>
            <h2 className="mt-1 text-xl font-bold text-white">
              {fmtDate(day.date)}
            </h2>
            <div className="mt-2">
              <StatusBadge status={day.status} />
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-3 py-2 text-slate-300 hover:bg-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          {loading && (
            <div className="py-12 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-900 border-t-blue-400" />
              <p className="mt-3 text-sm text-slate-400">
                Fetching attendance details...
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
              {error}
            </div>
          )}

          {!loading && !error && (
            <>
              <Section title="Daily summary">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <DetailItem label="Date" value={fmtDate(day.date)} />
                  <DetailItem label="Status" value={day.status?.replaceAll("_", " ")} />
                  <DetailItem label="Salary credit" value={`${day.salary_credit_days ?? 0} day(s)`} />
                  <DetailItem label="LOP deduction" value={`${day.leave_deduction ?? 0} day(s)`} />
                </div>
              </Section>

              {record ? (
                <>
                  <Section title="Employee information">
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                      <DetailItem label="Employee name" value={employee?.name} />
                      <DetailItem label="Employee code" value={employee?.employee_code} />
                      <DetailItem label="Department" value={department?.name} />
                      <DetailItem label="Email" value={employee?.email} />
                      <DetailItem label="Mobile" value={employee?.mobile} />
                      <DetailItem label="Attendance ID" value={record.attendance_id} />
                    </div>
                  </Section>

                  <Section title="IN and OUT timing">
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                      <DetailItem label="IN time" value={fmtTime(record.In_Time)} />
                      <DetailItem label="OUT time" value={fmtTime(record.Out_time)} />
                      <DetailItem label="Working hours" value={record.formatted_total_hours} />
                      <DetailItem label="Total minutes" value={record.total_minutes} />
                      <DetailItem label="Late arrival" value={<YesNo value={record.In_Time_late} />} />
                      <DetailItem label="Early going" value={<YesNo value={record.Early_going} />} />
                    </div>
                  </Section>

                  <Section title="Late arrival information">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <DetailItem label="Late arrival" value={<YesNo value={record.In_Time_late} />} />
                      <DetailItem label="Late reason" value={record.delay_in_reason || "No late reason recorded"} />
                    </div>
                  </Section>

                  <Section title="IN permission / outside attendance">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      <DetailItem label="Outside IN" value={<YesNo value={record.In_time_outside} />} />
                      <DetailItem label="IN approved" value={<YesNo value={record.In_time_approved} />} />
                      <DetailItem label="IN reason" value={record.In_Time_reason || "-"} />
                    </div>
                  </Section>

                  <Section title="OUT permission">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      <DetailItem label="Outside OUT" value={<YesNo value={record.Out_time_outside} />} />
                      <DetailItem label="Outside OUT approved" value={<YesNo value={record.Out_time_approved} />} />
                      <DetailItem label="Permission requested" value={<YesNo value={record.Out_time_permission} />} />
                      <DetailItem label="Permission approved" value={<YesNo value={record.Out_time_permission_approved} />} />
                      <DetailItem label="Permission reason" value={record.Out_time_permission_reason || "-"} />
                      <DetailItem label="Outside OUT reason" value={record.Out_time_reason || "-"} />
                    </div>
                  </Section>

                  <Section title="Early going information">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      <DetailItem label="Early going" value={<YesNo value={record.Early_going} />} />
                      <DetailItem label="Approved" value={<YesNo value={record.Early_going_approved} />} />
                      <DetailItem label="Reason" value={record.Early_going_reason || "-"} />
                    </div>
                  </Section>

                  <Section title="CCTV attendance">
                    <div className="grid grid-cols-2 gap-3">
                      <DetailItem label="CCTV IN" value={<YesNo value={cctv.in} />} />
                      <DetailItem label="CCTV OUT" value={<YesNo value={cctv.out} />} />
                    </div>
                  </Section>

                  <Section title="Location information">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <DetailItem
                        label="IN location"
                        value={
                          inLocation.latitude != null && inLocation.longitude != null
                            ? `${inLocation.latitude}, ${inLocation.longitude}`
                            : "No IN location recorded"
                        }
                      />
                      <DetailItem
                        label="OUT location"
                        value={
                          outLocation.latitude != null && outLocation.longitude != null
                            ? `${outLocation.latitude}, ${outLocation.longitude}`
                            : "No OUT location recorded"
                        }
                      />
                    </div>
                  </Section>
                </>
              ) : (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5">
                  <h3 className="font-semibold text-amber-300">
                    No attendance record found
                  </h3>
                  <p className="mt-1 text-sm text-amber-200/70">
                    The monthly calendar status is available, but the detailed
                    attendance endpoint returned no record for this date.
                  </p>
                </div>
              )}

              {day.applied_leave && (
                <Section title="Applied leave">
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    <DetailItem label="Category" value={day.applied_leave.request_category} />
                    <DetailItem label="Leave type" value={day.applied_leave.leave_type} />
                    <DetailItem label="Approval status" value={day.applied_leave.status} />
                    <DetailItem label="From" value={fmtDate(day.applied_leave.from_date)} />
                    <DetailItem label="To" value={fmtDate(day.applied_leave.to_date)} />
                    <DetailItem label="Requested days" value={day.applied_leave.requested_days ?? day.applied_leave.total_days} />
                    <DetailItem label="Paid days" value={day.applied_leave.paid_days ?? "-"} />
                    <DetailItem label="Unpaid days" value={day.applied_leave.unpaid_days ?? "-"} />
                    <DetailItem label="Reason" value={day.applied_leave.reason || "-"} />
                  </div>
                </Section>
              )}

              {day.leave?.length > 0 && (
                <Section title="All leave requests">
                  <div className="space-y-3">
                    {day.leave.map((item) => (
                      <div key={item.id} className="rounded-lg border border-slate-700 bg-[#101a2b] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-white">
                            {item.request_category} · {item.leave_type}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="mt-2 text-xs text-slate-400">
                          {fmtDate(item.from_date)} – {fmtDate(item.to_date)}
                          {" · "}{item.total_days} day(s)
                        </p>
                        <p className="mt-2 text-sm text-slate-300">
                          {item.reason || "No reason provided"}
                        </p>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              {day.workoff_earned?.length > 0 && (
                <Section title="Earned workoff">
                  {day.workoff_earned.map((item) => (
                    <div key={item.id} className="rounded-lg border border-orange-500/20 bg-orange-500/10 p-3">
                      <p className="text-sm font-semibold text-orange-300">
                        Workoff earned · {item.status}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Worked date: {fmtDate(item.worked_date)}
                      </p>
                      <p className="text-xs text-slate-400">
                        Expires: {fmtDate(item.expires_at)}
                      </p>
                      <p className="mt-2 text-sm text-slate-300">{item.reason}</p>
                    </div>
                  ))}
                </Section>
              )}

              {day.holiday && (
                <Section title="Holiday information">
                  <DetailItem label="Holiday" value={day.holiday.name} />
                </Section>
              )}
            </>
          )}
        </div>

        <div className="border-t border-slate-700 p-4 text-right">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-700 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-600"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// MAIN MONTHLY ATTENDANCE PAGE
// ============================================================

export default function MonthlyAttendance() {
  const [employeeCode, setEmployeeCode] = useState("thoufiq/001");

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();

    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Attendance popup state
  const [selectedDay, setSelectedDay] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // Payslip state
  const [payslipName, setPayslipName] = useState("");
  const [earnedSalaryInput, setEarnedSalaryInput] = useState("");
  const [pfPercentage, setPfPercentage] = useState(DEFAULT_PF_PERCENTAGE);
  const [esiPercentage, setEsiPercentage] = useState(DEFAULT_ESI_PERCENTAGE);
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [savingPayslip, setSavingPayslip] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
const now = new Date();

const [year, month] = selectedMonth.split("-").map(Number);

const lastDayOfMonth = new Date(year, month, 0).getDate();

const isLastDayOfMonth =
    now.getFullYear() === year &&
    now.getMonth() + 1 === month &&
    now.getDate() === lastDayOfMonth;
    const formatMonth = (dateString) => {
    if (!dateString) return "";

    return new Date(dateString).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
    });
};
  // ----------------------------------------------------------
  // FETCH MONTHLY ATTENDANCE
  // ----------------------------------------------------------

  const fetchMonthly = useCallback(async () => {
    if (!employeeCode.trim() || !selectedMonth) {
      setError("Please enter employee code and select a month.");
      return;
    }

    setLoading(true);
    setError("");
    setData(null);
    setSaveSuccess("");
    setSaveError("");

    try {
      const params = new URLSearchParams({
        employeeCode: employeeCode.trim(),
        date: `${selectedMonth}-01`,
      });

      const response = await fetch(`${MONTHLY_API}?${params.toString()}`, {
        method: "GET",
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Unable to fetch monthly attendance.");
      }

      setData(result);

      const name = [
        result.employee?.first_name,
        result.employee?.middle_name,
        result.employee?.last_name,
      ].filter(Boolean).join(" ");

      setPayslipName(name);
      setEarnedSalaryInput(
        String(round2(result.salary_summary?.earned_salary || 0))
      );
      setAdjustmentReason("");
      setPfPercentage(DEFAULT_PF_PERCENTAGE);
      setEsiPercentage(DEFAULT_ESI_PERCENTAGE);
    } catch (err) {
      setError(err.message || "Unable to fetch attendance.");
    } finally {
      setLoading(false);
    }
  }, [employeeCode, selectedMonth]);

  useEffect(() => {
    fetchMonthly();
  }, []);

  // ----------------------------------------------------------
  // FETCH INDIVIDUAL ATTENDANCE DETAILS
  // ----------------------------------------------------------

  const openDayDetails = async (day) => {
    setSelectedDay(day);
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);

    try {
      const response = await fetch(DETAIL_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          filter: "all",
          page: 1,
          limit: 10,
          employeeCode: employeeCode.trim(),
          date: day.date,
        }),
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Unable to fetch attendance details.");
      }

      setDetail(result);
    } catch (err) {
      setDetailError(err.message || "Unable to fetch detailed attendance.");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeModal = () => {
    setSelectedDay(null);
    setDetail(null);
    setDetailError("");
  };

  // ----------------------------------------------------------
  // DATA
  // ----------------------------------------------------------

  const attendance = data?.attendance || [];
  const salary = data?.salary_summary || {};
  const leave = data?.leave_summary || {};
  const employee = data?.employee || {};

  const originalEarnedSalary = round2(salary.earned_salary || 0);

  const enteredEarnedSalary = Number(earnedSalaryInput);

  const validEarnedSalary =
    earnedSalaryInput.trim() !== "" &&
    Number.isFinite(enteredEarnedSalary) &&
    enteredEarnedSalary >= 0;

  const finalEarnedSalary = validEarnedSalary
    ? round2(enteredEarnedSalary)
    : 0;

  const salaryChanged =
    validEarnedSalary &&
    Math.abs(finalEarnedSalary - originalEarnedSalary) > 0.009;

  const adjustmentAmount = salaryChanged
    ? round2(originalEarnedSalary - finalEarnedSalary)
    : 0;

  const validPercentages =
    Number.isFinite(Number(pfPercentage)) &&
    Number(pfPercentage) >= 0 &&
    Number(pfPercentage) <= 100 &&
    Number.isFinite(Number(esiPercentage)) &&
    Number(esiPercentage) >= 0 &&
    Number(esiPercentage) <= 100;

  // The following are simple percentage calculations on earned salary.
  // Adjust the wage base/rules in backend if your payroll policy requires it.
  const pfAmount = round2(
    finalEarnedSalary * (Number(pfPercentage) || 0) / 100
  );

  const esiAmount = round2(
    finalEarnedSalary * (Number(esiPercentage) || 0) / 100
  );

  const totalDeductions = round2(pfAmount + esiAmount);

  const netSalary = round2(finalEarnedSalary - totalDeductions);

  const availableBalance = Math.max(
    0,
    Number(leave.opening_balance || 0) +
      Number(leave.monthly_allocation || 0) -
      Number(leave.recorded_leave_used || 0)
  );

  const summary = [
    { label: "Present days", value: salary.present_days || 0, color: "green" },
    { label: "Absent days", value: salary.absent_days || 0, color: "red" },
    { label: "LOP days", value: salary.lop_days || 0, color: "red" },
    { label: "Paid leave", value: salary.paid_leave_days || 0, color: "blue" },
    { label: "Weekly offs", value: salary.weekly_off_days || 0, color: "gray" },
    { label: "Holidays", value: salary.holiday_days || 0, color: "purple" },
    { label: "Workoff days", value: salary.workoff_days || 0, color: "orange" },
    { label: "Pending days", value: salary.pending_days || 0, color: "orange" },
  ];

  // ----------------------------------------------------------
  // SAVE PAYSLIP
  // ----------------------------------------------------------

  const savePayslip = async () => {
    setSaveError("");
    setSaveSuccess("");

    if (!data) {
      setSaveError("Fetch attendance before saving the payslip.");
      return;
    }

    if (!payslipName.trim()) {
      setSaveError("Enter the name to display on the payslip.");
      return;
    }

    if (!validEarnedSalary) {
      setSaveError("Enter a valid earned salary.");
      return;
    }

    if (salaryChanged && !adjustmentReason.trim()) {
      setSaveError("Please enter the reason for changing the earned salary.");
      return;
    }

    if (!validPercentages) {
      setSaveError("PF and ESI percentages must be between 0 and 100.");
      return;
    }

    if (netSalary < 0) {
      setSaveError("Total deductions cannot exceed earned salary.");
      return;
    }

    const payload = {
      employee_id: employee.id,
      employee_code: employee.employee_code || employeeCode.trim(),
      employee_name: payslipName.trim(),

      pay_month: selectedMonth,
      pay_period_start: `${selectedMonth}-01`,

      monthly_salary: round2(salary.monthly_salary || 0),
      original_earned_salary: originalEarnedSalary,
      earned_salary: finalEarnedSalary,

      salary_adjusted: salaryChanged,
      salary_adjustment_amount: adjustmentAmount,
      salary_adjustment_reason: salaryChanged
        ? adjustmentReason.trim()
        : null,

      pf_percentage: Number(pfPercentage),
      pf_amount: pfAmount,

      esi_percentage: Number(esiPercentage),
      esi_amount: esiAmount,

      total_deductions: totalDeductions,
      net_salary: netSalary,

      attendance_summary: salary,
      leave_summary: leave,

      saved_at: new Date().toISOString(),
    };

    setSavingPayslip(true);

    try {
      const response = await fetch(SAVE_PAYSLIP_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Unable to save payslip.");
      }

      setSaveSuccess(
        result.message || "Payslip saved successfully."
      );
      setSaveError("");
    } catch (err) {
      setSaveError(err.message || "Unable to save payslip.");
    } finally {
      setSavingPayslip(false);
    }
  };

  // ----------------------------------------------------------
  // UI
  // ----------------------------------------------------------

  return (
    <div className="min-h-screen bg-[#0b1120] p-4 text-slate-100 md:p-7">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* PAGE HEADER */}
        <div>
          <h1 className="text-2xl font-bold text-white md:text-3xl">
            Monthly Attendance & Payroll
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Employee attendance, salary calculation and payslip generation
          </p>
        </div>

        {/* SEARCH FILTERS */}
        <div className="rounded-xl border border-slate-700 bg-[#151f32] p-5">
          <h2 className="mb-4 font-semibold text-white">
            Select employee and month
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm text-slate-400">
                Employee code
              </label>
              <input
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="Employee code"
                className="w-full rounded-lg border border-slate-600 bg-[#101a2b] px-3 py-2.5 text-white outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm text-slate-400">
                Month
              </label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full rounded-lg border border-slate-600 bg-[#101a2b] px-3 py-2.5 text-white outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={fetchMonthly}
                disabled={loading}
                className="w-full rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                {loading ? "Fetching..." : "Fetch Attendance"}
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {loading && (
          <div className="rounded-xl border border-slate-700 bg-[#151f32] p-12 text-center text-slate-400">
            Loading monthly attendance...
          </div>
        )}

        {!loading && data && (
          <>
            {/* EMPLOYEE INFORMATION */}
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-700 bg-[#151f32] p-5 md:flex-row md:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Employee
                </p>

                <h2 className="mt-1 text-xl font-bold text-white">
                  {[
                    employee.first_name,
                    employee.middle_name,
                    employee.last_name,
                  ].filter(Boolean).join(" ")}
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Employee code: {employee.employee_code}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-6 py-4">
                <p className="text-sm text-emerald-400">
                  Calculated earned salary
                </p>
                <p className="mt-1 text-3xl font-bold text-white">
                  {money(salary.earned_salary)}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Monthly salary: {money(salary.monthly_salary)}
                </p>
              </div>
            </div>

            {/* ATTENDANCE SUMMARY */}
            <section>
              <h2 className="mb-3 text-lg font-bold text-white">
                Attendance overview
              </h2>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {summary.map((item) => (
                  <SummaryCard
                    key={item.label}
                    label={item.label}
                    value={item.value}
                    color={item.color}
                  />
                ))}
              </div>
            </section>

            {/* SALARY AND LEAVE SUMMARY */}
            <section className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-700 bg-[#151f32] p-5">
                <h2 className="font-bold text-white">
                  Attendance salary calculation
                </h2>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Monthly salary</span>
                    <strong>{money(salary.monthly_salary)}</strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Daily salary</span>
                    <strong>{money(salary.daily_salary)}</strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">LOP days</span>
                    <strong className="text-red-400">{salary.lop_days || 0}</strong>
                  </div>

                  <div className="flex justify-between border-t border-slate-700 pt-3">
                    <strong className="text-white">Earned salary</strong>
                    <strong className="text-xl text-emerald-400">
                      {money(salary.earned_salary)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-700 bg-[#151f32] p-5">
                <h2 className="font-bold text-white">Leave balance</h2>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <SummaryCard
                    label="Opening balance"
                    value={leave.opening_balance ?? 0}
                    color="blue"
                  />
                  <SummaryCard
                    label="Monthly allocation"
                    value={leave.monthly_allocation ?? 0}
                    color="green"
                  />
                  <SummaryCard
                    label="Recorded leave used"
                    value={leave.recorded_leave_used ?? 0}
                    color="orange"
                  />
                  <SummaryCard
                    label="Available balance"
                    value={availableBalance}
                    color="green"
                  />
                </div>
              </div>
            </section>

            {/* DAILY ATTENDANCE TABLE */}
            <section className="overflow-hidden rounded-xl border border-slate-700 bg-[#151f32]">
              <div className="border-b border-slate-700 p-5">
                <h2 className="text-lg font-bold text-white">
                  Daily attendance records
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Click any date to see complete attendance and permission details.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-[#101a2b] text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">IN time</th>
                      <th className="px-5 py-4">OUT time</th>
                      <th className="px-5 py-4">Working hours</th>
                      <th className="px-5 py-4">Salary credit</th>
                      <th className="px-5 py-4">Details</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-700/70">
                    {attendance.map((day) => (
                      <tr
                        key={day.date}
                        onClick={() => openDayDetails(day)}
                        className="cursor-pointer transition hover:bg-blue-500/10"
                      >
                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-white">
                          {fmtDate(day.date)}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={day.status} />
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {fmtTime(day.attendance?.in_time)}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {fmtTime(day.attendance?.out_time)}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {day.attendance?.total_hours_worked
                            ? `${day.attendance.total_hours_worked.hours || 0}h ${
                                day.attendance.total_hours_worked.minutes || 0
                              }m`
                            : "-"}
                        </td>

                        <td className="px-5 py-4 font-semibold text-emerald-400">
                          {day.salary_credit_days ?? 0}
                        </td>

                        <td className="px-5 py-4 font-semibold text-blue-400">
                          View details →
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {attendance.length === 0 && (
                  <div className="p-10 text-center text-slate-400">
                    No attendance records found.
                  </div>
                )}
              </div>

              <div className="border-t border-slate-700 p-4 text-xs text-slate-500">
                {attendance.length} calendar days · Click a row to inspect details
              </div>
            </section>

            {/* ================================================== */}
            {/* PAYSLIP GENERATION */}
            {/* ================================================== */}

            <section
              id="payslip-section"
              className="space-y-5 rounded-2xl border border-slate-700 bg-[#151f32] p-5 md:p-7"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-400">
                  Final step
                </p>

                <h2 className="mt-1 text-2xl font-bold text-white">
                  Generate employee payslip
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  Review earnings, configure deductions and save the final payroll record.
                </p>
              </div>

              {/* PAYSLIP NAME */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Name to display on payslip
                </label>

                <input
                  type="text"
                  value={payslipName}
                  onChange={(e) => setPayslipName(e.target.value)}
                  placeholder="Employee name on payslip"
                  className="w-full rounded-lg border border-slate-600 bg-[#101a2b] px-4 py-3 text-white outline-none focus:border-blue-500"
                />
              </div>

              {/* EARNINGS */}
              <div className="rounded-xl border border-slate-700 bg-[#101a2b] p-5">
                <h3 className="font-semibold text-white">
                  1. Earnings
                </h3>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm text-slate-400">
                      Monthly salary
                    </label>
                    <div className="rounded-lg border border-slate-700 bg-slate-800/60 px-4 py-3 text-lg font-semibold text-slate-300">
                      {money(salary.monthly_salary)}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-400">
                      Original earned salary
                    </label>
                    <div className="rounded-lg border border-slate-700 bg-slate-800/60 px-4 py-3 text-lg font-semibold text-emerald-400">
                      {money(originalEarnedSalary)}
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-white">
                      Final earned salary (editable)
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={earnedSalaryInput}
                      onChange={(e) => {
                        setEarnedSalaryInput(e.target.value);
                        setSaveError("");
                        setSaveSuccess("");
                      }}
                      className="w-full rounded-lg border border-blue-500/50 bg-[#0b1120] px-4 py-3 text-xl font-bold text-white outline-none focus:border-blue-400"
                    />

                    <p className="mt-2 text-xs text-slate-500">
                      This is initially populated from the attendance calculation.
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-400">
                      Salary adjustment
                    </label>

                    <div className={`rounded-lg border px-4 py-3 text-lg font-bold ${
                      salaryChanged
                        ? "border-orange-500/30 bg-orange-500/10 text-orange-400"
                        : "border-slate-700 bg-slate-800/60 text-slate-400"
                    }`}>
                      {salaryChanged
                        ? `${adjustmentAmount > 0 ? "-" : "+"}${money(Math.abs(adjustmentAmount))}`
                        : "No adjustment"}
                    </div>
                  </div>
                </div>

                {salaryChanged && (
                  <div className="mt-5 rounded-xl border border-orange-500/30 bg-orange-500/10 p-4">
                    <label className="mb-2 block text-sm font-semibold text-orange-300">
                      Reason for salary adjustment *
                    </label>

                    <textarea
                      rows={3}
                      value={adjustmentReason}
                      onChange={(e) => setAdjustmentReason(e.target.value)}
                      placeholder="Mention why the earned salary was changed..."
                      className="w-full rounded-lg border border-slate-600 bg-[#0b1120] px-4 py-3 text-sm text-white outline-none focus:border-orange-400"
                    />

                    <p className="mt-2 text-xs text-orange-300/70">
                      A reason is mandatory whenever the earned salary differs from the calculated amount.
                    </p>
                  </div>
                )}
              </div>

              {/* DEDUCTIONS */}
              <div className="rounded-xl border border-slate-700 bg-[#101a2b] p-5">
                <h3 className="font-semibold text-white">
                  2. Salary deductions
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Change the percentage values according to your payroll policy.
                </p>

                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  {/* PF */}
                  <div className="rounded-xl border border-slate-700 bg-[#151f32] p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-white">
                        Provident Fund (PF)
                      </h4>
                      <span className="rounded-full bg-blue-500/10 px-2 py-1 text-xs text-blue-400">
                        Employee deduction
                      </span>
                    </div>

                    <label className="mb-2 mt-4 block text-sm text-slate-400">
                      PF percentage
                    </label>

                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={pfPercentage}
                        onChange={(e) => setPfPercentage(e.target.value)}
                        className="w-full rounded-lg border border-slate-600 bg-[#0b1120] px-4 py-3 pr-10 text-white outline-none focus:border-blue-500"
                      />
                      <span className="absolute right-4 top-3 text-slate-400">
                        %
                      </span>
                    </div>

                    <div className="mt-4 flex justify-between border-t border-slate-700 pt-3">
                      <span className="text-sm text-slate-400">
                        PF deduction
                      </span>
                      <strong className="text-lg text-red-400">
                        {money(pfAmount)}
                      </strong>
                    </div>
                  </div>

                  {/* ESI */}
                  <div className="rounded-xl border border-slate-700 bg-[#151f32] p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-white">
                        Employee State Insurance (ESI)
                      </h4>
                      <span className="rounded-full bg-purple-500/10 px-2 py-1 text-xs text-purple-400">
                        Employee deduction
                      </span>
                    </div>

                    <label className="mb-2 mt-4 block text-sm text-slate-400">
                      ESI percentage
                    </label>

                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={esiPercentage}
                        onChange={(e) => setEsiPercentage(e.target.value)}
                        className="w-full rounded-lg border border-slate-600 bg-[#0b1120] px-4 py-3 pr-10 text-white outline-none focus:border-blue-500"
                      />
                      <span className="absolute right-4 top-3 text-slate-400">
                        %
                      </span>
                    </div>

                    <div className="mt-4 flex justify-between border-t border-slate-700 pt-3">
                      <span className="text-sm text-slate-400">
                        ESI deduction
                      </span>
                      <strong className="text-lg text-red-400">
                        {money(esiAmount)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* FINAL SALARY */}
              <div className="rounded-xl border border-slate-700 bg-[#101a2b] p-5">
                <h3 className="font-semibold text-white">
                  3. Final payslip calculation
                </h3>

                <div className="mt-5 space-y-4">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">
                      Earned salary
                    </span>
                    <strong className="text-white">
                      {money(finalEarnedSalary)}
                    </strong>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">
                      PF ({Number(pfPercentage) || 0}%)
                    </span>
                    <strong className="text-red-400">
                      - {money(pfAmount)}
                    </strong>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400">
                      ESI ({Number(esiPercentage) || 0}%)
                    </span>
                    <strong className="text-red-400">
                      - {money(esiAmount)}
                    </strong>
                  </div>

                  {salaryChanged && (
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-400">
                        Salary adjustment
                      </span>
                      <strong className="text-orange-400">
                        {money(adjustmentAmount)}
                      </strong>
                    </div>
                  )}

                  <div className="flex justify-between gap-3 border-t border-slate-700 pt-4">
                    <span className="font-semibold text-slate-300">
                      Total deductions
                    </span>
                    <strong className="text-lg text-red-400">
                      {money(totalDeductions)}
                    </strong>
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
                  <p className="text-sm font-medium text-emerald-400">
                    Final take-home salary
                  </p>

                  <p className="mt-2 text-3xl font-bold text-white md:text-4xl">
                    {money(netSalary)}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    Earned salary minus PF and ESI employee deductions.
                  </p>
                </div>
              </div>

              {/* SAVE */}
          <div className="space-y-3">
    {saveError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            {saveError}
        </div>
    )}

    {saveSuccess && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-400">
            {saveSuccess}
        </div>
    )}

    <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-700 bg-[#101a2b] p-5 md:flex-row md:items-center">
        <div>
            <h3 className="font-semibold text-white">
                Ready to save payslip?
            </h3>
            <p className="mt-1 text-xs text-slate-400">
                The employee name, earnings, adjustment reason, PF, ESI and final salary will be saved.
            </p>

            {!isLastDayOfMonth && (
                <p className="mt-2 text-sm text-amber-400">
                    Payslip saving is locked. It will unlock on the last day
                    of {formatMonth(`${selectedMonth}-01`)}.
                </p>
            )}

            {isLastDayOfMonth && (
                <p className="mt-2 text-sm text-emerald-400">
                    Today is the last day of the month. Payslip saving is unlocked.
                </p>
            )}
        </div>

        <button
            onClick={savePayslip}
            disabled={
                !isLastDayOfMonth ||
                savingPayslip ||
                !validEarnedSalary ||
                !validPercentages ||
                netSalary < 0
            }
            className={`rounded-lg px-7 py-3 font-semibold text-white transition ${
                isLastDayOfMonth
                    ? "bg-emerald-600 hover:bg-emerald-500"
                    : "cursor-not-allowed bg-slate-700 opacity-50"
            }`}
        >
            {savingPayslip
                ? "Saving Payslip..."
                : isLastDayOfMonth
                    ? "Save Payslip"
                    : "Payslip Locked"}
        </button>
    </div>
</div>
            </section>
          </>
        )}
      </div>

      {/* ATTENDANCE POPUP */}
      {selectedDay && (
        <AttendanceModal
          day={selectedDay}
          detail={detail}
          loading={detailLoading}
          error={detailError}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
