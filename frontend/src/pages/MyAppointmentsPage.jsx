import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import AppointmentCard from '../components/AppointmentCard';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    async function fetchAppointments() {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`${API_URL}/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (isMounted) {
          setAppointments(res.data?.appointments || []);
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (isMounted) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchAppointments();
    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  async function handleCancel(appointmentNo) {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    setActionError('');
    try {
      const res = await axios.patch(
        `${API_URL}/appointments/${target._id}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data?.appointment;
      if (updated) {
        setAppointments((prev) =>
          prev.map((a) => (a._id === updated._id ? updated : a))
        );
      }
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(
        err.response?.data?.message || 'Unable to cancel appointment.'
      );
    }
  }

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  return (
    <div className="appointments-container">
      <h2 className="auth-title">My Appointments</h2>

      <div className="filters-bar">
        <label>
          Status
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="booked">booked</option>
            <option value="checked-in">checked-in</option>
            <option value="in-consultation">in-consultation</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </label>

        <label>
          Visit Type
          <select
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </label>
      </div>

      {loading && <div className="alert alert-info">Loading appointments...</div>}
      {error && <div className="alert alert-error">{error}</div>}
      {actionError && <div className="alert alert-error">{actionError}</div>}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="alert alert-info">No appointments found.</div>
      )}

      <div className="appointments-list">
        {filteredAppointments.map((appt) => (
          <AppointmentCard
            key={appt._id}
            appointmentNo={appt.appointmentNo}
            doctorName={appt.doctorId?.name || 'Doctor'}
            date={appt.date}
            timeSlot={appt.timeSlot}
            visitType={appt.visitType}
            status={appt.status}
            fee={appt.fee}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
}
