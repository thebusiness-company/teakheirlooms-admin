import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  CheckCircle2,
  ArrowUpDown,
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

const PAGE_SIZE = 20;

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

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
};

const shortRef = (ref: string) => (ref.length > 8 ? `${ref.slice(0, 8)}...` : ref);

const InteriorDesignEnquiries: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [enquiries, setEnquiries] = useState<InteriorDesignEnquiry[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InteriorDesignEnquiryStatus | ''>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [ordering, setOrdering] = useState<'created_at' | '-created_at'>('-created_at');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingRef, setUpdatingRef] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<InteriorDesignEnquiry | null>(null);
  const [deletingRef, setDeletingRef] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const stateNotice = (location.state as { notice?: { type: 'success' | 'error'; text: string } } | null)?.notice;
    if (stateNotice) {
      setNotice(stateNotice);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const fetchEnquiries = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.interiorEnquiries.list({
        page,
        page_size: PAGE_SIZE,
        search: debouncedSearch,
        status: statusFilter,
        date_from: dateFrom,
        date_to: dateTo,
        ordering,
      });
      setEnquiries(data.results || []);
      setTotalCount(data.count ?? 0);
      setHasNext(Boolean(data.next));
      setHasPrevious(Boolean(data.previous));
    } catch (err: any) {
      setError(err.message || 'Failed to load interior design enquiries.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, dateFrom, dateTo, ordering]);

  useEffect(() => {
    fetchEnquiries();
  }, [fetchEnquiries]);

  const handleStatusUpdate = async (
    enquiry: InteriorDesignEnquiry,
    nextStatus: InteriorDesignEnquiryStatus
  ) => {
    if (updatingRef === enquiry.reference_id || nextStatus === enquiry.status) return;
    if (
      nextStatus === 'CANCELLED' &&
      !window.confirm(`Mark enquiry for "${enquiry.name}" as CANCELLED?`)
    ) {
      return;
    }

    setUpdatingRef(enquiry.reference_id);
    setNotice(null);
    try {
      const updated = await api.interiorEnquiries.updateStatus(
        enquiry.reference_id,
        nextStatus
      );
      setEnquiries((prev) =>
        prev.map((item) => (item.reference_id === updated.reference_id ? updated : item))
      );
      setNotice({
        type: 'success',
        text: `Updated enquiry ${shortRef(updated.reference_id)} to ${updated.status.replace('_', ' ')}.`,
      });
    } catch (err: any) {
      setNotice({
        type: 'error',
        text: err.message || 'Failed to update enquiry status.',
      });
    } finally {
      setUpdatingRef(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || deletingRef) return;
    const target = pendingDelete;
    setDeletingRef(target.reference_id);
    setNotice(null);
    try {
      await api.interiorEnquiries.delete(target.reference_id);
      const isLastOnPage = enquiries.length === 1;
      setEnquiries((prev) => prev.filter((item) => item.reference_id !== target.reference_id));
      setTotalCount((prev) => Math.max(0, prev - 1));
      setPendingDelete(null);
      setNotice({
        type: 'success',
        text: `Deleted enquiry ${shortRef(target.reference_id)} permanently.`,
      });
      if (isLastOnPage && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      } else if (hasNext) {
        fetchEnquiries();
      }
    } catch (err: any) {
      setPendingDelete(null);
      setNotice({
        type: 'error',
        text: err.message || 'Failed to delete enquiry.',
      });
    } finally {
      setDeletingRef(null);
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setDateFrom('');
    setDateTo('');
    setOrdering('-created_at');
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Interior Design Enquiries</h2>
          <p className="text-sm text-gray-500">
            {totalCount} {totalCount === 1 ? 'enquiry' : 'enquiries'} found
          </p>
        </div>

        <button
          onClick={fetchEnquiries}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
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

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, phone, location, or reference ID..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as InteriorDesignEnquiryStatus | '');
              setPage(1);
            }}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-gray-100">
          <button
            onClick={() => {
              setOrdering((prev) => (prev === '-created_at' ? 'created_at' : '-created_at'));
              setPage(1);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-indigo-600"
          >
            <ArrowUpDown size={14} />
            Sort: {ordering === '-created_at' ? 'Newest first' : 'Oldest first'}
          </button>

          {(searchInput || statusFilter || dateFrom || dateTo || ordering !== '-created_at') && (
            <button
              onClick={resetFilters}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Table / States */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {error ? (
          <div className="p-10 text-center space-y-3">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-100 text-red-600">
              <AlertCircle size={24} />
            </div>
            <p className="text-sm text-gray-700">{error}</p>
            <button
              onClick={fetchEnquiries}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
            >
              <RefreshCw size={16} />
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">Reference</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">Customer Name</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">Phone</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">Location</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">Timeline</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">Status</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600">Submitted</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    Array.from({ length: 5 }).map((_, idx) => (
                      <tr key={idx} className="animate-pulse">
                        {Array.from({ length: 8 }).map((__, colIdx) => (
                          <td key={colIdx} className="px-6 py-4">
                            <div className="h-4 bg-gray-200 rounded w-24" />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : enquiries.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-500">
                        <div className="flex flex-col items-center gap-2">
                          <MessageSquare size={28} className="text-gray-300" />
                          <p className="font-medium text-gray-700">No enquiries found</p>
                          <p className="text-sm text-gray-500">
                            Try adjusting your search or filter criteria.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    enquiries.map((enquiry) => (
                      <tr
                        key={enquiry.reference_id}
                        className="hover:bg-gray-50 cursor-pointer"
                        onClick={() =>
                          navigate(`/interior-design-enquiries/${enquiry.reference_id}`)
                        }
                      >
                        <td
                          className="px-6 py-4 font-mono text-xs font-medium text-indigo-600"
                          title={enquiry.reference_id}
                        >
                          {shortRef(enquiry.reference_id)}
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          {enquiry.name}
                        </td>
                        <td
                          className="px-6 py-4 text-sm text-gray-600"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <a
                            href={`tel:${enquiry.phone}`}
                            className="inline-flex items-center gap-1.5 text-indigo-600 hover:underline whitespace-nowrap"
                          >
                            <Phone size={14} />
                            {enquiry.phone}
                          </a>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          <div className="flex items-center gap-1.5 max-w-[200px] truncate">
                            <MapPin size={14} className="text-gray-400 shrink-0" />
                            <span className="truncate">{enquiry.location}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                          {enquiry.timeline}
                        </td>
                        <td
                          className="px-6 py-4"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="relative inline-block">
                            <select
                              disabled={updatingRef === enquiry.reference_id}
                              value={enquiry.status}
                              onChange={(e) =>
                                handleStatusUpdate(
                                  enquiry,
                                  e.target.value as InteriorDesignEnquiryStatus
                                )
                              }
                              aria-label={`Update status for ${enquiry.name}`}
                              className={`appearance-none pl-3 pr-8 py-1.5 rounded-full text-xs font-bold border cursor-pointer disabled:opacity-60 ${getStatusBadgeClasses(
                                enquiry.status
                              )}`}
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-70">
                              {updatingRef === enquiry.reference_id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <ChevronDown size={14} />
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Calendar size={14} className="text-gray-400" />
                            {formatDateTime(enquiry.created_at)}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/interior-design-enquiries/${enquiry.reference_id}`);
                              }}
                              title="View details"
                              aria-label={`View enquiry for ${enquiry.name}`}
                              className="p-2 rounded-full hover:bg-indigo-50 text-gray-400 hover:text-indigo-600"
                            >
                              <Eye size={18} />
                            </button>
                            <button
                              type="button"
                              disabled={deletingRef === enquiry.reference_id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setPendingDelete(enquiry);
                              }}
                              title="Delete enquiry"
                              aria-label={`Delete enquiry for ${enquiry.name}`}
                              className="p-2 rounded-full hover:bg-red-50 text-gray-400 hover:text-red-600 disabled:opacity-50"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {!loading && totalCount > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50">
                <p className="text-sm text-gray-600">
                  Page <span className="font-medium">{page}</span> of{' '}
                  <span className="font-medium">{totalPages}</span> ({totalCount} total)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    disabled={!hasPrevious || page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>
                  <button
                    disabled={!hasNext}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDeleteModal
        isOpen={Boolean(pendingDelete)}
        customerName={pendingDelete?.name || ''}
        referenceId={pendingDelete?.reference_id || ''}
        isDeleting={Boolean(deletingRef)}
        onCancel={() => {
          if (!deletingRef) setPendingDelete(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};

export default InteriorDesignEnquiries;
