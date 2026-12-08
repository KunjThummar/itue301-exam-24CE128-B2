const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');

/**
 * POST /api/v1/appointments
 * Books an appointment for the logged-in patient.
 */
async function bookAppointment(req, res, next) {
  try {
    const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
    const bookingDate = req.normalizedDate;

    // (a) Check doctor exists and is available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Doctor does not exist or is currently unavailable',
      });
    }

    // (b) Check for slot clash (non-cancelled appointment for same doctor, date, timeSlot)
    const existing = await Appointment.findOne({
      doctorId,
      date: bookingDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor',
      });
    }

    // (c) Compute fee on server (80% rounded to nearest rupee for video visits)
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    // (d) Generate unique appointmentNo
    const randomDigits = Math.floor(100 + Math.random() * 900);
    const appointmentNo = `MS${Date.now()}${randomDigits}`;

    // (e) Save appointment and return 201
    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: bookingDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    // Emit background reminder event without blocking the HTTP response
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: bookingDate.toISOString().split('T')[0],
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { bookAppointment };
