
import React, { useCallback, useEffect, useState } from "react";
const API_BASE = "https://ircshrmbackend.stackenzo.com";
// const API_BASE = "http://localhost:3002";
const PAYSLIP_API = `${API_BASE}/api/fill/getPayslips`;

const money = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Number(value || 0));

const formatMonth = (value) => {
    if (!value) return "-";

    const date = new Date(String(value).slice(0, 10) + "T00:00:00");

    return date.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
    });
};

const formatDate = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

function PayslipRow({ payslip, onClick }) {
    
    return (
        <tr
            onClick={onClick}
            className="cursor-pointer border-b border-slate-700/70 transition hover:bg-blue-500/10"
        >
            <td className="whitespace-nowrap px-5 py-4">
                <p className="font-semibold text-white">
                    {payslip.employee_name}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                    {payslip.employee_code}
                </p>
            </td>

            <td className="whitespace-nowrap px-5 py-4 text-slate-300">
                {formatMonth(payslip.pay_month)}
            </td>

            <td className="whitespace-nowrap px-5 py-4 font-semibold text-white">
                {money(payslip.earned_salary)}
            </td>

            <td className="whitespace-nowrap px-5 py-4 text-red-400">
                {money(payslip.total_deductions)}
            </td>

            <td className="whitespace-nowrap px-5 py-4 font-bold text-emerald-400">
                {money(payslip.net_salary)}
            </td>

            <td className="whitespace-nowrap px-5 py-4">
                <span className="rounded-full bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-400">
                    View payslip →
                </span>
            </td>
        </tr>
    );
}

// ============================================================
// A4 PAYSLIP PREVIEW
// ============================================================

