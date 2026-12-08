import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export default function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const res = await axios.get(`${API_URL}/doctors`);
        const list = res.data?.doctors || res.data || [];
        if (isMounted) {
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable);
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch (err) {
        if (isMounted) {
          setDoctorsError(
            err.response?.data?.message || 'Unable to load doctors list.'
          );
        }
      } finally {
        if (isMounted) {
          setLoadingDoctors(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      isMounted = false;
    };
  }, []);

  // Derive payable fee during render (no separate state variable)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const todayStr = new Date().toISOString().split('T')[0];

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBookedAppointmentNo('');
    setSubmitting(true);

    try {
      const res = await axios.post(
        `${API_URL}/appointments`,
        { doctorId, date, timeSlot, visitType },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBookedAppointmentNo(res.data?.appointment?.appointmentNo || '');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(
        err.response?.data?.message || 'Failed to book appointment. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="page-card">
        <h2 className="auth-title">Book Appointment</h2>

        {loadingDoctors && <div className="alert alert-info">Loading doctors...</div>}
        {doctorsError && <div className="alert alert-error">{doctorsError}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        {bookedAppointmentNo && (
          <div className="alert alert-success">
            Appointment booked! Appointment No: <strong>{bookedAppointmentNo}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Doctor
            <select
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
              disabled={loadingDoctors || doctors.length === 0}
            >
              <option value="">-- Select a doctor --</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                  {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                  {!doc.isAvailable ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
          </label>

          <label>
            Date
            <input
              type="date"
              value={date}
              min={todayStr}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>

          <label>
            Time Slot
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              required
            >
              {ALLOWED_TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </label>

          <label>
            Visit Type
            <select
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
              required
            >
              <option value="in-person">In-Person</option>
              <option value="video">Video (20% off)</option>
            </select>
          </label>

          <div className="fee-banner">
            Payable fee: <strong>{payableFee !== null ? `₹${payableFee}` : '₹—'}</strong>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={submitting || !doctorId}
          >
            {submitting ? 'Booking...' : 'Book Appointment'}
          </button>
        </form>
      </div>
    </div>
  );
}
