const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');

const doctorCache = new NodeCache({ stdTTL: 60 });
const DOCTORS_CACHE_KEY = 'doctors:all';

/**
 * GET /api/v1/doctors
 * Lists all doctors with 60s in-memory caching and X-Cache header.
 */
async function getDoctors(req, res, next) {
  try {
    const cached = doctorCache.get(DOCTORS_CACHE_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cached,
      });
    }

    const doctors = await Doctor.find().lean();
    doctorCache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/doctors/:id
 * Toggles a doctor's isAvailable flag and invalidates the doctors cache.
 */
async function toggleDoctorAvailability(req, res, next) {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
}

function clearDoctorCache() {
  doctorCache.del(DOCTORS_CACHE_KEY);
}

module.exports = { getDoctors, toggleDoctorAvailability, clearDoctorCache };
