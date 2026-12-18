require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");

const User = require("../models/User");
const Patient = require("../models/Patient");
const Doctor = require("../models/Doctor");
const Bed = require("../models/Bed");
const Appointment = require("../models/Appointment");
const Consultation = require("../models/Consultation");
const Admission = require("../models/Admission");
const Bill = require("../models/Bill");
const Payment = require("../models/Payment");
const Discharge = require("../models/Discharge");

const daysFromNow = (offsetDays, hour = 10, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  date.setHours(hour, minute, 0, 0);
  return date;
};

const PATIENT_SEED = [
  { name: "Aarav Sharma", age: 34, gender: "Male", phone: "9876501001", address: "12 MG Road, Sector 14, Gurugram", emergencyContact: "9876502001" },
  { name: "Priya Verma", age: 29, gender: "Female", phone: "9876501002", address: "45 Civil Lines, Jaipur", emergencyContact: "9876502002" },
  { name: "Rohan Mehta", age: 42, gender: "Male", phone: "9876501003", address: "78 Nehru Nagar, Pune", emergencyContact: "9876502003" },
  { name: "Sneha Nair", age: 25, gender: "Female", phone: "9876501004", address: "19 Marine Drive, Kochi", emergencyContact: "9876502004" },
  { name: "Vikram Singh", age: 58, gender: "Male", phone: "9876501005", address: "104 Rajpur Road, Dehradun", emergencyContact: "9876502005" },
  { name: "Ananya Gupta", age: 31, gender: "Female", phone: "9876501006", address: "23 Park Street, Kolkata", emergencyContact: "9876502006" },
  { name: "Karan Malhotra", age: 47, gender: "Male", phone: "9876501007", address: "88 Model Town, Ludhiana", emergencyContact: "9876502007" },
  { name: "Meera Iyer", age: 63, gender: "Female", phone: "9876501008", address: "15 Adyar Main Rd, Chennai", emergencyContact: "9876502008" },
  { name: "Siddharth Joshi", age: 22, gender: "Male", phone: "9876501009", address: "61 Kothrud, Pune", emergencyContact: "9876502009" },
  { name: "Divya Kulkarni", age: 38, gender: "Female", phone: "9876501010", address: "34 Jayanagar, Bengaluru", emergencyContact: "9876502010" },
  { name: "Arjun Reddy", age: 51, gender: "Male", phone: "9876501011", address: "9 Jubilee Hills, Hyderabad", emergencyContact: "9876502011" },
  { name: "Neha Kapoor", age: 27, gender: "Female", phone: "9876501012", address: "72 Lajpat Nagar, New Delhi", emergencyContact: "9876502012" },
  { name: "Manish Tiwari", age: 44, gender: "Male", phone: "9876501013", address: "18 Gomti Nagar, Lucknow", emergencyContact: "9876502013" },
  { name: "Pooja Deshmukh", age: 36, gender: "Female", phone: "9876501014", address: "55 Shivaji Nagar, Nagpur", emergencyContact: "9876502014" },
  { name: "Rahul Chatterjee", age: 67, gender: "Male", phone: "9876501015", address: "40 Salt Lake, Kolkata", emergencyContact: "9876502015" },
  { name: "Kavita Bansal", age: 49, gender: "Female", phone: "9876501016", address: "29 Sector 17, Chandigarh", emergencyContact: "9876502016" },
  { name: "Aditya Rao", age: 19, gender: "Male", phone: "9876501017", address: "11 Indiranagar, Bengaluru", emergencyContact: "9876502017" },
  { name: "Ritu Saxena", age: 54, gender: "Female", phone: "9876501018", address: "66 Alkapuri, Vadodara", emergencyContact: "9876502018" },
  { name: "Deepak Chauhan", age: 40, gender: "Male", phone: "9876501019", address: "77 Vaishali Nagar, Jaipur", emergencyContact: "9876502019" },
  { name: "Swati Mishra", age: 33, gender: "Female", phone: "9876501020", address: "52 Saket, New Delhi", emergencyContact: "9876502020" },
  { name: "Nikhil Agarwal", age: 28, gender: "Male", phone: "9876501021", address: "31 Vijay Nagar, Indore", emergencyContact: "9876502021" },
  { name: "Shreya Menon", age: 45, gender: "Female", phone: "9876501022", address: "84 Panampilly Nagar, Kochi", emergencyContact: "9876502022" },
  { name: "Harsh Vardhan", age: 71, gender: "Male", phone: "9876501023", address: "14 Boring Road, Patna", emergencyContact: "9876502023", isActive: false },
  { name: "Geeta Joshi", age: 60, gender: "Female", phone: "9876501024", address: "22 Sadar Bazar, Agra", emergencyContact: "9876502024", isActive: false },
  { name: "Tarun Bhatia", age: 37, gender: "Male", phone: "9876501025", address: "90 Rohini Sector 9, Delhi", emergencyContact: "9876502025", isActive: false },
];

