const appointmentEvents = require('../events/appointmentEvents');

/**
 * Simulates an asynchronous 2-second SMS reminder after an appointment is booked.
 */
appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload;
    console.log(
      `[REMINDER] start at ${new Date().toISOString()} for ${appointmentNo} (${doctorName}, ${date}, ${timeSlot})`
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(`[REMINDER] done at ${new Date().toISOString()} for ${appointmentNo}`);
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});