function PayslipPreview({ payslip, onClose }) {
    if (!payslip) return null;

    const salary = Number(payslip.earned_salary || 0);
    const pf = Number(payslip.pf_amount || 0);
    const esi = Number(payslip.esi_amount || 0);
    const totalDeductions = Number(payslip.total_deductions || 0);
    const netSalary = Number(payslip.net_salary || 0);

    const adjustment = Number(
        payslip.salary_adjustment_amount || 0
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm md:p-6">
            <div className="flex max-h-[96vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#151f32]">

                {/* PREVIEW HEADER */}
                <div className="flex items-center justify-between border-b border-slate-700 px-5 py-4">
                    <div>
                        <h2 className="font-bold text-white">
                            Payslip Preview
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                            {payslip.employee_code} · {formatMonth(payslip.pay_month)}
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-600"
                    >
                        Close ✕
                    </button>
                </div>

                {/* PAYSLIP DOCUMENT */}
                <div className="overflow-y-auto bg-slate-200 p-3 md:p-8">
                    <div
                        className="mx-auto min-h-[1050px] w-full max-w-[794px] bg-white p-6 text-slate-900 shadow-xl md:p-12"
                    >
                        {/* COMPANY HEADER */}
                        <div className="border-b-2 border-slate-900 pb-5 text-center">
                            <h1 className="text-2xl font-extrabold uppercase tracking-wide">
                                Company Name
                            </h1>

                            <p className="mt-1 text-xs text-slate-500">
                                Company Address · Contact Information
                            </p>

                            <h2 className="mt-6 text-lg font-bold uppercase tracking-widest">
                                Salary Payslip
                            </h2>

                            <p className="mt-1 text-sm text-slate-600">
                                For the month of {formatMonth(payslip.pay_month)}
                            </p>
                        </div>

                        {/* EMPLOYEE INFORMATION */}
                        <div className="mt-8">
                            <h3 className="border-b border-slate-300 pb-2 text-sm font-bold uppercase">
                                Employee Information
                            </h3>

                            <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-4 text-sm">
                                <div>
                                    <p className="text-xs text-slate-500">
                                        Employee Name
                                    </p>
                                    <p className="mt-1 font-semibold">
                                        {payslip.employee_name}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-slate-500">
                                        Employee Code
                                    </p>
                                    <p className="mt-1 font-semibold">
                                        {payslip.employee_code}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-slate-500">
                                        Salary Month
                                    </p>
                                    <p className="mt-1 font-semibold">
                                        {formatMonth(payslip.pay_month)}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-slate-500">
                                        Payslip Created
                                    </p>
                                    <p className="mt-1 font-semibold">
                                        {formatDate(payslip.created_at)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* SALARY DETAILS */}
                        <div className="mt-9">
                            <h3 className="border-b border-slate-300 pb-2 text-sm font-bold uppercase">
                                Salary Details
                            </h3>

                            <table className="mt-4 w-full text-sm">
                                <thead>
                                    <tr className="border-b border-slate-300 bg-slate-100">
                                        <th className="px-3 py-3 text-left">
                                            Description
                                        </th>
                                        <th className="px-3 py-3 text-right">
                                            Amount
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    <tr className="border-b border-slate-200">
                                        <td className="px-3 py-4">
                                            Monthly Salary
                                        </td>
                                        <td className="px-3 py-4 text-right font-medium">
                                            {money(payslip.monthly_salary)}
                                        </td>
                                    </tr>

                                    <tr className="border-b border-slate-200">
                                        <td className="px-3 py-4">
                                            Earned Salary
                                        </td>
                                        <td className="px-3 py-4 text-right font-semibold">
                                            {money(salary)}
                                        </td>
                                    </tr>

                                    {payslip.salary_adjusted && (
                                        <tr className="border-b border-slate-200">
                                            <td className="px-3 py-4">
                                                Salary Adjustment
                                            </td>
                                            <td className="px-3 py-4 text-right">
                                                {money(adjustment)}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* DEDUCTIONS */}
                        <div className="mt-9">
                            <h3 className="border-b border-slate-300 pb-2 text-sm font-bold uppercase">
                                Deductions
                            </h3>

                            <table className="mt-4 w-full text-sm">
                                <thead>
                                    <tr className="border-b border-slate-300 bg-slate-100">
                                        <th className="px-3 py-3 text-left">
                                            Deduction
                                        </th>
                                        <th className="px-3 py-3 text-right">
                                            Rate
                                        </th>
                                        <th className="px-3 py-3 text-right">
                                            Amount
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    <tr className="border-b border-slate-200">
                                        <td className="px-3 py-4">
                                            Provident Fund (PF)
                                        </td>
                                        <td className="px-3 py-4 text-right">
                                            {payslip.pf_percentage}%
                                        </td>
                                        <td className="px-3 py-4 text-right">
                                            {money(pf)}
                                        </td>
                                    </tr>

                                    <tr className="border-b border-slate-200">
                                        <td className="px-3 py-4">
                                            Employee State Insurance (ESI)
                                        </td>
                                        <td className="px-3 py-4 text-right">
                                            {payslip.esi_percentage}%
                                        </td>
                                        <td className="px-3 py-4 text-right">
                                            {money(esi)}
                                        </td>
                                    </tr>

                                    <tr className="bg-slate-50 font-bold">
                                        <td colSpan="2" className="px-3 py-4">
                                            Total Deductions
                                        </td>
                                        <td className="px-3 py-4 text-right">
                                            {money(totalDeductions)}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* ADJUSTMENT REASON */}
                        {payslip.salary_adjusted && (
                            <div className="mt-8 rounded-lg border border-amber-300 bg-amber-50 p-4">
                                <h3 className="text-xs font-bold uppercase text-amber-900">
                                    Salary Adjustment Reason
                                </h3>

                                <p className="mt-2 whitespace-pre-wrap text-sm text-amber-900">
                                    {payslip.salary_adjustment_reason || "-"}
                                </p>
                            </div>
                        )}

                        {/* FINAL SALARY */}
                        <div className="mt-9 border-2 border-slate-900 p-5">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Net Salary Payable
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        After all listed deductions
                                    </p>
                                </div>

                                <p className="text-2xl font-extrabold">
                                    {money(netSalary)}
                                </p>
                            </div>
                        </div>

                        {/* ATTENDANCE SUMMARY */}
                        {payslip.attendance_summary &&
                            Object.keys(payslip.attendance_summary).length > 0 && (
                                <div className="mt-9">
                                    <h3 className="border-b border-slate-300 pb-2 text-sm font-bold uppercase">
                                        Attendance Summary
                                    </h3>

                                    <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
                                        {[
                                            ["Present Days", payslip.attendance_summary.present_days],
                                            ["Absent Days", payslip.attendance_summary.absent_days],
                                            ["LOP Days", payslip.attendance_summary.lop_days],
                                            ["Paid Leave", payslip.attendance_summary.paid_leave_days],
                                            ["Holidays", payslip.attendance_summary.holiday_days],
                                            ["Weekly Offs", payslip.attendance_summary.weekly_off_days]
                                        ].map(([label, value]) => (
                                            <div key={label}>
                                                <p className="text-xs text-slate-500">
                                                    {label}
                                                </p>
                                                <p className="mt-1 font-bold">
                                                    {value ?? 0}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                        {/* FOOTER */}
                        <div className="mt-20 border-t border-slate-300 pt-5 text-center">
                            <p className="text-xs text-slate-500">
                                This is a system-generated payslip.
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                                For any payroll queries, please contact the administration department.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ============================================================
// MAIN PAYSLIP VIEWER
// ============================================================

export default function PayslipViewer() {
    const [payslips, setPayslips] = useState([]);
    const [selectedPayslip, setSelectedPayslip] = useState(null);

    const [employeeCode, setEmployeeCode] = useState("");
    const [month, setMonth] = useState(() =>
        new Date().toISOString().slice(0, 7)
    );
    const [allMonths, setAllMonths] = useState(false);
    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const fetchPayslips = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: "20"
            });

            if (employeeCode.trim()) {
                params.set("employee_code", employeeCode.trim());
            }

            if (allMonths) {
                params.set("all_months", "true");
            } else {
                params.set("month", month);
            }

            if (search.trim()) {
                params.set("search", search.trim());
            }

            const response = await fetch(
                `${PAYSLIP_API}?${params.toString()}`,
                { credentials: "include" }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to fetch payslips.");
            }

            setPayslips(result.payslips || []);
            setPagination(result.pagination || {});
        } catch (err) {
            setError(err.message || "Unable to fetch payslips.");
            setPayslips([]);
        } finally {
            setLoading(false);
        }
    }, [employeeCode, month, allMonths, search, page]);

    useEffect(() => {
        fetchPayslips();
    }, [fetchPayslips]);

    const changeFilter = (callback) => {
        callback();
        setPage(1);
    };

    return (
        <div className="min-h-screen bg-[#0b1120] p-4 text-slate-100 md:p-7">
            <div className="mx-auto max-w-7xl space-y-6">

                {/* HEADER */}
                <div>
                    <h1 className="text-2xl font-bold text-white md:text-3xl">
                        Employee Payslips
                    </h1>
                    <p className="mt-1 text-sm text-slate-400">
                        View and inspect saved monthly employee payslips.
                    </p>
                </div>

                {/* FILTERS */}
                <div className="rounded-xl border border-slate-700 bg-[#151f32] p-5">
                    <h2 className="mb-4 font-semibold text-white">
                        Filter payslips
                    </h2>

                    <div className="grid gap-4 md:grid-cols-4">
                        <div>
                            <label className="mb-2 block text-sm text-slate-400">
                                Employee code
                            </label>

                            <input
                                value={employeeCode}
                                onChange={(e) =>
                                    changeFilter(() =>
                                        setEmployeeCode(e.target.value)
                                    )
                                }
                                placeholder="All employees"
                                className="w-full rounded-lg border border-slate-600 bg-[#101a2b] px-3 py-2.5 text-white outline-none focus:border-blue-500"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm text-slate-400">
                                Payroll month
                            </label>

                            <input
                                type="month"
                                value={month}
                                disabled={allMonths}
                                onChange={(e) =>
                                    changeFilter(() => setMonth(e.target.value))
                                }
                                className="w-full rounded-lg border border-slate-600 bg-[#101a2b] px-3 py-2.5 text-white outline-none disabled:opacity-40"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm text-slate-400">
                                Search employee
                            </label>

                            <input
                                value={search}
                                onChange={(e) =>
                                    changeFilter(() => setSearch(e.target.value))
                                }
                                placeholder="Name or employee code"
                                className="w-full rounded-lg border border-slate-600 bg-[#101a2b] px-3 py-2.5 text-white outline-none focus:border-blue-500"
                            />
                        </div>

                        <div className="flex flex-col justify-end gap-3">
                            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
                                <input
                                    type="checkbox"
                                    checked={allMonths}
                                    onChange={(e) =>
                                        changeFilter(() =>
                                            setAllMonths(e.target.checked)
                                        )
                                    }
                                    className="h-4 w-4 accent-blue-500"
                                />
                                Show all months
                            </label>

                            <button
                                onClick={() => {
                                    setPage(1);
                                    fetchPayslips();
                                }}
                                className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-500"
                            >
                                Refresh
                            </button>
                        </div>
                    </div>
                </div>

                {/* TABLE */}
                <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#151f32]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 p-5">
                        <div>
                            <h2 className="font-bold text-white">
                                Saved payslips
                            </h2>
                            <p className="mt-1 text-xs text-slate-400">
                                Click a payslip to view its full details.
                            </p>
                        </div>

                        <span className="rounded-full bg-slate-800 px-3 py-1.5 text-xs text-slate-300">
                            {pagination.total_records || 0} records
                        </span>
                    </div>

                    {error && (
                        <div className="m-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
                            {error}
                        </div>
                    )}

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px] text-left text-sm">
                            <thead className="bg-[#101a2b] text-xs uppercase tracking-wider text-slate-400">
                                <tr>
                                    <th className="px-5 py-4">Employee</th>
                                    <th className="px-5 py-4">Month</th>
                                    <th className="px-5 py-4">Earned salary</th>
                                    <th className="px-5 py-4">Deductions</th>
                                    <th className="px-5 py-4">Net salary</th>
                                    <th className="px-5 py-4">Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="6" className="p-12 text-center text-slate-400">
                                            Loading payslips...
                                        </td>
                                    </tr>
                                ) : payslips.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="p-12 text-center text-slate-400">
                                            No payslips found for the selected filters.
                                        </td>
                                    </tr>
                                ) : (
                                    payslips.map((item) => (
                                        <PayslipRow
                                            key={item.id}
                                            payslip={item}
                                            onClick={() => setSelectedPayslip(item)}
                                        />
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* PAGINATION */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-700 p-4">
                        <p className="text-xs text-slate-400">
                            Page {pagination.current_page || 1} of {pagination.total_pages || 1}
                        </p>

                        <div className="flex gap-2">
                            <button
                                disabled={page <= 1 || loading}
                                onClick={() => setPage((p) => p - 1)}
                                className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-white hover:bg-slate-700 disabled:opacity-30"
                            >
                                Previous
                            </button>

                            <button
                                disabled={
                                    loading ||
                                    page >= (pagination.total_pages || 1)
                                }
                                onClick={() => setPage((p) => p + 1)}
                                className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-white hover:bg-slate-700 disabled:opacity-30"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* PAYSLIP MODAL */}
            {selectedPayslip && (
                <PayslipPreview
                    payslip={selectedPayslip}
                    onClose={() => setSelectedPayslip(null)}
                />
            )}
        </div>
    );
}
