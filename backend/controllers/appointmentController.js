const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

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

/**
 * GET /api/v1/appointments/my
 * Lists the logged-in patient's appointments sorted newest first.
 */
async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels the logged-in patient's own booked appointment.
 */
async function cancelAppointment(req, res, next) {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointment',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only booked appointments can be cancelled',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/status
 * Moves an appointment forward along: booked -> checked-in -> in-consultation -> completed.
 */
async function updateAppointmentStatus(req, res, next) {
  try {
    const { status: nextStatus } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    const allowedNext = NEXT_STATUS_MAP[appointment.status];
    if (!allowedNext || nextStatus !== allowedNext) {
      return res.status(400).json({
        success: false,
        message: allowedNext
          ? `Invalid status transition from '${appointment.status}'. Next allowed status is '${allowedNext}'`
          : `Cannot transition appointment from status '${appointment.status}'`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate('patientId', 'name email phone');
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/appointments
 * Lists appointments booked for the logged-in doctor, sorted newest first.
 */
async function getAllAppointments(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('name');
    const doctor = await Doctor.findOne({
      $or: [{ userId: req.user.id }, ...(user ? [{ name: user.name }] : [])],
    });

    if (!doctor) {
      return res.status(200).json({
        success: true,
        appointments: [],
      });
    }

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .sort({ date: -1, createdAt: -1 })
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  bookAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
