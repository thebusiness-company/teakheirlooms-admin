import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { api } from '../services/api';
import {
  InteriorDesignEnquiry,
  InteriorDesignEnquiryStatus,
} from '../types';

const STATUS_OPTIONS: { value: InteriorDesignEnquiryStatus; label: string }[] = [
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const getStatusBadgeClasses = (status: InteriorDesignEnquiryStatus) => {
  switch (status) {
    case 'COMPLETED':
      return 'bg-green-100 text-green-700 border-green-200';
    case 'IN_PROGRESS':
      return 'bg-indigo-100 text-indigo-700 border-indigo-200';
    case 'CONTACTED':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'CANCELLED':
      return 'bg-red-100 text-red-700 border-red-200';
    case 'NEW':
    default:
      return 'bg-yellow-100 text-yellow-700 border-yellow-200';
  }
};

const InteriorDesignEnquiryDetail: React.FC = () => {
  const { referenceId } = useParams<{ referenceId: string }>();
  const navigate = useNavigate();

  const [enquiry, setEnquiry] = useState<InteriorDesignEnquiry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!referenceId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    api.interiorEnquiries
      .getDetail(referenceId)
      .then((data) => {
        if (!cancelled) setEnquiry(data);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err.message || 'Failed to load enquiry details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [referenceId]);

  const handleStatusChange = async (nextStatus: InteriorDesignEnquiryStatus) => {
    if (!enquiry || statusUpdating || nextStatus === enquiry.status) return;
    if (
      nextStatus === 'CANCELLED' &&
      !window.confirm(`Mark enquiry for "${enquiry.name}" as CANCELLED?`)
    ) {
      return;
    }

    setStatusUpdating(true);
    setNotice(null);
    try {
      const updated = await api.interiorEnquiries.updateStatus(
        enquiry.reference_id,
        nextStatus
      );
      setEnquiry(updated);
      setNotice({
        type: 'success',
        text: `Status updated to ${updated.status.replace('_', ' ')}.`,
      });
    } catch (err: any) {
      setNotice({
        type: 'error',
        text: err.message || 'Failed to update enquiry status.',
      });
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!enquiry || deleting) return;
    setDeleting(true);
    setNotice(null);
    try {
      await api.interiorEnquiries.delete(enquiry.reference_id);
      navigate('/interior-design-enquiries', {
        replace: true,
        state: {
          notice: {
            type: 'success',
            text: `Deleted enquiry for ${enquiry.name} permanently.`,
          },
        },
      });
    } catch (err: any) {
      setConfirmDeleteOpen(false);
      setNotice({
        type: 'error',
        text: err.message || 'Failed to delete enquiry.',
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <Loader2 className="animate-spin text-indigo-600" size={40} />
      </div>
    );
  }

  if (error || !enquiry) {
    return (
      <div className="text-center py-12 space-y-3">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100">
          <XCircle className="text-red-600" size={32} />
        </div>
        <h3 className="text-xl font-semibold text-gray-800">Enquiry not found</h3>
        <p className="text-gray-500">{error || 'The requested enquiry could not be retrieved.'}</p>
        <button
          onClick={() => navigate('/interior-design-enquiries')}
          className="mt-4 inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-medium"
        >
          <ArrowLeft size={16} /> Back to Interior Design Enquiries
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-start gap-4">
          <button
            onClick={() => navigate('/interior-design-enquiries')}
            className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
            title="Back to enquiries"
          >
            <ArrowLeft size={22} />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-800">{enquiry.name}</h1>
              <div className="relative">
                <select
                  disabled={statusUpdating}
                  value={enquiry.status}
                  onChange={(e) =>
                    handleStatusChange(e.target.value as InteriorDesignEnquiryStatus)
                  }
                  aria-label="Update enquiry status"
                  className={`appearance-none pl-3 pr-8 py-1 rounded-full text-xs font-semibold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-60 ${getStatusBadgeClasses(
                    enquiry.status
                  )}`}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none opacity-70">
                  {statusUpdating ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <ChevronDown size={14} />
                  )}
                </div>
              </div>
            </div>
            <p className="mt-1 text-xs font-mono text-gray-500 break-all">
              Ref: {enquiry.reference_id}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={`tel:${enquiry.phone}`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <Phone size={16} />
            Call Customer
          </a>
          <button
            type="button"
            disabled={deleting}
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors shadow-sm disabled:opacity-60"
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>

      {/* Inline notification */}
      {notice && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm border ${
            notice.type === 'success'
              ? 'bg-green-50 text-green-700 border-green-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {notice.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Message */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h3 className="font-semibold text-gray-800 flex items-center gap-2">
            <MessageSquare size={18} className="text-gray-500" />
            Customer Message
          </h3>
          {enquiry.message ? (
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
              {enquiry.message}
            </p>
          ) : (
            <p className="text-sm text-gray-400 italic">No message provided by the customer.</p>
          )}
        </div>

        {/* Metadata Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2">
              <User size={18} className="text-gray-500" />
              Contact Details
            </h3>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-gray-500 text-xs">Customer Name</p>
                <p className="font-medium text-gray-900">{enquiry.name}</p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Phone Number</p>
                <a
                  href={`tel:${enquiry.phone}`}
                  className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:underline"
                >
                  <Phone size={14} />
                  {enquiry.phone}
                </a>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Location</p>
                <p className="flex items-start gap-1.5 text-gray-800">
                  <MapPin size={14} className="text-gray-400 mt-0.5 shrink-0" />
                  <span>{enquiry.location}</span>
                </p>
              </div>
              <div>
                <p className="text-gray-500 text-xs">Project Timeline</p>
                <p className="flex items-center gap-1.5 text-gray-800">
                  <Clock size={14} className="text-gray-400 shrink-0" />
                  <span>{enquiry.timeline}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-3 text-sm">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2">
              <Calendar size={18} className="text-gray-500" />
              Timestamps
            </h3>
            <div>
              <p className="text-gray-500 text-xs">Submitted</p>
              <p className="text-gray-800">
                {new Date(enquiry.created_at).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-gray-500 text-xs">Last Updated</p>
              <p className="text-gray-800">
                {new Date(enquiry.updated_at).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDeleteModal
        isOpen={confirmDeleteOpen}
        customerName={enquiry.name}
        referenceId={enquiry.reference_id}
        isDeleting={deleting}
        onCancel={() => {
          if (!deleting) setConfirmDeleteOpen(false);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default InteriorDesignEnquiryDetail;
