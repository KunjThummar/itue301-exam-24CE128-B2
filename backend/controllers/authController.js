const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { clearDoctorCache } = require('./doctorController');

/**
 * POST /api/v1/auth/register
 * Registers a new patient or doctor account.
 */
async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      phone,
      role,
      specialization,
      consultationFee,
      isAvailable,
    } = req.body;

    if (!password || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Password is required',
      });
    }

    const allowedRole = role === 'doctor' ? 'doctor' : 'patient';

    let doctorDoc = null;
    if (allowedRole === 'doctor') {
      doctorDoc = new Doctor({
        name,
        specialization,
        consultationFee:
          consultationFee !== undefined ? Number(consultationFee) : undefined,
        isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
      });
      await doctorDoc.validate();
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role: allowedRole,
    });

    if (doctorDoc) {
      doctorDoc.userId = user._id;
      await doctorDoc.save();
      clearDoctorCache();
    }

    return res.status(201).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
      ...(doctorDoc ? { doctor: doctorDoc } : {}),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/auth/login
 * Verifies credentials and issues a 1-hour JWT containing { id, role }.
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select(
      '+password'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login };
