import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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

function getInitials(name) {
  return name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function BookAppointmentPage() {
  const location = useLocation();
  const preselectedDoctorId = location.state?.doctorId || '';

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [doctorId, setDoctorId] = useState(preselectedDoctorId);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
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
          if (preselectedDoctorId) {
            setDoctorId(preselectedDoctorId);
          } else {
            const firstAvailable = list.find((d) => d.isAvailable) || list[0];
            if (firstAvailable) {
              setDoctorId(firstAvailable._id);
            }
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
  }, [preselectedDoctorId]);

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
    <div className="booking-two-col">
      {/* Left Column: Booking Form */}
      <section className="panel-card">
        <h2 className="panel-heading">Booking Appointment</h2>

        {loadingDoctors && <div className="alert alert-info">Loading doctors...</div>}
        {doctorsError && <div className="alert alert-error">{doctorsError}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        {bookedAppointmentNo && (
          <div className="alert alert-success">
            Appointment booked! No: <strong>{bookedAppointmentNo}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="booking-form">
          <label className="field-label">
            Selected Doctor
            <select
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
              disabled={loadingDoctors || doctors.length === 0}
            >
              <option value="">-- Select a doctor --</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                  {doc.name} ({doc.specialization})
                  {!doc.isAvailable ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="field-label">
            Select Date
            <input
              type="date"
              value={date}
              min={todayStr}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>

          <div className="field-label">
            <span>Select Time Slot</span>
            <div className="slot-grid">
              {ALLOWED_TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  className={`slot-pill ${timeSlot === slot ? 'selected' : ''}`}
                  onClick={() => setTimeSlot(slot)}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div className="field-label">
            <span>Visit Type</span>
            <div className="visit-toggle">
              <button
                type="button"
                className={`visit-pill ${visitType === 'in-person' ? 'selected' : ''}`}
                onClick={() => setVisitType('in-person')}
              >
                In-Person
              </button>
              <button
                type="button"
                className={`visit-pill ${visitType === 'video' ? 'selected' : ''}`}
                onClick={() => setVisitType('video')}
              >
                Video (20% off)
              </button>
            </div>
          </div>

          <div className="fee-banner">
            <span>Payable fee:</span>
            <strong>{payableFee !== null ? `₹${payableFee}` : '₹—'}</strong>
          </div>

          <button
            type="submit"
            className="btn-indigo"
            disabled={submitting || !doctorId || !selectedDoctor?.isAvailable}
          >
            {submitting ? 'Booking...' : 'Book Appointment'}
          </button>
        </form>
      </section>

      {/* Right Column: Detail Doctor */}
      <aside className="panel-card">
        <h2 className="panel-heading">Detail Doctor</h2>
        {selectedDoctor ? (
          <div className="detail-doctor-body">
            <div className="detail-avatar">{getInitials(selectedDoctor.name)}</div>
            <h3 className="detail-name">{selectedDoctor.name}</h3>
            <div className="detail-spec">{selectedDoctor.specialization}</div>

            <div className="detail-meta-box">
              <div className="detail-row">
                <span>Status</span>
                <span
                  className={`avail-badge ${
                    selectedDoctor.isAvailable ? 'avail-yes' : 'avail-no'
                  }`}
                >
                  {selectedDoctor.isAvailable ? 'Available' : 'Unavailable'}
                </span>
              </div>
              <div className="detail-row">
                <span>In-Person Fee</span>
                <strong>₹{selectedDoctor.consultationFee}</strong>
              </div>
              <div className="detail-row">
                <span>Video Fee (80%)</span>
                <strong>₹{Math.round(selectedDoctor.consultationFee * 0.8)}</strong>
              </div>
            </div>

            <div className="detail-section">
              <h4>Speciality</h4>
              <ul>
                <li>{selectedDoctor.specialization} Consultation</li>
                <li>In-Person &amp; Video Follow-ups</li>
                <li>Morning Slots (09:00 – 12:30)</li>
              </ul>
            </div>
          </div>
        ) : (
          <p className="panel-placeholder">Select a doctor to view details.</p>
        )}
      </aside>
    </div>
  );
}
