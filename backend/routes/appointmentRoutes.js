const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const { bookAppointment } = require('../controllers/appointmentController');

const router = express.Router();

router.post('/', authGuard, authorize('patient'), validateAppointment, bookAppointment);

module.exports = router;