const DOCTOR_SEED = [
  { name: "Dr. Rajesh Khanna", department: "Cardiology", speciality: "Interventional Cardiology", phone: "9811001001", available: true },
  { name: "Dr. Sunita Rao", department: "Cardiology", speciality: "Clinical Cardiology", phone: "9811001002", available: true },
  { name: "Dr. Amitabh Kulkarni", department: "Orthopedics", speciality: "Joint Replacement", phone: "9811001003", available: true },
  { name: "Dr. Shalini Menon", department: "Orthopedics", speciality: "Sports Medicine", phone: "9811001004", available: true },
  { name: "Dr. Vivek Malhotra", department: "General Medicine", speciality: "Internal Medicine", phone: "9811001005", available: true },
  { name: "Dr. Anjali Deshpande", department: "General Medicine", speciality: "Diabetology", phone: "9811001006", available: true },
  { name: "Dr. Pradeep Verma", department: "Pediatrics", speciality: "Neonatology", phone: "9811001007", available: true },
  { name: "Dr. Kavya Krishnan", department: "Pediatrics", speciality: "Pediatric Care", phone: "9811001008", available: false },
  { name: "Dr. Sanjay Mukherjee", department: "Neurology", speciality: "Stroke & Neurocare", phone: "9811001009", available: true },
  { name: "Dr. Nidhi Kapoor", department: "Neurology", speciality: "Epilepsy & Movement", phone: "9811001010", available: true },
  { name: "Dr. Harshvardhan Jain", department: "General Medicine", speciality: "Infectious Diseases", phone: "9811001011", available: true },
  { name: "Dr. Meenakshi Iyer", department: "Cardiology", speciality: "Echocardiography", phone: "9811001012", available: true },
  { name: "Dr. Rohit Sengupta", department: "Orthopedics", speciality: "Spine Surgery", phone: "9811001013", available: false },
  { name: "Dr. Alok Pandey", department: "General Medicine", speciality: "Family Medicine", phone: "9811001014", available: false, isActive: false },
  { name: "Dr. Rekha Nambiar", department: "Pediatrics", speciality: "Adolescent Health", phone: "9811001015", available: false, isActive: false },
];

const BED_SEED = [
  { bedNumber: "G-101", ward: "General Ward A", bedType: "General", status: "Occupied" },
  { bedNumber: "G-102", ward: "General Ward A", bedType: "General", status: "Occupied" },
  { bedNumber: "G-103", ward: "General Ward A", bedType: "General", status: "Available" },
  { bedNumber: "G-104", ward: "General Ward A", bedType: "General", status: "Available" },
  { bedNumber: "G-105", ward: "General Ward B", bedType: "General", status: "Available" },
  { bedNumber: "G-106", ward: "General Ward B", bedType: "General", status: "Cleaning" },
  { bedNumber: "G-107", ward: "General Ward B", bedType: "General", status: "Available" },
  { bedNumber: "G-108", ward: "General Ward B", bedType: "General", status: "Maintenance" },
  { bedNumber: "S-201", ward: "Semi-Private Wing", bedType: "Semi-Private", status: "Occupied" },
  { bedNumber: "S-202", ward: "Semi-Private Wing", bedType: "Semi-Private", status: "Available" },
  { bedNumber: "S-203", ward: "Semi-Private Wing", bedType: "Semi-Private", status: "Available" },
  { bedNumber: "S-204", ward: "Semi-Private Wing", bedType: "Semi-Private", status: "Available" },
  { bedNumber: "S-205", ward: "Semi-Private Wing", bedType: "Semi-Private", status: "Cleaning" },
  { bedNumber: "S-206", ward: "Semi-Private Wing", bedType: "Semi-Private", status: "Available" },
  { bedNumber: "P-301", ward: "Private Suites", bedType: "Private", status: "Occupied" },
  { bedNumber: "P-302", ward: "Private Suites", bedType: "Private", status: "Available" },
  { bedNumber: "P-303", ward: "Private Suites", bedType: "Private", status: "Available" },
  { bedNumber: "P-304", ward: "Private Suites", bedType: "Private", status: "Available" },
  { bedNumber: "P-305", ward: "Private Suites", bedType: "Private", status: "Available" },
  { bedNumber: "I-401", ward: "ICU Block 1", bedType: "ICU", status: "Occupied" },
  { bedNumber: "I-402", ward: "ICU Block 1", bedType: "ICU", status: "Occupied" },
  { bedNumber: "I-403", ward: "ICU Block 1", bedType: "ICU", status: "Available" },
  { bedNumber: "I-404", ward: "ICU Block 2", bedType: "ICU", status: "Available" },
  { bedNumber: "I-405", ward: "ICU Block 2", bedType: "ICU", status: "Maintenance" },
];

