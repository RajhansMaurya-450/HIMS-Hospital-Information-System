
import { useCallback, useEffect, useState } from "react";
import {
  FiPlus,
  FiEye,
  FiDownload,
  FiCreditCard,
  FiX,
  FiTrash2,
} from "react-icons/fi";
import toast from "react-hot-toast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import api from "../services/api";
import {
  getBills,
  getBillById,
  createBill,
  recordPayment,
  getPayments,
} from "../services/billingService";

const categories = [
  "Consultation",
  "Room/Bed",
  "Procedure",
  "Lab",
  "Pharmacy",
  "Other",
];

const paymentModes = ["Cash", "Card", "UPI", "Bank Transfer"];

const emptyItem = {
  description: "",
  category: "Other",
  quantity: 1,
  unitPrice: "",
};

const initialPayment = {
  amount: "",
  paymentMode: "Cash",
  reference: "",
};

const Billing = () => {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentFilter, setPaymentFilter] = useState("");

  const [admissions, setAdmissions] = useState([]);
  const [admissionSearch, setAdmissionSearch] = useState("");
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [admissionLoading, setAdmissionLoading] = useState(false);
  const [showAdmissionResults, setShowAdmissionResults] = useState(false);

  const [showBillModal, setShowBillModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const [billForm, setBillForm] = useState({
    admission: "",
    items: [{ ...emptyItem }],
    discount: 0,
    tax: 0,
  });

  // Percentage presets; null means manual amount entry.
  const [discountPercent, setDiscountPercent] = useState(0);
  const [taxPercent, setTaxPercent] = useState(0);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [paymentForm, setPaymentForm] = useState(initialPayment);

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [billDetails, setBillDetails] = useState(null);
  const [payments, setPayments] = useState([]);

  // Fetch bills
  const fetchBills = useCallback(async () => {
    try {
      setLoading(true);

      const response = await getBills(
        paymentFilter ? { paymentStatus: paymentFilter } : {}
      );

      setBills(response.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to fetch bills");
    } finally {
      setLoading(false);
    }
  }, [paymentFilter]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  // Search active admissions with debounce
  useEffect(() => {
    if (
      !showBillModal ||
      selectedAdmission ||
      admissionSearch.trim().length < 2
    ) {
      setAdmissions([]);
      setAdmissionLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setAdmissionLoading(true);

        const response = await api.get("/admissions", {
          params: {
            status: "Admitted",
            search: admissionSearch.trim(),
            page: 1,
            limit: 10,
          },
        });

        setAdmissions(
          response.data.data || response.data.admissions || []
        );
      } catch (error) {
        toast.error("Failed to search admissions");
        setAdmissions([]);
      } finally {
        setAdmissionLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [admissionSearch, showBillModal, selectedAdmission]);

  // Open bill modal
  const openBillModal = () => {
    setBillForm({
      admission: "",
      items: [{ ...emptyItem }],
      discount: 0,
      tax: 0,
    });

    setDiscountPercent(0);
    setTaxPercent(0);

    setAdmissionSearch("");
    setSelectedAdmission(null);
    setAdmissions([]);
    setShowAdmissionResults(false);

    setShowBillModal(true);
  };

  // Bill item management
  const addItem = () => {
    setBillForm((prev) => ({
      ...prev,
      items: [...prev.items, { ...emptyItem }],
    }));
  };

  const removeItem = (index) => {
    setBillForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const updateItem = (index, field, value) => {
    setBillForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  // Calculations
  const subtotal = billForm.items.reduce((sum, item) => {
    return sum + Number(item.quantity || 0) * Number(item.unitPrice || 0);
  }, 0);

  const discount = Number(billForm.discount) || 0;
  const tax = Number(billForm.tax) || 0;
  const grandTotal = subtotal - discount + tax;

  // Recalculate percentage amounts when subtotal changes
  useEffect(() => {
    setBillForm((prev) => ({
      ...prev,
      discount:
        discountPercent === null
          ? prev.discount
          : Number(((subtotal * discountPercent) / 100).toFixed(2)),

      tax:
        taxPercent === null
          ? prev.tax
          : Number(((subtotal * taxPercent) / 100).toFixed(2)),
    }));
  }, [subtotal, discountPercent, taxPercent]);

  // Create bill
  const handleCreateBill = async (e) => {
    e.preventDefault();

    if (!billForm.admission) {
      toast.error("Please select an admission");
      return;
    }

    const validItems = billForm.items.every(
      (item) =>
        item.description.trim() &&
        Number.isInteger(Number(item.quantity)) &&
        Number(item.quantity) >= 1 &&
        item.unitPrice !== "" &&
        Number.isFinite(Number(item.unitPrice)) &&
        Number(item.unitPrice) >= 0
    );

    if (!validItems) {
      toast.error("Please enter valid details for all bill items");
      return;
    }

    if (
      !Number.isFinite(discount) ||
      !Number.isFinite(tax) ||
      discount < 0 ||
      tax < 0 ||
      discount > subtotal
    ) {
      toast.error("Please check discount and tax amounts");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        admission: billForm.admission,
        items: billForm.items.map((item) => ({
          description: item.description.trim(),
          category: item.category,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
        })),
        discount,
        tax,
      };

      await createBill(payload);

      toast.success("Bill created successfully");
      setShowBillModal(false);
      fetchBills();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create bill");
    } finally {
      setSaving(false);
    }
  };

  // Open payment modal
  const openPaymentModal = (bill) => {
    setSelectedBill(bill);

    setPaymentForm({
      ...initialPayment,
      amount: bill.balance,
    });

    setShowPaymentModal(true);
  };

  // Record payment
  const handleRecordPayment = async (e) => {
    e.preventDefault();

    const amount = Number(paymentForm.amount);

    if (!amount || amount <= 0) {
      toast.error("Enter a valid payment amount");
      return;
    }

    if (amount > selectedBill.balance) {
      toast.error("Payment cannot exceed outstanding balance");
      return;
    }

    try {
      setSaving(true);

      await recordPayment({
        bill: selectedBill._id,
        amount,
        paymentMode: paymentForm.paymentMode,
        reference: paymentForm.reference.trim(),
      });

      toast.success("Payment recorded successfully");

      setShowPaymentModal(false);
      setPaymentForm(initialPayment);
      setSelectedBill(null);

      fetchBills();
    } catch (error) {
      toast.error(error.response?.data?.message || "Payment failed");
    } finally {
      setSaving(false);
    }
  };

  // View bill and payment details
  const handleViewBill = async (id) => {
    try {
      const [billResponse, paymentResponse] = await Promise.all([
        getBillById(id),
        getPayments({ bill: id }),
      ]);

      setBillDetails(billResponse.data);
      setPayments(paymentResponse.data || []);
      setShowDetailsModal(true);
    } catch (error) {
      toast.error("Failed to load bill details");
    }
  };

  // Export PDF invoice
  const downloadInvoice = (bill) => {
    try {
      const doc = new jsPDF();

      const patient = bill.patient || {};
      const admission = bill.admission || {};

      const currency = (value) =>
        `Rs. ${Number(value || 0).toFixed(2)}`;

      // Hospital header
      doc.setFontSize(20);
      doc.setTextColor(30, 64, 175);
      doc.text("HOSPITAL MANAGEMENT SYSTEM", 105, 20, {
        align: "center",
      });

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text("PATIENT BILL / INVOICE", 105, 28, {
        align: "center",
      });

      doc.setDrawColor(30, 64, 175);
      doc.line(14, 34, 196, 34);

      // Invoice details
      doc.setTextColor(30);
      doc.setFontSize(10);

      doc.text(`Invoice ID: ${bill._id}`, 14, 44);
      doc.text(
        `Invoice Date: ${new Date(bill.createdAt).toLocaleDateString("en-IN")}`,
        14,
        51
      );

      // Patient details
      doc.setFontSize(12);
      doc.setTextColor(30, 64, 175);
      doc.text("Patient Details", 14, 65);

      doc.setFontSize(10);
      doc.setTextColor(40);

      doc.text(`Name: ${patient.name || "N/A"}`, 14, 73);
      doc.text(`UHID: ${patient.uhid || "N/A"}`, 14, 80);
      doc.text(`Phone: ${patient.phone || "N/A"}`, 14, 87);

      doc.text(
        `Admission Date: ${
          admission.admissionDate
            ? new Date(admission.admissionDate).toLocaleDateString("en-IN")
            : "N/A"
        }`,
        110,
        73
      );

      doc.text(`Admission ID: ${admission._id || "N/A"}`, 110, 80);

      // Item table
      autoTable(doc, {
        startY: 98,
        head: [[
          "Description",
          "Category",
          "Qty",
          "Unit Price",
          "Total",
        ]],
        body: bill.items.map((item) => [
          item.description,
          item.category,
          item.quantity,
          currency(item.unitPrice),
          currency(item.total),
        ]),
        theme: "grid",
        headStyles: {
          fillColor: [30, 64, 175],
        },
        styles: {
          fontSize: 9,
          cellPadding: 3,
        },
      });

      const finalY = doc.lastAutoTable.finalY + 12;

      // Bill summary
      doc.setFontSize(10);
      doc.setTextColor(40);

      doc.text("Subtotal:", 135, finalY);
      doc.text(currency(bill.subtotal), 195, finalY, {
        align: "right",
      });

      doc.text("Discount:", 135, finalY + 8);
      doc.text(currency(bill.discount), 195, finalY + 8, {
        align: "right",
      });

      doc.text("Tax:", 135, finalY + 16);
      doc.text(currency(bill.tax), 195, finalY + 16, {
        align: "right",
      });

      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");

      doc.text("Grand Total:", 135, finalY + 27);
      doc.text(currency(bill.grandTotal), 195, finalY + 27, {
        align: "right",
      });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);

      doc.text("Amount Paid:", 135, finalY + 37);
      doc.text(currency(bill.amountPaid), 195, finalY + 37, {
        align: "right",
      });

      doc.setTextColor(bill.balance > 0 ? 200 : 22, 60, 60);

      doc.text("Outstanding:", 135, finalY + 47);
      doc.text(currency(bill.balance), 195, finalY + 47, {
        align: "right",
      });

      doc.setTextColor(30);
      doc.setFont("helvetica", "bold");
      doc.text(`Payment Status: ${bill.paymentStatus}`, 14, finalY + 62);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(120);

      doc.text(
        "Thank you. Please retain this invoice for your records.",
        105,
        280,
        { align: "center" }
      );

      doc.save(`Invoice-${bill._id}.pdf`);

      toast.success("Invoice PDF downloaded");
    } catch (error) {
      toast.error("Failed to generate invoice PDF");
    }
  };

  const formatDate = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-IN");
  };

  const money = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const statusStyle = (value) => {
    if (value === "Paid") return "bg-green-100 text-green-700";
    if (value === "Partially Paid") return "bg-yellow-100 text-yellow-700";
    return "bg-red-100 text-red-700";
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Billing Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Generate invoices and manage patient payments.
          </p>
        </div>

        <button
          onClick={openBillModal}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium"
        >
          <FiPlus /> Generate Bill
        </button>
      </div>

      {/* Bill Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Total Bills",
            value: bills.length,
          },
          {
            label: "Pending / Partial",
            value: bills.filter((b) => b.paymentStatus !== "Paid").length,
          },
          {
            label: "Fully Paid",
            value: bills.filter((b) => b.paymentStatus === "Paid").length,
          },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-white border border-slate-200 rounded-xl p-5"
          >
            <p className="text-sm text-slate-500">{item.label}</p>
            <h2 className="text-2xl font-bold text-slate-800 mt-2">
              {item.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <label className="block text-sm font-medium mb-2">
          Filter by Payment Status
        </label>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="w-full md:w-72 border border-slate-300 rounded-lg px-3 py-2.5 text-sm"
        >
          <option value="">All Bills</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Partially Paid">Partially Paid</option>
          <option value="Paid">Paid</option>
        </select>
      </div>

      {/* Bills Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h2 className="font-semibold text-slate-800">Patient Bills</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-medium">Patient</th>
                <th className="px-5 py-3 font-medium">UHID</th>
                <th className="px-5 py-3 font-medium">Bill Date</th>
                <th className="px-5 py-3 font-medium">Total</th>
                <th className="px-5 py-3 font-medium">Paid</th>
                <th className="px-5 py-3 font-medium">Balance</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-slate-500">
                    Loading bills...
                  </td>
                </tr>
              ) : bills.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-10 text-slate-500">
                    No bills found.
                  </td>
                </tr>
              ) : (
                bills.map((bill) => (
                  <tr key={bill._id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-medium text-slate-800">
                      {bill.patient?.name || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {bill.patient?.uhid || "N/A"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(bill.createdAt)}
                    </td>

                    <td className="px-5 py-4 font-medium">
                      {money(bill.grandTotal)}
                    </td>

                    <td className="px-5 py-4 text-green-600">
                      {money(bill.amountPaid)}
                    </td>

                    <td className="px-5 py-4 text-red-600">
                      {money(bill.balance)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusStyle(bill.paymentStatus)}`}
                      >
                        {bill.paymentStatus}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleViewBill(bill._id)}
                          title="View details"
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        >
                          <FiEye />
                        </button>

                        <button
                          onClick={() => downloadInvoice(bill)}
                          title="Download PDF"
                          className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg"
                        >
                          <FiDownload />
                        </button>

                        {bill.balance > 0 && (
                          <button
                            onClick={() => openPaymentModal(bill)}
                            title="Record payment"
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                          >
                            <FiCreditCard />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generate Bill Modal */}
      {showBillModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">

            <div className="flex items-center justify-between p-5 border-b">
              <h2 className="text-lg font-semibold">Generate New Bill</h2>
              <button onClick={() => setShowBillModal(false)}>
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateBill} className="p-5 space-y-5">

              {/* Search Active Admission */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  Select Active Admission
                </label>

                <div className="relative">
                  <input
                    type="text"
                    value={admissionSearch}
                    onChange={(e) => {
                      setAdmissionSearch(e.target.value);
                      setSelectedAdmission(null);

                      setBillForm((prev) => ({
                        ...prev,
                        admission: "",
                      }));

                      setShowAdmissionResults(true);
                    }}
                    onFocus={() => setShowAdmissionResults(true)}
                    placeholder="Search by patient name or UHID..."
                    className="w-full border rounded-lg px-3 py-2.5 text-sm"
                    autoComplete="off"
                  />

                  {admissionLoading && (
                    <span className="absolute right-3 top-3 text-xs text-blue-600">
                      Searching...
                    </span>
                  )}

                  {showAdmissionResults &&
                    !selectedAdmission &&
                    admissionSearch.trim().length >= 2 && (
                      <div className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-56 overflow-y-auto">

                        {admissionLoading ? (
                          <p className="p-3 text-sm text-slate-500">
                            Searching admissions...
                          </p>
                        ) : admissions.length > 0 ? (
                          admissions.map((admission) => (
                            <button
                              key={admission._id}
                              type="button"
                              onClick={() => {
                                setSelectedAdmission(admission);

                                setBillForm((prev) => ({
                                  ...prev,
                                  admission: admission._id,
                                }));

                                setAdmissionSearch(
                                  `${admission.patient?.name || "Unknown"} (${admission.patient?.uhid || "N/A"})`
                                );

                                setShowAdmissionResults(false);
                              }}
                              className="w-full text-left px-3 py-3 hover:bg-blue-50 border-b last:border-b-0"
                            >
                              <p className="text-sm font-medium text-slate-800">
                                {admission.patient?.name || "Unknown Patient"}
                              </p>

                              <p className="text-xs text-slate-500 mt-1">
                                UHID: {admission.patient?.uhid || "N/A"}
                                {" | "}
                                Bed: {admission.bed?.bedNumber || "N/A"}
                              </p>

                              <p className="text-xs text-green-600 mt-1">
                                Active Admission
                              </p>
                            </button>
                          ))
                        ) : (
                          <p className="p-3 text-sm text-slate-500">
                            No matching active admissions found.
                          </p>
                        )}
                      </div>
                    )}
                </div>

                {selectedAdmission && (
                  <div className="mt-2 flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-3">
                    <div>
                      <p className="text-sm font-medium text-green-800">
                        {selectedAdmission.patient?.name}
                      </p>

                      <p className="text-xs text-green-700">
                        UHID: {selectedAdmission.patient?.uhid}
                        {" | "}
                        Bed: {selectedAdmission.bed?.bedNumber || "N/A"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAdmission(null);
                        setAdmissionSearch("");
                        setAdmissions([]);

                        setBillForm((prev) => ({
                          ...prev,
                          admission: "",
                        }));
                      }}
                      className="text-red-500 text-sm font-medium"
                    >
                      Change
                    </button>
                  </div>
                )}

                <p className="text-xs text-slate-400 mt-1">
                  Type at least 2 characters to search active admissions.
                </p>
              </div>

              {/* Items */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-semibold text-slate-800">
                    Bill Items
                  </h3>

                  <button
                    type="button"
                    onClick={addItem}
                    className="text-sm text-blue-600 font-medium"
                  >
                    + Add Item
                  </button>
                </div>

                <div className="space-y-3">
                  {billForm.items.map((item, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-1 md:grid-cols-12 gap-2 border rounded-lg p-3"
                    >
                      <div className="md:col-span-4">
                        <label className="text-xs text-slate-500">
                          Description
                        </label>

                        <input
                          value={item.description}
                          onChange={(e) =>
                            updateItem(index, "description", e.target.value)
                          }
                          placeholder="Enter item description"
                          className="w-full border rounded-lg px-2.5 py-2 text-sm mt-1"
                          required
                        />
                      </div>

                      <div className="md:col-span-3">
                        <label className="text-xs text-slate-500">
                          Category
                        </label>

                        <select
                          value={item.category}
                          onChange={(e) =>
                            updateItem(index, "category", e.target.value)
                          }
                          className="w-full border rounded-lg px-2.5 py-2 text-sm mt-1"
                        >
                          {categories.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-xs text-slate-500">
                          Quantity
                        </label>

                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(index, "quantity", e.target.value)
                          }
                          className="w-full border rounded-lg px-2.5 py-2 text-sm mt-1"
                          required
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-xs text-slate-500">
                          Unit Price
                        </label>

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateItem(index, "unitPrice", e.target.value)
                          }
                          placeholder="0.00"
                          className="w-full border rounded-lg px-2.5 py-2 text-sm mt-1"
                          required
                        />
                      </div>

                      <div className="md:col-span-1 flex items-end justify-center">
                        <button
                          type="button"
                          disabled={billForm.items.length === 1}
                          onClick={() => removeItem(index)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-30"
                        >
                          <FiTrash2 />
                        </button>
                      </div>

                      <div className="md:col-span-12 text-right text-sm font-medium text-slate-600">
                        Item Total: {money(
                          Number(item.quantity || 0) *
                          Number(item.unitPrice || 0)
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Discount and Tax */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                {/* Discount */}
                <div className="border border-slate-200 rounded-xl p-4">
                  <label className="block text-sm font-semibold mb-3">
                    Discount
                  </label>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {[0, 5, 10, 15, 20].map((percent) => (
                      <button
                        key={percent}
                        type="button"
                        onClick={() => setDiscountPercent(percent)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition ${
                          discountPercent === percent
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-slate-600 border-slate-300 hover:bg-blue-50"
                        }`}
                      >
                        {percent}%
                      </button>
                    ))}
                  </div>

                  <label className="block text-xs text-slate-500 mb-1">
                    Discount Amount (₹)
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={billForm.discount}
                    onChange={(e) => {
                      setDiscountPercent(null);

                      setBillForm((prev) => ({
                        ...prev,
                        discount: e.target.value,
                      }));
                    }}
                    className="w-full border rounded-lg px-3 py-2.5 text-sm"
                  />

                  {discountPercent !== null && (
                    <p className="text-xs text-blue-600 mt-2">
                      {discountPercent}% of {money(subtotal)}
                    </p>
                  )}
                </div>

                {/* Tax */}
                <div className="border border-slate-200 rounded-xl p-4">
                  <label className="block text-sm font-semibold mb-3">
                    Tax
                  </label>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {[0, 5, 12, 18].map((percent) => (
                      <button
                        key={percent}
                        type="button"
                        onClick={() => setTaxPercent(percent)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition ${
                          taxPercent === percent
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-slate-600 border-slate-300 hover:bg-blue-50"
                        }`}
                      >
                        {percent}%
                      </button>
                    ))}
                  </div>

                  <label className="block text-xs text-slate-500 mb-1">
                    Tax Amount (₹)
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={billForm.tax}
                    onChange={(e) => {
                      setTaxPercent(null);

                      setBillForm((prev) => ({
                        ...prev,
                        tax: e.target.value,
                      }));
                    }}
                    className="w-full border rounded-lg px-3 py-2.5 text-sm"
                  />

                  {taxPercent !== null && (
                    <p className="text-xs text-blue-600 mt-2">
                      {taxPercent}% of {money(subtotal)}
                    </p>
                  )}
                </div>
              </div>

              {/* Calculation Summary */}
              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>{money(subtotal)}</span>
                </div>

                <div className="flex justify-between text-sm">
                  <span>Discount</span>
                  <span>{money(discount)}</span>
                </div>

                <div className="flex justify-between text-sm">
                  <span>Tax</span>
                  <span>{money(tax)}</span>
                </div>

                <div className="flex justify-between border-t pt-3 font-bold text-lg">
                  <span>Grand Total</span>
                  <span className="text-blue-700">
                    {money(grandTotal)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowBillModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !billForm.admission}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Bill"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedBill && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">

            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-lg font-semibold">Record Payment</h2>
              <button onClick={() => setShowPaymentModal(false)}>
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="p-5 space-y-4">
              <div className="bg-slate-50 rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Bill Total</span>
                  <strong>{money(selectedBill.grandTotal)}</strong>
                </div>

                <div className="flex justify-between">
                  <span>Already Paid</span>
                  <strong className="text-green-600">
                    {money(selectedBill.amountPaid)}
                  </strong>
                </div>

                <div className="flex justify-between border-t pt-2">
                  <span>Outstanding</span>
                  <strong className="text-red-600">
                    {money(selectedBill.balance)}
                  </strong>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Payment Amount (₹)
                </label>

                <input
                  type="number"
                  min="0.01"
                  max={selectedBill.balance}
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      amount: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Payment Mode
                </label>

                <select
                  value={paymentForm.paymentMode}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      paymentMode: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                >
                  {paymentModes.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Transaction Reference (Optional)
                </label>

                <input
                  value={paymentForm.reference}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      reference: e.target.value,
                    })
                  }
                  placeholder="Enter transaction reference"
                  className="w-full border rounded-lg px-3 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm disabled:opacity-50"
                >
                  {saving ? "Recording..." : "Record Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bill Details and Payment History */}
      {showDetailsModal && billDetails && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

            <div className="flex justify-between items-center p-5 border-b">
              <h2 className="text-lg font-semibold">Bill Details</h2>

              <button onClick={() => setShowDetailsModal(false)}>
                <FiX size={20} />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Patient</p>
                  <p className="font-medium">
                    {billDetails.patient?.name || "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">UHID</p>
                  <p className="font-medium">
                    {billDetails.patient?.uhid || "N/A"}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Bill Date</p>
                  <p className="font-medium">
                    {formatDate(billDetails.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Payment Status</p>
                  <span className={`inline-block px-2 py-1 rounded-full text-xs ${statusStyle(billDetails.paymentStatus)}`}>
                    {billDetails.paymentStatus}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Bill Items</h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="text-left p-2">Description</th>
                        <th className="text-left p-2">Category</th>
                        <th className="text-right p-2">Qty</th>
                        <th className="text-right p-2">Total</th>
                      </tr>
                    </thead>

                    <tbody>
                      {billDetails.items.map((item, index) => (
                        <tr key={index} className="border-b">
                          <td className="p-2">{item.description}</td>
                          <td className="p-2">{item.category}</td>
                          <td className="p-2 text-right">{item.quantity}</td>
                          <td className="p-2 text-right">
                            {money(item.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-slate-50 rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <strong>{money(billDetails.subtotal)}</strong>
                </div>

                <div className="flex justify-between">
                  <span>Discount</span>
                  <strong>{money(billDetails.discount)}</strong>
                </div>

                <div className="flex justify-between">
                  <span>Tax</span>
                  <strong>{money(billDetails.tax)}</strong>
                </div>

                <div className="flex justify-between border-t pt-2">
                  <span>Grand Total</span>
                  <strong>{money(billDetails.grandTotal)}</strong>
                </div>

                <div className="flex justify-between">
                  <span>Paid</span>
                  <strong className="text-green-600">
                    {money(billDetails.amountPaid)}
                  </strong>
                </div>

                <div className="flex justify-between">
                  <span>Outstanding</span>
                  <strong className="text-red-600">
                    {money(billDetails.balance)}
                  </strong>
                </div>
              </div>

              {/* Payment History */}
              <div>
                <h3 className="font-semibold mb-3">Payment History</h3>

                {payments.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No payments recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {payments.map((payment) => (
                      <div
                        key={payment._id}
                        className="border rounded-lg p-3 flex justify-between items-center"
                      >
                        <div>
                          <p className="text-sm font-medium">
                            {payment.paymentMode}
                          </p>

                          <p className="text-xs text-slate-500">
                            {formatDate(payment.paymentDate)}
                            {payment.reference
                              ? ` | Ref: ${payment.reference}`
                              : ""}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="font-semibold text-green-600">
                            {money(payment.amount)}
                          </p>

                          <p className="text-xs text-slate-500">
                            {payment.status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => downloadInvoice(billDetails)}
                  className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm"
                >
                  <FiDownload /> Download Invoice PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Billing;