const seedData = async () => {
  const force = process.argv.includes("--force");

  try {
    await connectDB();

    const adminUser = await User.findOne({ role: "admin" });
    const receptionUser = await User.findOne({ role: "reception" });

    if (!adminUser) {
      console.error("Admin user not found. Run 'npm run seed' first.");
      await mongoose.connection.close();
      process.exit(1);
    }

    const existingPatients = await Patient.countDocuments();
    if (existingPatients > 0 && !force) {
      console.log(
        "Dummy data already exists. Run 'node seed/seedData.js --force' to reset and re-seed."
      );
      await mongoose.connection.close();
      process.exit(0);
    }

    if (force) {
      await Promise.all([
        Discharge.deleteMany({}),
        Payment.deleteMany({}),
        Bill.deleteMany({}),
        Admission.deleteMany({}),
        Consultation.deleteMany({}),
        Appointment.deleteMany({}),
        Bed.deleteMany({}),
        Doctor.deleteMany({}),
        Patient.deleteMany({}),
      ]);
      console.log("Cleared existing clinical dummy data.");
    }

    const patients = [];
    for (const item of PATIENT_SEED) {
      const patient = await Patient.create(item);
      patients.push(patient);
    }

    const doctors = await Doctor.insertMany(DOCTOR_SEED);
    const activeDoctors = doctors.filter((d) => d.isActive);

    const beds = await Bed.insertMany(BED_SEED);

    const appointmentStatuses = [
      "Completed", "Completed", "Completed", "Completed", "Completed",
      "Completed", "Completed", "Completed", "Completed", "Completed",
      "Booked", "Booked", "Booked", "Booked",
      "Confirmed", "Confirmed", "Confirmed", "Confirmed",
      "Checked-in", "Checked-in", "Checked-in",
      "Cancelled", "Cancelled", "Cancelled",
    ];

    const reasons = [
      "Routine cardiac checkup",
      "Persistent knee pain",
      "High fever and fatigue",
      "Migraine follow-up",
      "Post-operative review",
      "Blood pressure monitoring",
      "Chest discomfort evaluation",
      "Pediatric wellness visit",
    ];

    const timeSlots = [
      "09:30 AM", "10:00 AM", "10:30 AM", "11:15 AM",
      "12:00 PM", "02:30 PM", "03:45 PM", "05:00 PM",
    ];

    const appointmentPayloads = appointmentStatuses.map((status, idx) => {
      const patient = patients[idx % 22];
      const doctor = activeDoctors[idx % activeDoctors.length];
      const dayOffset = idx < 10 ? -(idx + 1) : idx < 18 ? 0 : idx - 17;

      return {
        patient: patient._id,
        doctor: doctor._id,
        department: doctor.department,
        date: daysFromNow(dayOffset, 9 + (idx % 8), (idx % 2) * 30),
        time: timeSlots[idx % timeSlots.length],
        reason: reasons[idx % reasons.length],
        status,
      };
    });

    const appointments = await Appointment.insertMany(appointmentPayloads);

    const completedAppointments = appointments.filter((a) => a.status === "Completed");
    const consultationPayloads = completedAppointments.map((appt, idx) => ({
      appointment: appt._id,
      patient: appt.patient,
      doctor: appt.doctor,
      symptoms: "Fatigue, mild headache, and intermittent discomfort",
      diagnosis: idx % 2 === 0 ? "Essential Hypertension" : "Acute Viral Syndrome",
      notes: "Advise hydration, salt restriction, and 1-week follow-up.",
      prescription: [
        {
          medicine: idx % 2 === 0 ? "Amlodipine 5mg" : "Paracetamol 650mg",
          dosage: "1 tablet",
          duration: "5 days",
          instructions: "After meals",
        },
        {
          medicine: "Pantoprazole 40mg",
          dosage: "1 tablet",
          duration: "5 days",
          instructions: "Before breakfast",
        },
      ],
      consultationDate: appt.date,
    }));
    await Consultation.insertMany(consultationPayloads);

    const occupiedBeds = beds.filter((b) => b.status === "Occupied");
    const freeBeds = beds.filter((b) => b.status === "Available");

    const admissionPayloads = [];
    for (let i = 0; i < 6; i++) {
      const doctor = activeDoctors[i % activeDoctors.length];
      admissionPayloads.push({
        patient: patients[i]._id,
        doctor: doctor._id,
        bed: occupiedBeds[i]._id,
        department: doctor.department,
        admissionDate: daysFromNow(-(i + 1), 11, 0),
        reason: "Inpatient observation and stabilization",
        status: "Admitted",
        dischargeDate: null,
      });
    }

    for (let i = 0; i < 6; i++) {
      const doctor = activeDoctors[(i + 3) % activeDoctors.length];
      admissionPayloads.push({
        patient: patients[i + 6]._id,
        doctor: doctor._id,
        bed: freeBeds[i]._id,
        department: doctor.department,
        admissionDate: daysFromNow(-(i + 10), 10, 0),
        reason: "Scheduled inpatient procedure and recovery",
        status: "Discharged",
        dischargeDate: daysFromNow(-(i + 5), 16, 0),
      });
    }

    const admissions = await Admission.insertMany(admissionPayloads);

    const paymentModes = ["UPI", "Card", "Cash", "Bank Transfer"];
    const bills = [];
    const paymentPayloads = [];

    for (let i = 0; i < admissions.length; i++) {
      const adm = admissions[i];
      const roomRate = i % 3 === 0 ? 4500 : 2500;
      const items = [
        {
          description: "Room & Nursing Charges",
          category: "Room/Bed",
          quantity: 2,
          unitPrice: roomRate,
          total: roomRate * 2,
        },
        {
          description: "Specialist Consultation",
          category: "Consultation",
          quantity: 2,
          unitPrice: 800,
          total: 1600,
        },
        {
          description: "Diagnostic Lab Panel",
          category: "Lab",
          quantity: 1,
          unitPrice: 1400,
          total: 1400,
        },
      ];

      const subtotal = items.reduce((sum, item) => sum + item.total, 0);
      const discount = i % 4 === 0 ? 500 : 0;
      const tax = 0;
      const grandTotal = subtotal - discount + tax;

      let amountPaid = 0;
      let paymentStatus = "Unpaid";

      if (adm.status === "Discharged" || i === 0) {
        amountPaid = grandTotal;
        paymentStatus = "Paid";
      } else if (i % 2 === 1) {
        amountPaid = Math.round(grandTotal / 2);
        paymentStatus = "Partially Paid";
      }

      const bill = await Bill.create({
        patient: adm.patient,
        admission: adm._id,
        items,
        subtotal,
        discount,
        tax,
        grandTotal,
        amountPaid,
        balance: grandTotal - amountPaid,
        paymentStatus,
      });

      bills.push(bill);

      if (amountPaid > 0) {
        paymentPayloads.push({
          bill: bill._id,
          patient: adm.patient,
          amount: amountPaid,
          paymentMode: paymentModes[i % paymentModes.length],
          reference: `TXN-${202600 + i}`,
          paymentDate: daysFromNow(-1, 14, 15),
          status: "Successful",
        });
      }
    }

    await Payment.insertMany(paymentPayloads);

    const initiatorId = (receptionUser || adminUser)._id;
    const dischargePayloads = [
      ...admissions.slice(0, 2).map((adm) => ({
        admission: adm._id,
        patient: adm.patient,
        dischargeDate: null,
        diagnosis: "Stable for step-down care",
        summary: "Patient responded well to inpatient management.",
        advice: "Continue prescribed oral medication for 7 days.",
        followUp: "OPD review after 7 days",
        status: "Initiated",
        initiatedBy: initiatorId,
        finalisedBy: null,
      })),
      ...admissions.slice(6, 10).map((adm) => ({
        admission: adm._id,
        patient: adm.patient,
        dischargeDate: adm.dischargeDate,
        diagnosis: "Recovered post-procedure",
        summary: "Vitals stable at discharge; wound clean and dry.",
        advice: "Avoid strenuous activity for 2 weeks.",
        followUp: "Follow-up in OPD after 10 days",
        status: "Discharged",
        initiatedBy: initiatorId,
        finalisedBy: adminUser._id,
      })),
    ];

    await Discharge.insertMany(dischargePayloads);

    console.log("Dummy data seeded successfully:");
    console.log(`- Patients: ${patients.length}`);
    console.log(`- Doctors: ${doctors.length}`);
    console.log(`- Beds: ${beds.length}`);
    console.log(`- Appointments: ${appointments.length}`);
    console.log(`- Consultations: ${consultationPayloads.length}`);
    console.log(`- Admissions: ${admissions.length}`);
    console.log(`- Bills: ${bills.length}`);
    console.log(`- Payments: ${paymentPayloads.length}`);
    console.log(`- Discharges: ${dischargePayloads.length}`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Dummy data seeding failed:", error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedData();
