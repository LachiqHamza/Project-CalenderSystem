// AppointmentCalendar.tsx
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameMonth, 
  isToday, 
  parseISO,
  getYear,
  getMonth,
  differenceInMinutes
} from 'date-fns';
import { fr } from 'date-fns/locale';
import axios from 'axios';
import authService, { type UserInfo } from '../services/authService';
import './Css/AppointmentCalendar.css';

// Type definitions
interface Survey {
  id: number;
  title?: string;
  [key: string]: any;
}

interface DailyCountItem {
  date: string;
  count: number;
}

type DailyCounts = DailyCountItem[];

interface Appointment {
  id: number;
  listID: number;
  callID: number;
  appointmentTimeUTC: string;
  appointmentMessage: string;
  importance: number;
  agentID: number;  
  agentName?: string;
  [key: string]: any;
}

interface CalendarDay {
  date: Date;
  formattedDate: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  appointmentCount: number;
  dateString: string;
}

// Updated Agent interface to match API response
interface Agent {
  id: number;
  username: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  role: string;
}

// Interface for telephone response
interface TelephoneResponse {
  callId: number;
  askTelephone: string;
}

// Search Session Interface - Updated with filter states
interface SearchSession {
  id: string;
  agents: Agent[];
  survey: Survey;
  dateRangeStart?: string;
  dateRangeEnd?: string;
  timeRangeStart?: string;
  timeRangeEnd?: string;
  searchResults: Appointment[];
  createdAt: number;
  searchName: string;
  // Added filter states for each session
  priorityFilter: string;
  timeFilter: string;
  dateFilter: string;
  hourFilter: string;
  // Performance tracking
  totalResults: number;
  isLoadingMore?: boolean;
}

// Appointments List Component
interface AppointmentsListProps {
  selectedDate: Date | null;
  appointments: Appointment[];
  loading: boolean;
  agents: Agent[];
  priorityFilter: string;
  timeFilter: string;
  onPriorityFilterChange: (filter: string) => void;
  onTimeFilterChange: (filter: string) => void;
  sessionName?: string;
  onAppointmentClick: (appointment: Appointment) => void;
}

// Search Results Component
interface SearchResultsProps {
  session: SearchSession;
  agents: Agent[];
  onClose: () => void;
  onFiltersUpdate: (sessionId: string, filters: {
    priorityFilter: string;
    timeFilter: string;
    dateFilter: string;
    hourFilter: string;
  }) => void;
  onAppointmentClick: (appointment: Appointment) => void;
  onLoadMore?: (sessionId: string) => void;
}

// Filter Modal Component
interface FilterModalProps {
  session: SearchSession;
  onClose: () => void;
  onApplyFilters: (filters: {
    priorityFilter: string;
    timeFilter: string;
    dateFilter: string;
    hourFilter: string;
  }) => void;
}

// Appointment Modal Component
interface AppointmentModalProps {
  appointment: Appointment | null;
  agents: Agent[];
  isOpen: boolean;
  onClose: () => void;
}

// Virtualized list component for better performance
interface VirtualizedListProps<T> {
  items: T[];
  itemHeight: number;
  visibleHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  loading?: boolean;
  className?: string;
}

// Enhanced Loading Spinner
const LoadingSpinner = ({ size = 'medium', text = 'Chargement...' }: { size?: 'small' | 'medium' | 'large'; text?: string }) => {
  const sizeClasses = {
    small: 'h-6 w-6',
    medium: 'h-12 w-12',
    large: 'h-16 w-16'
  };
  
  return (
    <div className="flex flex-col items-center justify-center p-8">
      <div className={`relative ${sizeClasses[size]}`}>
        <div className="absolute inset-0 rounded-full border-3 border-blue-200 animate-pulse"></div>
        <div className="absolute inset-2 rounded-full border-3 border-blue-500 border-t-transparent animate-spin"></div>
      </div>
      {text && <p className="mt-4 text-gray-600 font-medium animate-pulse">{text}</p>}
    </div>
  );
};

// Virtualized List Component for Performance - Fixed with proper height calculations
const VirtualizedList = <T extends any>({ 
  items, 
  itemHeight, 
  visibleHeight, 
  renderItem,
  loading = false,
  className = ''
}: VirtualizedListProps<T>) => {
  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const totalHeight = items.length * itemHeight;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - 2); // Buffer for smoother scrolling
  const visibleItemsCount = Math.ceil(visibleHeight / itemHeight) + 4; // Extra items for buffer
  const endIndex = Math.min(startIndex + visibleItemsCount, items.length);
  
  const visibleItems = items.slice(startIndex, endIndex);
  
  const offsetY = startIndex * itemHeight;
  
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);
  
  if (loading) {
    return (
      <div className={`flex items-center justify-center h-full ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-3 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }
  
  return (
    <div 
      ref={containerRef}
      className={`overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent ${className}`}
      style={{ 
        height: `${visibleHeight}px`,
        minHeight: `${visibleHeight}px`,
        maxHeight: `${visibleHeight}px`
      }}
      onScroll={handleScroll}
    >
      <div style={{ height: `${totalHeight}px`, position: 'relative' }}>
        <div style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          right: 0,
          transform: `translateY(${offsetY}px)` 
        }}>
          {visibleItems.map((item, index) => (
            <div key={startIndex + index} style={{ height: `${itemHeight}px` }}>
              {renderItem(item, startIndex + index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Full Screen Appointment Modal Component - Enhanced with better graphics
const AppointmentModal = React.memo(({ 
  appointment, 
  agents,
  isOpen, 
  onClose 
}: AppointmentModalProps) => {
  const [telephoneNumber, setTelephoneNumber] = useState<string | null>(null);
  const [isFetchingPhone, setIsFetchingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  
  const getPriorityColor = useCallback((priority: number): { 
    bg: string; 
    text: string; 
    border: string;
    gradient: string;
    glow: string;
  } => {
    const colors: Record<number, { bg: string; text: string; border: string; gradient: string; glow: string }> = {
      0: { 
        bg: 'bg-gradient-to-br from-gray-900 to-gray-800', 
        text: 'text-gray-100', 
        border: 'border-gray-700',
        gradient: 'from-gray-600 to-gray-800',
        glow: 'shadow-lg shadow-gray-500/20'
      },
      1: { 
        bg: 'bg-gradient-to-br from-blue-900 to-blue-800', 
        text: 'text-blue-100', 
        border: 'border-blue-700',
        gradient: 'from-blue-600 to-blue-800',
        glow: 'shadow-lg shadow-blue-500/20'
      },
      2: { 
        bg: 'bg-gradient-to-br from-emerald-900 to-emerald-800', 
        text: 'text-emerald-100', 
        border: 'border-emerald-700',
        gradient: 'from-emerald-600 to-emerald-800',
        glow: 'shadow-lg shadow-emerald-500/20'
      },
      3: { 
        bg: 'bg-gradient-to-br from-amber-900 to-amber-800', 
        text: 'text-amber-100', 
        border: 'border-amber-700',
        gradient: 'from-amber-600 to-amber-800',
        glow: 'shadow-lg shadow-amber-500/20'
      },
      4: { 
        bg: 'bg-gradient-to-br from-orange-900 to-orange-800', 
        text: 'text-orange-100', 
        border: 'border-orange-700',
        gradient: 'from-orange-600 to-orange-800',
        glow: 'shadow-lg shadow-orange-500/20'
      },
      5: { 
        bg: 'bg-gradient-to-br from-rose-900 to-rose-800', 
        text: 'text-rose-100', 
        border: 'border-rose-700',
        gradient: 'from-rose-600 to-rose-800',
        glow: 'shadow-lg shadow-rose-500/20'
      }
    };
    return colors[priority] || colors[0];
  }, []);

  const getPriorityLabel = useCallback((priority: number): string => {
    const labels: Record<number, string> = {
      0: 'Indéfini',
      1: 'Très basse',
      2: 'Basse',
      3: 'Moyenne',
      4: 'Haute',
      5: 'Très haute'
    };
    return labels[priority] || 'Inconnu';
  }, []);

  const getAgentName = useCallback((agentId: number): string => {
    const agent = agents.find(a => a.id === agentId);
    return agent?.username || `Agent ${agentId}`;
  }, [agents]);

  // Fetch telephone number
  const fetchTelephoneNumber = useCallback(async () => {
    if (!appointment?.listID || !appointment?.callID) {
      setPhoneError('ID de liste ou d\'appel manquant');
      return;
    }

    try {
      setIsFetchingPhone(true);
      setPhoneError(null);
      
      const token = authService.getToken() || localStorage.getItem('jwtToken');
      const headers: any = {
        'Content-Type': 'application/json'
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const telephoneApi = axios.create({
        baseURL: 'http://localhost:8071/api',
        headers,
        timeout: 10000
      });

      const response = await telephoneApi.get<TelephoneResponse>(
        `/ask-call/telephone?listId=${appointment.listID}&callId=${appointment.callID}`
      );

      if (response.data && response.data.askTelephone) {
        setTelephoneNumber(response.data.askTelephone);
      } else {
        setPhoneError('Numéro de téléphone non disponible');
      }
    } catch (error: any) {
      console.error('Error fetching telephone number:', error);
      setPhoneError(
        error.response?.status === 404 
          ? 'Numéro de téléphone non trouvé'
          : 'Erreur lors de la récupération du numéro'
      );
    } finally {
      setIsFetchingPhone(false);
    }
  }, [appointment?.listID, appointment?.callID]);

  // Copy to clipboard
  const handleCopyNumber = useCallback(async () => {
    if (!telephoneNumber) return;
    
    try {
      await navigator.clipboard.writeText(telephoneNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  }, [telephoneNumber]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      // Reset phone state when modal opens
      setTelephoneNumber(null);
      setPhoneError(null);
      setCopied(false);
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen || !appointment) return null;

  const priorityColors = getPriorityColor(appointment.importance);
  const appointmentTime = parseISO(appointment.appointmentTimeUTC);

  return (
    <>
      {/* Backdrop with enhanced blur effect */}
      <div className="fixed inset-0 z-[9998] bg-gradient-to-br from-black/80 via-gray-900/80 to-black/80 backdrop-blur-xl animate-fadeIn" />
      
      {/* Modal Container - Enhanced Centered Window */}
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-modalFadeIn">
        <div className="relative w-full max-w-6xl max-h-[90vh] bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-3xl shadow-2xl overflow-hidden border border-gray-700/50">
          {/* Animated background effect */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-0 w-64 h-64 bg-gradient-to-br from-blue-500 to-transparent rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-gradient-to-tr from-emerald-500 to-transparent rounded-full blur-3xl"></div>
          </div>
          
          {/* Header */}
          <div className="relative p-6 border-b border-gray-700/50 bg-gradient-to-r from-gray-800/95 via-gray-900/95 to-gray-800/95">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className={`p-4 rounded-2xl ${priorityColors.bg} border ${priorityColors.border} ${priorityColors.glow} transform hover:scale-105 transition-transform duration-300`}>
                  <span className={`text-2xl font-bold ${priorityColors.text}`}>
                    {getPriorityLabel(appointment.importance)}
                  </span>
                </div>
                <div>
                  <h2 className="text-3xl font-bold text-white animate-gradient bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
                    Rendez-vous #{appointment.id}
                  </h2>
                  <div className="flex items-center gap-4 mt-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-gradient-to-br from-blue-800/50 to-blue-900/50 rounded-lg">
                        <svg className="w-5 h-5 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <span className="text-lg font-semibold text-gray-200">
                        {format(appointmentTime, 'HH:mm')} • {format(appointmentTime, 'EEEE d MMMM yyyy', { locale: fr })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-3 rounded-xl bg-gradient-to-r from-gray-700 to-gray-800 text-gray-300 hover:text-white hover:bg-gradient-to-r hover:from-gray-600 hover:to-gray-700 transition-all duration-300 transform hover:scale-110 hover:shadow-lg"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Content - Scrollable */}
          <div className="overflow-y-auto p-6" style={{ maxHeight: 'calc(90vh - 180px)' }}>
            <div className="max-w-6xl mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column */}
                <div className="space-y-8">
                  {/* Technical Details - Enhanced */}
                  <div className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 rounded-3xl p-8 border border-gray-700/50 shadow-2xl">
                    <h3 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
                      <div className="p-2 bg-gradient-to-br from-blue-800/50 to-blue-900/50 rounded-lg">
                        <svg className="w-6 h-6 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      Détails Techniques
                    </h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="bg-gradient-to-br from-gray-700/50 to-gray-800/50 rounded-2xl p-6 border border-gray-600/50 transform hover:scale-105 transition-transform duration-300">
                        <div className="text-sm text-gray-400 mb-2">List ID</div>
                        <div className="text-2xl font-bold text-white">{appointment.listID}</div>
                      </div>
                      <div className="bg-gradient-to-br from-gray-700/50 to-gray-800/50 rounded-2xl p-6 border border-gray-600/50 transform hover:scale-105 transition-transform duration-300">
                        <div className="text-sm text-gray-400 mb-2">Call ID</div>
                        <div className="text-2xl font-bold text-white">{appointment.callID}</div>
                      </div>
                      <div className="bg-gradient-to-br from-gray-700/50 to-gray-800/50 rounded-2xl p-6 border border-gray-600/50 transform hover:scale-105 transition-transform duration-300">
                        <div className="text-sm text-gray-400 mb-2">Appointment ID</div>
                        <div className="text-2xl font-bold text-white">{appointment.id}</div>
                      </div>
                      <div className="bg-gradient-to-br from-gray-700/50 to-gray-800/50 rounded-2xl p-6 border border-gray-600/50 transform hover:scale-105 transition-transform duration-300">
                        <div className="text-sm text-gray-400 mb-2">Importance</div>
                        <div className={`text-2xl font-bold ${priorityColors.text}`}>
                          {appointment.importance}/5
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Agent Info - Added */}
                  <div className="bg-gradient-to-br from-gray-800/80 to-blue-900/30 rounded-3xl p-8 border border-blue-800/30 shadow-2xl">
                    <div className="flex items-center gap-4 mb-8">
                      <div className="p-4 bg-gradient-to-br from-blue-800/50 to-blue-900/50 rounded-2xl">
                        <svg className="w-8 h-8 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                      <h3 className="text-2xl font-bold text-white">Informations Agent</h3>
                    </div>
                    <div className="bg-gradient-to-br from-gray-700/50 to-gray-800/50 rounded-3xl p-6 border border-gray-600/50">
                      <div className="text-xl font-semibold text-white mb-2">
                        {getAgentName(appointment.agentID)}
                      </div>
                      <div className="text-gray-300">
                        ID: {appointment.agentID}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-8">
                  {/* Telephone Section - Enhanced */}
                  <div className="bg-gradient-to-br from-gray-800/80 to-emerald-900/30 rounded-3xl p-8 border border-emerald-800/30 shadow-2xl">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-4">
                        <div className="p-4 bg-gradient-to-br from-emerald-800/50 to-emerald-900/50 rounded-2xl">
                          <svg className="w-8 h-8 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                        </div>
                        <h3 className="text-2xl font-bold text-white">Numéro de Téléphone</h3>
                      </div>
                    </div>

                    {telephoneNumber ? (
                      <div className="text-center">
                        <div className="text-5xl font-bold text-emerald-300 mb-8 bg-gradient-to-r from-emerald-900/30 to-emerald-800/30 py-8 rounded-3xl border border-emerald-700/50 shadow-2xl animate-pulse">
                          {telephoneNumber}
                        </div>
                        <button
                          onClick={handleCopyNumber}
                          className="px-10 py-4 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-2xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 font-bold text-lg shadow-lg transform hover:scale-105"
                        >
                          <div className="flex items-center justify-center gap-3">
                            {copied ? (
                              <>
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                Copié!
                              </>
                            ) : (
                              <>
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                </svg>
                                Copier le numéro
                              </>
                            )}
                          </div>
                        </button>
                      </div>
                    ) : (
                      <div className="text-center">
                        <button
                          onClick={fetchTelephoneNumber}
                          disabled={isFetchingPhone}
                          className={`w-full py-12 rounded-3xl border-2 transition-all duration-300 transform hover:scale-105 ${isFetchingPhone 
                            ? 'bg-gradient-to-r from-gray-700 to-gray-800 border-gray-600 cursor-not-allowed' 
                            : 'bg-gradient-to-r from-emerald-900/30 to-emerald-800/30 border-emerald-700/50 hover:bg-gradient-to-r hover:from-emerald-800/50 hover:to-emerald-700/50 hover:border-emerald-600 hover:shadow-2xl'
                          }`}
                        >
                          {isFetchingPhone ? (
                            <div className="flex flex-col items-center gap-6">
                              <div className="animate-spin rounded-full h-16 w-16 border-4 border-emerald-500 border-t-transparent"></div>
                              <span className="text-xl font-semibold text-gray-300">Chargement du numéro...</span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-6">
                              <div className="p-6 bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-3xl shadow-2xl animate-pulse">
                                <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                </svg>
                              </div>
                              <div>
                                <span className="text-2xl font-bold text-white">Afficher le numéro de téléphone</span>
                                <p className="text-gray-400 mt-3 text-lg">Cliquez pour révéler le numéro</p>
                              </div>
                            </div>
                          )}
                        </button>
                      </div>
                    )}

                    {phoneError && (
                      <div className="mt-6 p-6 bg-gradient-to-r from-rose-900/30 to-red-900/30 rounded-2xl border border-rose-800/50 text-center animate-fadeIn">
                        <div className="text-rose-300 font-semibold text-lg">{phoneError}</div>
                      </div>
                    )}
                  </div>

                  {/* Message Section - Enhanced */}
                  <div className="bg-gradient-to-br from-gray-800/80 to-blue-900/30 rounded-3xl p-8 border border-blue-800/30 shadow-2xl">
                    <div className="flex items-center gap-4 mb-8">
                      <div className="p-4 bg-gradient-to-br from-blue-800/50 to-blue-900/50 rounded-2xl">
                        <svg className="w-8 h-8 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                      </div>
                      <h3 className="text-2xl font-bold text-white">Message du Rendez-vous</h3>
                    </div>
                    <div className="bg-gradient-to-br from-gray-700/50 to-gray-800/50 rounded-3xl p-8 border border-gray-600/50 max-h-[400px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent">
                      <p className="text-gray-200 text-xl leading-relaxed whitespace-pre-wrap">
                        {appointment.appointmentMessage || 'Aucun message fourni'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-gray-700/50 bg-gradient-to-r from-gray-800/95 to-gray-900/95">
            <div className="max-w-6xl mx-auto">
              <div className="flex justify-between items-center">
                <div className="text-gray-400 text-lg">
                  Dernière mise à jour: {format(new Date(), 'dd/MM/yyyy HH:mm')}
                </div>
                <div className="flex gap-6">
                  <button
                    onClick={onClose}
                    className="px-10 py-4 bg-gradient-to-r from-gray-700 to-gray-800 text-gray-300 rounded-2xl hover:shadow-xl transition-all duration-300 hover:-translate-y-1 font-bold text-lg transform hover:scale-105"
                  >
                    <div className="flex items-center gap-3">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Fermer
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
});

AppointmentModal.displayName = 'AppointmentModal';

// Enhanced Appointment Card Component - Fixed with proper sizing
const AppointmentCard = React.memo(({ 
  appointment, 
  agents,
  onClick
}: { 
  appointment: Appointment;
  agents: Agent[];
  onClick: () => void;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isFetchingPhone, setIsFetchingPhone] = useState(false);
  const [telephoneNumber, setTelephoneNumber] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  
  const getPriorityColor = useCallback((priority: number): { 
    bg: string; 
    text: string; 
    border: string;
    gradient: string;
    glow: string;
  } => {
    const colors: Record<number, { bg: string; text: string; border: string; gradient: string; glow: string }> = {
      0: { 
        bg: 'bg-gradient-to-br from-gray-100 to-gray-200', 
        text: 'text-gray-700', 
        border: 'border-gray-300',
        gradient: 'from-gray-400 to-gray-500',
        glow: 'shadow-sm'
      },
      1: { 
        bg: 'bg-gradient-to-br from-blue-50 to-blue-100', 
        text: 'text-blue-700', 
        border: 'border-blue-200',
        gradient: 'from-blue-400 to-blue-600',
        glow: 'shadow-sm shadow-blue-200/50'
      },
      2: { 
        bg: 'bg-gradient-to-br from-emerald-50 to-emerald-100', 
        text: 'text-emerald-700', 
        border: 'border-emerald-200',
        gradient: 'from-emerald-400 to-emerald-600',
        glow: 'shadow-sm shadow-emerald-200/50'
      },
      3: { 
        bg: 'bg-gradient-to-br from-amber-50 to-amber-100', 
        text: 'text-amber-700', 
        border: 'border-amber-200',
        gradient: 'from-amber-400 to-amber-600',
        glow: 'shadow-sm shadow-amber-200/50'
      },
      4: { 
        bg: 'bg-gradient-to-br from-orange-50 to-orange-100', 
        text: 'text-orange-700', 
        border: 'border-orange-200',
        gradient: 'from-orange-400 to-orange-600',
        glow: 'shadow-sm shadow-orange-200/50'
      },
      5: { 
        bg: 'bg-gradient-to-br from-rose-50 to-rose-100', 
        text: 'text-rose-700', 
        border: 'border-rose-200',
        gradient: 'from-rose-400 to-rose-600',
        glow: 'shadow-sm shadow-rose-200/50'
      }
    };
    return colors[priority] || colors[0];
  }, []);

  const getPriorityLabel = useCallback((priority: number): string => {
    const labels: Record<number, string> = {
      0: 'Indéfini',
      1: 'Très basse',
      2: 'Basse',
      3: 'Moyenne',
      4: 'Haute',
      5: 'Très haute'
    };
    return labels[priority] || 'Inconnu';
  }, []);

  const getAgentName = useCallback((agentId: number): string => {
    const agent = agents.find(a => a.id === agentId);
    return agent?.username || `Agent ${agentId}`;
  }, [agents]);

  // Extract message before "Appointment taken by" or show first 120 characters
  const getPreviewMessage = useCallback((message: string): string => {
    if (!message) return 'Aucun message';
    
    const appointmentTakenIndex = message.toLowerCase().indexOf('appointment taken by');
    if (appointmentTakenIndex !== -1) {
      return message.substring(0, appointmentTakenIndex).trim();
    }
    
    return message.length > 120 ? message.substring(0, 120).trim() + '...' : message;
  }, []);

  // Fetch telephone number from API
  const fetchTelephoneNumber = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!appointment.listID || !appointment.callID) {
      setPhoneError('ID de liste ou d\'appel manquant');
      return;
    }

    try {
      setIsFetchingPhone(true);
      setPhoneError(null);
      
      const token = authService.getToken() || localStorage.getItem('jwtToken');
      const headers: any = {
        'Content-Type': 'application/json'
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Create axios instance for telephone API (port 8071)
      const telephoneApi = axios.create({
        baseURL: 'http://localhost:8071/api',
        headers,
        timeout: 10000
      });

      const response = await telephoneApi.get<TelephoneResponse>(
        `/ask-call/telephone?listId=${appointment.listID}&callId=${appointment.callID}`
      );

      if (response.data && response.data.askTelephone) {
        setTelephoneNumber(response.data.askTelephone);
      } else {
        setPhoneError('Numéro de téléphone non disponible');
      }
    } catch (error: any) {
      console.error('Error fetching telephone number:', error);
      setPhoneError(
        error.response?.status === 404 
          ? 'Numéro de téléphone non trouvé'
          : 'Erreur lors de la récupération du numéro'
      );
    } finally {
      setIsFetchingPhone(false);
    }
  }, [appointment.listID, appointment.callID]);

  // Copy to clipboard
  const handleCopyNumber = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!telephoneNumber) return;
    
    try {
      await navigator.clipboard.writeText(telephoneNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  }, [telephoneNumber]);

  const previewMessage = getPreviewMessage(appointment.appointmentMessage || '');
  const fullMessage = appointment.appointmentMessage || '';
  const hasFullMessage = fullMessage.length > previewMessage.length;
  
  const priorityColors = getPriorityColor(appointment.importance);
  const appointmentTime = parseISO(appointment.appointmentTimeUTC);

  return (
    <div 
      className="group relative overflow-hidden rounded-2xl border border-gray-100/50 bg-white/90 backdrop-blur-sm p-4 shadow-lg transition-all duration-300 appointment-card-hover cursor-pointer transform hover:-translate-y-1 hover:shadow-xl"
      onClick={onClick}
      style={{ minHeight: '300px', maxHeight: '400px' }}
    >
      {/* Gradient background effect */}
      <div className={`absolute inset-0 bg-gradient-to-br ${priorityColors.bg} opacity-50`}></div>
      
      {/* Animated priority indicator bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b ${priorityColors.gradient} ${priorityColors.glow}`}></div>
      
      {/* Content */}
      <div className="relative ml-4 h-full flex flex-col">
        {/* Header with priority and time */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`relative px-3 py-1.5 rounded-full ${priorityColors.bg} ${priorityColors.text} border ${priorityColors.border} backdrop-blur-sm ${priorityColors.glow}`}>
              <div className={`absolute inset-0 rounded-full bg-gradient-to-r ${priorityColors.gradient} opacity-10`}></div>
              <span className="relative text-xs font-semibold">
                {getPriorityLabel(appointment.importance)}
              </span>
            </div>
            <div className="text-xs text-gray-500 bg-gray-100/50 px-2 py-1 rounded-lg backdrop-blur-sm">
              ID: {appointment.id}
            </div>
          </div>
          
          <div className="text-right">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full animate-pulse"></div>
              <div className="text-sm font-semibold text-gray-900">
                {format(appointmentTime, 'HH:mm')}
              </div>
            </div>
            <div className="text-xs text-gray-500 bg-white/50 px-2 py-1 rounded-lg">
              {format(appointmentTime, 'dd/MM/yy')}
            </div>
          </div>
        </div>

        {/* Telephone Fetch Button - Enhanced */}
        <div className="mb-3 flex-shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-gradient-to-br from-green-100 to-green-200 rounded-lg">
              <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </div>
            <span className="text-sm font-medium text-gray-700">Téléphone:</span>
          </div>
          
          {telephoneNumber ? (
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-green-700 bg-gradient-to-r from-green-50/50 to-emerald-50/50 p-2 rounded-lg border border-green-200 flex-1 truncate">
                {telephoneNumber}
              </div>
              <button
                onClick={handleCopyNumber}
                className="ml-2 p-2 bg-gradient-to-r from-green-100 to-green-200 text-green-700 rounded-lg hover:shadow-md transition-all duration-300 transform hover:scale-110"
              >
                {copied ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                )}
              </button>
            </div>
          ) : (
            <button
              onClick={fetchTelephoneNumber}
              disabled={isFetchingPhone}
              className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border transition-all duration-300 transform hover:scale-105 ${
                isFetchingPhone
                  ? 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-600 border-gray-300 cursor-not-allowed'
                  : 'bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 border-green-200 hover:bg-gradient-to-r hover:from-green-100 hover:to-emerald-100 hover:shadow-md'
              }`}
            >
              {isFetchingPhone ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-green-600 border-t-transparent"></div>
                  Chargement...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  Taper pour voir le téléphone
                </>
              )}
            </button>
          )}
          
          {phoneError && (
            <div className="mt-2 text-xs text-red-600 bg-red-50/50 p-2 rounded-lg border border-red-200 animate-fadeIn">
              {phoneError}
            </div>
          )}
          
          <div className="text-xs text-gray-500 mt-2 flex gap-4">
            <span>ListID: {appointment.listID}</span>
            <span>CallID: {appointment.callID}</span>
          </div>
        </div>

        {/* Agent Info - Enhanced */}
        <div className="mb-3 flex-shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-gradient-to-br from-blue-100 to-blue-200 rounded-lg">
              <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <span className="text-sm font-medium text-gray-700">Agent:</span>
            <span className="text-sm font-semibold text-gray-900">
              {(appointment.agentID)}
            </span>
          </div>
        </div>

        {/* Message Preview - Enhanced */}
        <div className="mb-3 flex-1 min-h-0">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg">
              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <span className="text-sm font-medium text-gray-700">Message:</span>
          </div>
          <div className="h-full">
            <p className="text-sm text-gray-600 line-clamp-3 bg-white/50 p-3 rounded-lg border border-gray-100 hover:bg-gray-50/80 transition-colors duration-300 h-full overflow-hidden">
              {previewMessage}
            </p>
          </div>
        </div>

        {/* Expand/Collapse Button - Enhanced */}
        {hasFullMessage && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-gray-50 to-white text-gray-700 hover:text-blue-600 font-medium transition-all duration-300 hover:shadow-md border border-gray-200 transform hover:scale-105 text-xs flex-shrink-0"
          >
            {isExpanded ? (
              <>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                </svg>
                Masquer les détails
              </>
            ) : (
              <>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                Afficher les détails
              </>
            )}
          </button>
        )}

        {/* Full Message (Expanded) - Enhanced */}
        {isExpanded && hasFullMessage && (
          <div className="mt-3 pt-3 border-t border-gray-200/50 animate-fadeIn flex-shrink-0">
            <div className="bg-gradient-to-br from-gray-50/80 to-white/80 rounded-lg p-3 backdrop-blur-sm border border-gray-200/50">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-xs font-semibold text-gray-700">Message complet:</span>
              </div>
              <div className="max-h-40 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                <p className="text-xs text-gray-600 whitespace-pre-wrap leading-relaxed">
                  {fullMessage}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

AppointmentCard.displayName = 'AppointmentCard';

// Enhanced Filter Modal Component
const FilterModal: React.FC<FilterModalProps> = ({ session, onClose, onApplyFilters }) => {
  const [localPriorityFilter, setLocalPriorityFilter] = useState(session.priorityFilter);
  const [localTimeFilter, setLocalTimeFilter] = useState(session.timeFilter);
  const [localDateFilter, setLocalDateFilter] = useState(session.dateFilter);
  const [localHourFilter, setLocalHourFilter] = useState(session.hourFilter);

  const handleApply = useCallback(() => {
    onApplyFilters({
      priorityFilter: localPriorityFilter,
      timeFilter: localTimeFilter,
      dateFilter: localDateFilter,
      hourFilter: localHourFilter
    });
    onClose();
  }, [localPriorityFilter, localTimeFilter, localDateFilter, localHourFilter, onApplyFilters, onClose]);

  const handleReset = useCallback(() => {
    setLocalPriorityFilter('all');
    setLocalTimeFilter('all');
    setLocalDateFilter('all');
    setLocalHourFilter('all');
  }, []);

  // Get unique dates from appointments
  const uniqueDates = useMemo(() => {
    const dates = session.searchResults.map(app => {
      const date = new Date(app.appointmentTimeUTC);
      return format(date, 'yyyy-MM-dd');
    });
    return Array.from(new Set(dates)).sort();
  }, [session.searchResults]);

  // Get unique hours from appointments
  const uniqueHours = useMemo(() => {
    const hours = session.searchResults.map(app => {
      const date = new Date(app.appointmentTimeUTC);
      return format(date, 'HH:00');
    });
    return Array.from(new Set(hours)).sort();
  }, [session.searchResults]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-white/90 backdrop-blur-sm rounded-3xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-200/50 shadow-2xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent animate-gradient">
              Filtres de Session
            </h3>
            <p className="text-gray-600 mt-2">
              {session.searchName} • {session.searchResults.length} rendez-vous
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors transform hover:scale-110"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-6">
          {/* Priority Filter - Enhanced */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              🎯 Priorité
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {['all', '0', '1', '2', '3', '4', '5'].map(priority => {
                const labels: Record<string, string> = {
                  'all': 'Toutes priorités',
                  '0': '⚪ Indéfini',
                  '1': '🔵 Très basse',
                  '2': '🟢 Basse',
                  '3': '🟡 Moyenne',
                  '4': '🟠 Haute',
                  '5': '🔴 Très haute'
                };
                return (
                  <button
                    key={priority}
                    onClick={() => setLocalPriorityFilter(priority)}
                    className={`px-4 py-3 rounded-xl border transition-all duration-300 transform hover:scale-105 ${
                      localPriorityFilter === priority 
                        ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-transparent shadow-lg' 
                        : 'bg-white/80 text-gray-700 border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    {labels[priority]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Filter - Enhanced */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              🕒 Période de la journée
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { value: 'all', label: 'Toute la journée' },
                { value: 'morning', label: '☀️ Matin (07h-12h)' },
                { value: 'afternoon', label: '🌤️ Après-midi (12h-17h)' },
                { value: 'evening', label: '🌙 Soir (17h+)' }
              ].map(option => (
                <button
                  key={option.value}
                  onClick={() => setLocalTimeFilter(option.value)}
                  className={`px-4 py-3 rounded-xl border transition-all duration-300 transform hover:scale-105 ${
                    localTimeFilter === option.value 
                      ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white border-transparent shadow-lg' 
                      : 'bg-white/80 text-gray-700 border-gray-200 hover:border-emerald-300'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date Filter - Enhanced */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              📅 Date spécifique
            </label>
            <div className="space-y-3">
              <button
                onClick={() => setLocalDateFilter('all')}
                className={`w-full px-4 py-3 rounded-xl border transition-all duration-300 transform hover:scale-105 ${
                  localDateFilter === 'all' 
                    ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white border-transparent shadow-lg' 
                    : 'bg-white/80 text-gray-700 border-gray-200 hover:border-amber-300'
                }`}
              >
                Toutes les dates
              </button>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-40 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                {uniqueDates.map(date => (
                  <button
                    key={date}
                    onClick={() => setLocalDateFilter(date)}
                    className={`px-3 py-2 rounded-lg border transition-all duration-300 transform hover:scale-105 ${
                      localDateFilter === date 
                        ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white border-transparent shadow' 
                        : 'bg-white/80 text-gray-700 border-gray-200 hover:border-amber-300'
                    }`}
                  >
                    {format(new Date(date), 'dd/MM/yyyy')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Hour Filter - Enhanced */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              ⏰ Heure spécifique
            </label>
            <div className="space-y-3">
              <button
                onClick={() => setLocalHourFilter('all')}
                className={`w-full px-4 py-3 rounded-xl border transition-all duration-300 transform hover:scale-105 ${
                  localHourFilter === 'all' 
                    ? 'bg-gradient-to-r from-purple-500 to-pink-600 text-white border-transparent shadow-lg' 
                    : 'bg-white/80 text-gray-700 border-gray-200 hover:border-purple-300'
                }`}
              >
                Toutes les heures
              </button>
              <div className="grid grid-cols-3 md:grid-cols-4 gap-3 max-h-40 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                {uniqueHours.map(hour => (
                  <button
                    key={hour}
                    onClick={() => setLocalHourFilter(hour)}
                    className={`px-3 py-2 rounded-lg border transition-all duration-300 transform hover:scale-105 ${
                      localHourFilter === hour 
                        ? 'bg-gradient-to-r from-purple-500 to-pink-600 text-white border-transparent shadow' 
                        : 'bg-white/80 text-gray-700 border-gray-200 hover:border-purple-300'
                    }`}
                  >
                    {hour}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-4 mt-8 pt-8 border-t border-gray-200">
          <button
            onClick={handleReset}
            className="px-6 py-3 bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 rounded-xl hover:shadow-lg transition-all duration-300 font-medium transform hover:scale-105"
          >
            Réinitialiser
          </button>
          <button
            onClick={handleApply}
            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 font-medium transform hover:scale-105"
          >
            Appliquer les filtres
          </button>
        </div>
      </div>
    </div>
  );
};

// Enhanced Search Results Component with Proper Container Sizing
const SearchResults = React.memo(({ 
  session, 
  agents, 
  onClose,
  onFiltersUpdate,
  onAppointmentClick,
  onLoadMore
}: SearchResultsProps & { onLoadMore?: (sessionId: string) => void }) => {
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [isNearBottom, setIsNearBottom] = useState(false);
  const listRef = React.useRef<HTMLDivElement>(null);

  // Filter appointments based on all filters
  const filteredAppointments = useMemo(() => {
    return session.searchResults.filter(appointment => {
      // Priority filter
      if (session.priorityFilter !== 'all') {
        if (session.priorityFilter === '0' && appointment.importance !== 0) return false;
        if (session.priorityFilter !== '0' && appointment.importance !== parseInt(session.priorityFilter)) return false;
      }
      
      // Time filter (preset time periods)
      if (session.timeFilter !== 'all') {
        const appointmentTime = new Date(appointment.appointmentTimeUTC);
        const hour = appointmentTime.getHours();
        
        if (session.timeFilter === 'morning' && (hour < 7 || hour >= 11)) return false;
        if (session.timeFilter === 'afternoon' && (hour < 11 || hour >= 16)) return false;
        if (session.timeFilter === 'evening' && hour < 16) return false;
      }
      
      // Date filter
      if (session.dateFilter !== 'all') {
        const appointmentDate = format(new Date(appointment.appointmentTimeUTC), 'yyyy-MM-dd');
        if (appointmentDate !== session.dateFilter) return false;
      }
      
      // Hour filter
      if (session.hourFilter !== 'all') {
        const appointmentHour = format(new Date(appointment.appointmentTimeUTC), 'HH:00');
        if (appointmentHour !== session.hourFilter) return false;
      }
      
      return true;
    }).sort((a, b) => {
      return new Date(a.appointmentTimeUTC).getTime() - new Date(b.appointmentTimeUTC).getTime();
    });
  }, [session.searchResults, session.priorityFilter, session.timeFilter, session.dateFilter, session.hourFilter]);

  // Calculate session age
  const sessionAge = useMemo(() => {
    return differenceInMinutes(Date.now(), session.createdAt);
  }, [session.createdAt]);

  // Check if session is expired (5 minutes)
  const isExpired = sessionAge >= 5;

  // Get agents string
  const agentsString = useMemo(() => {
    return session.agents.map(a => a.username).join(', ');
  }, [session.agents]);

  // Handle filter update
  const handleFilterUpdate = useCallback((filters: {
    priorityFilter: string;
    timeFilter: string;
    dateFilter: string;
    hourFilter: string;
  }) => {
    onFiltersUpdate(session.id, filters);
  }, [session.id, onFiltersUpdate]);

  // Get active filter count
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (session.priorityFilter !== 'all') count++;
    if (session.timeFilter !== 'all') count++;
    if (session.dateFilter !== 'all') count++;
    if (session.hourFilter !== 'all') count++;
    return count;
  }, [session.priorityFilter, session.timeFilter, session.dateFilter, session.hourFilter]);

  // Handle scroll for infinite loading
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const element = e.currentTarget;
    const scrollBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    
    // Load more when near bottom (100px from bottom)
    if (scrollBottom < 100 && onLoadMore && !session.isLoadingMore) {
      setIsNearBottom(true);
      setTimeout(() => {
        onLoadMore(session.id);
      }, 100);
    } else {
      setIsNearBottom(false);
    }
  }, [onLoadMore, session.id, session.isLoadingMore]);

  // Virtualized list setup - Increased height for better visibility
  const visibleHeight = 700; // Increased from 600 to 700
  const itemHeight = 320; // Fixed height for AppointmentCard

  return (
    <div className="h-60px flex flex-col bg-gradient-to-br from-emerald-50/80 to-green-50/80 backdrop-blur-sm rounded-3xl p-6 border border-emerald-200/50 shadow-xl min-h-0">
      {/* Header - Enhanced */}
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <div>
          <h3 className="text-xl font-bold text-emerald-800">
            {session.searchName}
          </h3> 
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <div className="text-sm text-emerald-600">
              {session.agents.length} agent(s) • {filteredAppointments.length} rendez-vous
              {session.totalResults > session.searchResults.length && (
                <span className="ml-2 text-xs text-gray-500">
                  ({session.searchResults.length} sur {session.totalResults} chargés)
                </span>
              )}
            </div>
            <div className={`px-2 py-1 rounded text-xs font-semibold transition-all duration-300 ${
              isExpired 
                ? 'bg-red-100 text-red-700 animate-pulse' 
                : 'bg-emerald-100 text-emerald-700'
            }`}>
              {isExpired ? 'Expiré' : `${5 - sessionAge}min restantes`}
            </div>
          </div>
          <div className="text-xs text-gray-600 mt-1">
            Sondage: {session.survey.title || `Sondage ${session.survey.id}`}
          </div>
          <div className="text-xs text-gray-600">
            Agents: {agentsString}
          </div>
        </div>
        <button
          onClick={onClose}
          className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 text-sm font-medium transform hover:scale-105 flex-shrink-0"
        >
          Fermer
        </button>
      </div>

      {/* Filter Button - Enhanced */}
      <div className="mb-6 flex-shrink-0">
        <button
          onClick={() => setShowFilterModal(true)}
          className="w-full flex items-center justify-between px-4 py-3 bg-white/80 backdrop-blur-sm border border-emerald-200/50 rounded-xl hover:shadow-lg transition-all duration-300 transform hover:scale-105"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-emerald-100 to-green-100 rounded-lg">
              <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
            </div>
            <div className="text-left">
              <div className="font-semibold text-gray-800">Filtres de recherche</div>
              <div className="text-sm text-gray-600">
                {activeFilterCount > 0 
                  ? `${activeFilterCount} filtre(s) actif(s)` 
                  : 'Cliquez pour ajouter des filtres'}
              </div>
            </div>
          </div>
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>
      
      {/* Results - Using virtualized list with proper container sizing */}
      <div 
        className="flex-1 min-h-0"
        ref={listRef}
      >
        {filteredAppointments.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-8 h-full">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-gray-100/80 to-gray-200/80 rounded-2xl mb-6 backdrop-blur-sm animate-pulse">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h4 className="text-xl font-bold text-gray-700 mb-3">Aucun rendez-vous</h4>
            <p className="text-gray-600 max-w-sm">
              Aucun rendez-vous ne correspond aux filtres sélectionnés
            </p>
          </div>
        ) : (
          <VirtualizedList
            items={filteredAppointments}
            itemHeight={itemHeight}
            visibleHeight={visibleHeight}
            loading={session.isLoadingMore}
            className="pr-2"
            renderItem={(appointment, index) => (
              <div 
                key={`${appointment.id}-${index}`} 
                className="animate-fadeInUp mb-4"
              >
                <AppointmentCard 
                  appointment={appointment}
                  agents={agents}
                  onClick={() => onAppointmentClick(appointment)}
                />
              </div>
            )}
          />
        )}
      </div>

      {/* Load More Button */}
      {onLoadMore && session.totalResults > session.searchResults.length && (
        <div className="mt-4 pt-4 border-t border-emerald-200/50 flex-shrink-0">
          <button
            onClick={() => onLoadMore(session.id)}
            disabled={session.isLoadingMore}
            className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105"
          >
            {session.isLoadingMore ? (
              <span className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                Chargement...
              </span>
            ) : (
              `Charger plus (${session.searchResults.length}/${session.totalResults})`
            )}
          </button>
        </div>
      )}

      {/* Session Info Footer - Enhanced */}
      <div className="mt-4 pt-4 border-t border-emerald-200/50 flex-shrink-0">
        <div className="flex justify-between items-center text-xs text-gray-600">
          <div>
            Recherche effectuée à {format(new Date(session.createdAt), 'HH:mm')}
          </div>
          <div className="font-semibold">
            {filteredAppointments.length} rendez-vous affichés
          </div>
        </div>
      </div>

      {/* Filter Modal */}
      {showFilterModal && (
        <FilterModal
          session={session}
          onClose={() => setShowFilterModal(false)}
          onApplyFilters={handleFilterUpdate}
        />
      )}
    </div>
  );
});

SearchResults.displayName = 'SearchResults';

// Enhanced Main Appointments List Component with Proper Container Sizing
const AppointmentsList = React.memo(({ 
  selectedDate, 
  appointments, 
  loading, 
  agents,
  priorityFilter, 
  timeFilter,
  onPriorityFilterChange,
  onTimeFilterChange,
  sessionName,
  onAppointmentClick
}: AppointmentsListProps) => {
  
  // Filter appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter(appointment => {
      // Priority filter
      if (priorityFilter !== 'all') {
        if (priorityFilter === '0' && appointment.importance !== 0) return false;
        if (priorityFilter !== '0' && appointment.importance !== parseInt(priorityFilter)) return false;
      }
      
      // Time filter
      if (timeFilter !== 'all') {
        const appointmentTime = new Date(appointment.appointmentTimeUTC);
        const hour = appointmentTime.getHours();
        
        if (timeFilter === 'morning' && (hour < 7 || hour >= 11)) return false;
        if (timeFilter === 'afternoon' && (hour < 11 || hour >= 16)) return false;
        if (timeFilter === 'evening' && hour < 16) return false;
      }
      
      return true;
    }).sort((a, b) => {
      return new Date(a.appointmentTimeUTC).getTime() - new Date(b.appointmentTimeUTC).getTime();
    });
  }, [appointments, priorityFilter, timeFilter]);

  // Statistics - Enhanced
  const stats = useMemo(() => {
    const total = filteredAppointments.length;
    const byPriority = filteredAppointments.reduce((acc, app) => {
      acc[app.importance] = (acc[app.importance] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);
    
    const uniqueAgents = new Set(filteredAppointments.map(app => app.agentId)).size;
    
    // Calculate average importance
    const totalImportance = filteredAppointments.reduce((sum, app) => sum + app.importance, 0);
    const averageImportance = total > 0 ? (totalImportance / total).toFixed(1) : '0.0';
    
    return { total, byPriority, uniqueAgents, averageImportance };
  }, [filteredAppointments]);

  if (!selectedDate) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-gradient-to-br from-gray-50/80 to-white/80 backdrop-blur-sm rounded-3xl p-8 border border-gray-200/50">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-100/80 to-indigo-100/80 rounded-2xl mb-6 backdrop-blur-sm animate-pulse">
            <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold bg-gradient-to-r from-gray-700 to-gray-900 bg-clip-text text-transparent mb-3 animate-gradient">
            {sessionName || 'Sélectionnez une date'}
          </h3>
          <p className="text-gray-600">
            {sessionName 
              ? 'Aucun rendez-vous pour cette session' 
              : 'Cliquez sur une date dans le calendrier pour voir les rendez-vous'}
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-gray-50/80 to-white/80 backdrop-blur-sm rounded-3xl">
        <LoadingSpinner text="Chargement des rendez-vous..." />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-gray-50/80 to-white/80 backdrop-blur-sm rounded-3xl p-6 border border-gray-200/50 shadow-xl min-h-0">
      {/* Header - Enhanced */}
      <div className="mb-8 flex-shrink-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-2xl font-bold bg-gradient-to-r from-gray-800 via-blue-600 to-indigo-600 bg-clip-text text-transparent animate-gradient">
              {sessionName || format(selectedDate, 'EEEE d MMMM yyyy', { locale: fr })}
            </h3>
            <div className="flex items-center gap-3 mt-2">
              <div className="px-3 py-1.5 bg-gradient-to-r from-blue-500/10 to-blue-600/10 text-blue-700 rounded-xl text-sm font-semibold transform hover:scale-105 transition-transform duration-300">
                {stats.total} rendez-vous
              </div>
              <div className="px-3 py-1.5 bg-gradient-to-r from-emerald-500/10 to-green-600/10 text-emerald-700 rounded-xl text-sm font-semibold transform hover:scale-105 transition-transform duration-300">
                {stats.uniqueAgents} agents
              </div>
              {stats.total > 0 && (
                <div className="px-3 py-1.5 bg-gradient-to-r from-amber-500/10 to-orange-600/10 text-amber-700 rounded-xl text-sm font-semibold transform hover:scale-105 transition-transform duration-300">
                  Priorité: {stats.averageImportance}/5
                </div>
              )}
            </div>
          </div>
          
          {/* Date Navigation - Enhanced */}
          <div className="flex items-center gap-2">
            <div className="px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 transform hover:scale-105 transition-transform duration-300">
              <span className="text-sm font-semibold text-blue-700">
                {format(selectedDate, 'dd/MM/yyyy')}
              </span>
            </div>
          </div>
        </div>

        {/* Filters - Enhanced */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {/* Priority Filter */}
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-amber-400 to-orange-500 rounded-xl blur opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
            <select
              value={priorityFilter}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onPriorityFilterChange(e.target.value)}
              className="relative w-full bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-xl px-4 py-3 text-gray-700 text-sm font-medium focus:ring-3 focus:ring-amber-500/30 focus:border-amber-500 outline-none transition-all duration-300 hover:border-amber-300 transform hover:scale-105"
            >
              <option value="all">🎯 Toutes priorités</option>
              <option value="0">⚪ Indéfini</option>
              <option value="1">🔵 Très basse</option>
              <option value="2">🟢 Basse</option>
              <option value="3">🟡 Moyenne</option>
              <option value="4">🟠 Haute</option>
              <option value="5">🔴 Très haute</option>
            </select>
          </div>

          {/* Time Filter */}
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-400 to-green-500 rounded-xl blur opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
            <select
              value={timeFilter}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => onTimeFilterChange(e.target.value)}
              className="relative w-full bg-white/80 backdrop-blur-sm border border-gray-200/50 rounded-xl px-4 py-3 text-gray-700 text-sm font-medium focus:ring-3 focus:ring-emerald-500/30 focus:border-emerald-500 outline-none transition-all duration-300 hover:border-emerald-300 transform hover:scale-105"
            >
              <option value="all">🕒 Toute la journée</option>
              <option value="morning">☀️ Matin (7h-11h)</option>
              <option value="afternoon">🌤️ Après-midi (11h-16h)</option>
              <option value="evening">🌙 Soir (16h+)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Appointments List - Using virtualized list with proper container sizing */}
      <div className="flex-1 min-h-0">
        {filteredAppointments.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-8 h-full">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-gray-100/80 to-gray-200/80 rounded-2xl mb-6 backdrop-blur-sm animate-pulse">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h4 className="text-xl font-bold text-gray-700 mb-3">Aucun rendez-vous</h4>
            <p className="text-gray-600 max-w-sm">
              {appointments.length === 0 
                ? "Aucun rendez-vous programmé pour cette date" 
                : "Aucun rendez-vous ne correspond aux filtres sélectionnés"}
            </p>
          </div>
        ) : (
          <VirtualizedList
            items={filteredAppointments}
            itemHeight={320}
            visibleHeight={700} // Increased from 600 to 700
            className="pr-2"
            renderItem={(appointment, index) => (
              <div 
                key={appointment.id} 
                className="animate-fadeInUp mb-4"
              >
                <AppointmentCard 
                  appointment={appointment}
                  agents={agents}
                  onClick={() => onAppointmentClick(appointment)}
                />
              </div>
            )}
          />
        )}
      </div>
    </div>
  );
});

AppointmentsList.displayName = 'AppointmentsList';

// Enhanced Main Supervisor Calendar Component with Fixed Container Sizes
const AppointmentCalendar: React.FC = () => {
  // State management
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [dailyCounts, setDailyCounts] = useState<DailyCounts>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingAppointments, setLoadingAppointments] = useState<boolean>(false);
  const [loadingSurvey, setLoadingSurvey] = useState<boolean>(false);
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [timeFilter, setTimeFilter] = useState<string>('all');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [allSurveysLoaded, setAllSurveysLoaded] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  
  // Search session state
  const [selectedAgents, setSelectedAgents] = useState<Agent[]>([]);
  const [searchSessions, setSearchSessions] = useState<SearchSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [searching, setSearching] = useState<boolean>(false);
  
  // Date and time range state
  const [dateRangeStart, setDateRangeStart] = useState<string>('');
  const [dateRangeEnd, setDateRangeEnd] = useState<string>('');
  const [timeRangeStart, setTimeRangeStart] = useState<string>('09:00');
  const [timeRangeEnd, setTimeRangeEnd] = useState<string>('17:00');
  const [useDateRange, setUseDateRange] = useState<boolean>(false);
  const [useTimeRange, setUseTimeRange] = useState<boolean>(false);

  // Appointment modal state
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  // Performance optimization states
  const [appointmentsCache, setAppointmentsCache] = useState<Record<string, Appointment[]>>({});
  const [dailyCountsCache, setDailyCountsCache] = useState<Record<string, DailyCounts>>({});

  // Initialize auth data
  useEffect(() => {
    const user: UserInfo | null = authService.getCurrentUser();
    const token = authService.getToken();
    
    if (user && token) {
      setAuthToken(token);
    } else {
      const storedToken = localStorage.getItem('jwtToken');
      if (storedToken) {
        setAuthToken(storedToken);
      }
    }
  }, []);

  // Clean up expired sessions every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setSearchSessions(prev => prev.filter(session => {
        const ageInMinutes = Math.floor((now - session.createdAt) / (1000 * 60));
        return ageInMinutes < 5;
      }));
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, []);

  // API configuration for appointments (port 8073) with timeout
  const appointmentsApi = useMemo(() => {
    const headers: any = {
      'Content-Type': 'application/json'
    };

    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    return axios.create({
      baseURL: 'http://localhost:8073/api',
      headers,
      timeout: 30000 // 30 second timeout for large datasets
    });
  }, [authToken]);

  // Separate API for agents (port 8070) with timeout
  const agentsApi = useMemo(() => {
    const headers: any = {
      'Content-Type': 'application/json'
    };

    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    return axios.create({
      baseURL: 'http://localhost:8070/api',
      headers,
      timeout: 15000 // 15 second timeout
    });
  }, [authToken]);

  // Fetch all surveys sequentially
  useEffect(() => {
    const fetchAllSurveys = async () => {
      if (!authToken) {
        setApiError('Token d\'authentification manquant');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setApiError(null);
        
        const surveysList: Survey[] = [];
        let surveyId = 1;
        let hasMoreSurveys = true;
        let consecutiveErrors = 0;
        const maxConsecutiveErrors = 3;
        const maxSurveys = 50; // Safety limit

        while (hasMoreSurveys && consecutiveErrors < maxConsecutiveErrors && surveyId <= maxSurveys) {
          try {
            const response = await appointmentsApi.get(`/test/survey/${surveyId}`);
            if (response.data) {
              surveysList.push(response.data);
              surveyId++;
              consecutiveErrors = 0;
            } else {
              hasMoreSurveys = false;
            }
          } catch (error: any) {
            if (error.response?.status === 404) {
              hasMoreSurveys = false;
            } else {
              console.warn(`Warning fetching survey ${surveyId}:`, error.message);
              consecutiveErrors++;
              if (consecutiveErrors >= maxConsecutiveErrors) {
                hasMoreSurveys = false;
                if (surveysList.length === 0) {
                  setApiError('Impossible de charger les sondages. Vérifiez la connexion au serveur.');
                }
              }
            }
          }
        }

        setSurveys(surveysList);
        setAllSurveysLoaded(true);
        
        if (surveysList.length > 0) {
          setSelectedSurvey(surveysList[0]);
        }
      } catch (error) {
        console.error('Error fetching surveys:', error);
        setApiError('Erreur lors du chargement des sondages');
      } finally {
        setLoading(false);
      }
    };

    fetchAllSurveys();
  }, [appointmentsApi, authToken]);

  // Fetch agents list from port 8070
  useEffect(() => {
    const fetchAgents = async () => {
      if (!authToken) return;

      try {
        const response = await agentsApi.get('/agents');
        if (response.data && Array.isArray(response.data)) {
          const agentsData: Agent[] = response.data.map((agent: any) => ({
            id: agent.id,
            username: agent.username || `Agent ${agent.id}`,
            email: agent.email,
            firstName: agent.firstName,
            lastName: agent.lastName,
            role: agent.role || 'UNKNOWN'
          }));
          setAgents(agentsData);
        } else {
          console.warn('Unexpected agents response format:', response.data);
          setAgents([]);
        }
      } catch (error) {
        console.error('Error fetching agents:', error);
        setApiError('Erreur lors du chargement de la liste des agents');
        setAgents([]);
      }
    };

    fetchAgents();
  }, [agentsApi, authToken]);

  // Fetch daily counts when survey is selected
  useEffect(() => {
    const fetchDailyCounts = async () => {
      if (!selectedSurvey || !authToken) return;

      try {
        setLoadingSurvey(true);
        setApiError(null);
        const year = getYear(currentDate);
        const month = getMonth(currentDate) + 1;
        const cacheKey = `${selectedSurvey.id}-${year}-${month}`;
        
        // Check cache first
        if (dailyCountsCache[cacheKey]) {
          setDailyCounts(dailyCountsCache[cacheKey]);
          setLoadingSurvey(false);
          return;
        }
        
        const response = await appointmentsApi.get<DailyCounts>(
          `/appointments/daily-counts/month?year=${year}&month=${month}&surveyId=${selectedSurvey.id}`
        );
        
        setDailyCounts(response.data);
        // Cache the result
        setDailyCountsCache(prev => ({
          ...prev,
          [cacheKey]: response.data
        }));
      } catch (error) {
        console.error('Error fetching daily counts:', error);
        setDailyCounts([]);
        setApiError('Erreur lors du chargement des statistiques mensuelles');
      } finally {
        setLoadingSurvey(false);
      }
    };

    if (selectedSurvey) {
      fetchDailyCounts();
    }
  }, [selectedSurvey, currentDate, appointmentsApi, authToken, dailyCountsCache]);

  // Create a map of date -> count for easy lookup
  const dailyCountsMap = useMemo(() => {
    const map: Record<string, number> = {};
    dailyCounts.forEach(item => {
      map[item.date] = item.count;
    });
    return map;
  }, [dailyCounts]);

  // Helper function to get count style
  const getCountStyle = useCallback((count: number): { 
    color: string; 
    size: string; 
    gradient: string 
  } => {
    if (count === 0) return { 
      color: 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-600 shadow', 
      size: 'w-7 h-7 text-xs',
      gradient: 'from-gray-100 to-gray-200'
    };
    if (count <= 3) return { 
      color: 'bg-gradient-to-br from-emerald-100 to-emerald-300 text-emerald-800 shadow-lg shadow-emerald-200/50', 
      size: 'w-7 h-7 text-sm',
      gradient: 'from-emerald-100 to-emerald-300'
    };
    if (count <= 8) return { 
      color: 'bg-gradient-to-br from-amber-100 to-amber-300 text-amber-800 shadow-lg shadow-amber-200/50', 
      size: 'w-8 h-8 text-sm',
      gradient: 'from-amber-100 to-amber-300'
    };
    if (count <= 15) return { 
      color: 'bg-gradient-to-br from-orange-100 to-orange-300 text-orange-800 shadow-lg shadow-orange-200/50', 
      size: 'w-9 h-9 text-sm',
      gradient: 'from-orange-100 to-orange-300'
    };
    return { 
      color: 'bg-gradient-to-br from-rose-100 to-rose-300 text-rose-800 shadow-lg shadow-rose-200/50', 
      size: 'w-10 h-10 text-sm font-bold',
      gradient: 'from-rose-100 to-rose-300'
    };
  }, []);

  // Fetch appointments for selected date
  const fetchAppointments = useCallback(async (date: Date) => {
    if (!selectedSurvey || !authToken) return;

    try {
      setLoadingAppointments(true);
      setSelectedDate(date);
      setApiError(null);
      
      const dateString = format(date, 'yyyy-MM-dd');
      const cacheKey = `${selectedSurvey.id}-${dateString}`;
      
      // Check cache first
      if (appointmentsCache[cacheKey]) {
        setAppointments(appointmentsCache[cacheKey]);
        setLoadingAppointments(false);
        return;
      }
      
      const response = await appointmentsApi.get<Appointment[]>(
        `/appointments/by-date?date=${dateString}&surveyId=${selectedSurvey.id}`
      );
      
      setAppointments(response.data);
      // Cache the result
      setAppointmentsCache(prev => ({
        ...prev,
        [cacheKey]: response.data
      }));
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setAppointments([]);
      setApiError('Erreur lors du chargement des rendez-vous');
    } finally {
      setLoadingAppointments(false);
    }
  }, [selectedSurvey, appointmentsApi, authToken, appointmentsCache]);

  // Create new search session - FIXED FOR MULTIPLE AGENTS
  const createSearchSession = useCallback(async () => {
    if (!selectedSurvey || selectedAgents.length === 0 || !authToken) return;

    try {
      setSearching(true);
      setApiError(null);
      
      // Create comma-separated list of agent IDs
      const agentIds = selectedAgents.map(agent => agent.id).join(',');
      
      // Build query parameters - FIXED: Using agentIds parameter as per your API
      const params = new URLSearchParams({
        surveyId: selectedSurvey.id.toString(),
        agentIds: agentIds // Using the correct parameter name
      });

      // Add date range if enabled
      if (useDateRange && dateRangeStart && dateRangeEnd) {
        params.append('startDate', dateRangeStart);
        params.append('endDate', dateRangeEnd);
      }

      // Add time range if enabled
      if (useTimeRange && timeRangeStart && timeRangeEnd) {
        params.append('startTime', timeRangeStart);
        params.append('endTime', timeRangeEnd);
      }
      
      console.log('Searching with params:', params.toString());
      
      const response = await appointmentsApi.get<Appointment[]>(
        `/appointments/by-agent-survey?${params.toString()}`
      );
      
      // Generate session name based on agents and time
      const sessionName = `Recherche ${selectedAgents.map(a => a.username).join(', ')} - ${format(new Date(), 'HH:mm')}`;
      
      // Create new session with default filters
      const newSession: SearchSession = {
        id: Date.now().toString(),
        agents: [...selectedAgents],
        survey: selectedSurvey,
        dateRangeStart: useDateRange ? dateRangeStart : undefined,
        dateRangeEnd: useDateRange ? dateRangeEnd : undefined,
        timeRangeStart: useTimeRange ? timeRangeStart : undefined,
        timeRangeEnd: useTimeRange ? timeRangeEnd : undefined,
        searchResults: response.data,
        totalResults: response.data.length,
        createdAt: Date.now(),
        searchName: sessionName,
        // Default filters
        priorityFilter: 'all',
        timeFilter: 'all',
        dateFilter: 'all',
        hourFilter: 'all'
      };
      
      // Add to sessions list
      setSearchSessions(prev => [...prev, newSession]);
      
      // Set as active session
      setActiveSessionId(newSession.id);
      
      // Reset search form
      setSelectedAgents([]);
      setDateRangeStart('');
      setDateRangeEnd('');
      setUseDateRange(false);
      setTimeRangeStart('09:00');
      setTimeRangeEnd('17:00');
      setUseTimeRange(false);
      
    } catch (error: any) {
      console.error('Error searching appointments by agent:', error);
      if (error.response) {
        console.error('Error details:', error.response.data);
        console.error('Error status:', error.response.status);
        console.error('Error headers:', error.response.headers);
        
        // Try alternative API endpoint or parameter format
        if (error.response.status === 400 || error.response.status === 500) {
          setApiError('Format de requête incorrect. Essayez avec un seul agent d\'abord.');
        } else {
          setApiError(`Erreur API (${error.response.status}): ${error.response.data?.message || 'Erreur lors de la recherche des rendez-vous par agent'}`);
        }
      } else if (error.request) {
        setApiError('Pas de réponse du serveur. Vérifiez votre connexion.');
      } else {
        setApiError('Erreur lors de la recherche des rendez-vous par agent');
      }
    } finally {
      setSearching(false);
    }
  }, [
    selectedSurvey, 
    selectedAgents, 
    useDateRange, 
    dateRangeStart, 
    dateRangeEnd, 
    useTimeRange, 
    timeRangeStart, 
    timeRangeEnd, 
    appointmentsApi, 
    authToken
  ]);

  // Load more appointments for a session (pagination/infinite scroll)
  const loadMoreAppointments = useCallback(async (sessionId: string) => {
    const session = searchSessions.find(s => s.id === sessionId);
    if (!session || session.isLoadingMore || !authToken) return;

    try {
      // Mark session as loading
      setSearchSessions(prev => prev.map(s => 
        s.id === sessionId ? { ...s, isLoadingMore: true } : s
      ));

      // Create comma-separated list of agent IDs
      const agentIds = session.agents.map(agent => agent.id).join(',');
      
      // Build query parameters with pagination
      const params = new URLSearchParams({
        surveyId: session.survey.id.toString(),
        agentIds: agentIds,
        offset: session.searchResults.length.toString(),
        limit: '50' // Load 50 more appointments
      });

      // Add date range if enabled
      if (session.dateRangeStart && session.dateRangeEnd) {
        params.append('startDate', session.dateRangeStart);
        params.append('endDate', session.dateRangeEnd);
      }

      // Add time range if enabled
      if (session.timeRangeStart && session.timeRangeEnd) {
        params.append('startTime', session.timeRangeStart);
        params.append('endTime', session.timeRangeEnd);
      }
      
      const response = await appointmentsApi.get<Appointment[]>(
        `/appointments/by-agent-survey?${params.toString()}`
      );
      
      // Update session with new appointments
      setSearchSessions(prev => prev.map(s => {
        if (s.id === sessionId) {
          return {
            ...s,
            searchResults: [...s.searchResults, ...response.data],
            totalResults: s.totalResults + response.data.length,
            isLoadingMore: false
          };
        }
        return s;
      }));
      
    } catch (error) {
      console.error('Error loading more appointments:', error);
      // Reset loading state
      setSearchSessions(prev => prev.map(s => 
        s.id === sessionId ? { ...s, isLoadingMore: false } : s
      ));
    }
  }, [searchSessions, appointmentsApi, authToken]);

  // Navigate to previous/next month
  const navigateMonth = useCallback((direction: number) => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + direction);
      return newDate;
    });
    setAppointments([]);
    setSelectedDate(null);
    setActiveSessionId(null);
  }, []);

  // Handle survey selection
  const handleSurveySelect = useCallback((surveyId: string) => {
    const survey = surveys.find(s => s.id.toString() === surveyId);
    if (survey) {
      setSelectedSurvey(survey);
      setAppointments([]);
      setSelectedDate(null);
      setActiveSessionId(null);
    }
  }, [surveys]);

  // Toggle agent selection
  const toggleAgentSelection = useCallback((agent: Agent) => {
    setSelectedAgents(prev => {
      const isSelected = prev.some(a => a.id === agent.id);
      if (isSelected) {
        return prev.filter(a => a.id !== agent.id);
      } else {
        return [...prev, agent];
      }
    });
  }, []);

  // Handle appointment click
  const handleAppointmentClick = useCallback((appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setIsModalOpen(true);
  }, []);

  // Handle modal close
  const handleModalClose = useCallback(() => {
    setIsModalOpen(false);
    setSelectedAppointment(null);
  }, []);

  // Filter agents by ENQUETEUR role
  const enqueteurAgents = useMemo(() => {
    return agents.filter(agent => agent.role === 'ENQUETEUR');
  }, [agents]);

  // Generate calendar days
  const calendarDays = useMemo((): CalendarDay[] => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    return days.map(day => {
      const dateString = format(day, 'yyyy-MM-dd');
      const count = dailyCountsMap[dateString] || 0;
      
      return {
        date: day,
        formattedDate: format(day, 'd'),
        isCurrentMonth: isSameMonth(day, currentDate),
        isToday: isToday(day),
        appointmentCount: count,
        dateString
      };
    });
  }, [currentDate, dailyCountsMap]);

  // Get day of week for grid column start
  const getDayColumnClass = useCallback((date: Date, index: number): string => {
    const dayOfWeek = date.getDay();
    const colStartClasses = [
      'col-start-7',
      'col-start-1',
      'col-start-2',
      'col-start-3',
      'col-start-4',
      'col-start-5',
      'col-start-6'
    ];
    
    return index === 0 ? colStartClasses[dayOfWeek] : '';
  }, []);

  // Calculate statistics
  const calendarStats = useMemo(() => {
    const totalAppointments = dailyCounts.reduce((sum, item) => sum + item.count, 0);
    const daysWithAppointments = dailyCounts.filter(item => item.count > 0).length;
    const maxAppointments = Math.max(...dailyCounts.map(item => item.count), 0);
    
    return { totalAppointments, daysWithAppointments, maxAppointments };
  }, [dailyCounts]);

  // Clear selected agents
  const clearSelectedAgents = useCallback(() => {
    setSelectedAgents([]);
  }, []);

  // Reset date range filters
  const resetDateRangeFilters = useCallback(() => {
    setDateRangeStart('');
    setDateRangeEnd('');
    setUseDateRange(false);
    setTimeRangeStart('09:00');
    setTimeRangeEnd('17:00');
    setUseTimeRange(false);
  }, []);

  // Close a search session
  const closeSearchSession = useCallback((sessionId: string) => {
    setSearchSessions(prev => prev.filter(session => session.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
    }
  }, [activeSessionId]);

  // Handle filter update for session
  const handleSessionFiltersUpdate = useCallback((sessionId: string, filters: {
    priorityFilter: string;
    timeFilter: string;
    dateFilter: string;
    hourFilter: string;
  }) => {
    setSearchSessions(prev => prev.map(session => {
      if (session.id === sessionId) {
        return {
          ...session,
          ...filters
        };
      }
      return session;
    }));
  }, []);

  // Get active session
  const activeSession = useMemo(() => {
    if (!activeSessionId) return null;
    return searchSessions.find(session => session.id === activeSessionId) || null;
  }, [activeSessionId, searchSessions]);

  // Enhanced day background function
  const getDayBackground = useCallback((day: CalendarDay, isSelected: boolean, isHovered: boolean) => {
    if (isSelected) {
      return 'bg-gradient-to-br from-blue-100 to-indigo-100 border-2 border-blue-400 shadow-xl scale-105';
    }
    
    if (day.isToday) {
      return 'bg-gradient-to-br from-blue-50/90 to-indigo-50/90 border-2 border-blue-300 shadow-lg';
    }
    
    if (isHovered) {
      return 'bg-gradient-to-br from-gray-50/90 to-gray-100/90 border border-gray-300/50 shadow-md';
    }
    
    if (day.date.getDay() === 0 || day.date.getDay() === 6) {
      return 'bg-gradient-to-br from-gray-50/80 to-gray-100/80 border border-gray-200/50';
    }
    
    return 'bg-white/90 border border-gray-200/50';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50/50 via-white/50 to-blue-50/50 p-4 md:p-6">
      {/* Appointment Modal */}
      {isModalOpen && (
        <AppointmentModal
          appointment={selectedAppointment}
          agents={agents}
          isOpen={isModalOpen}
          onClose={handleModalClose}
        />
      )}
      
      <div className="max-w-7xl mx-auto">
        {/* Enhanced Header with animations */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 rounded-2xl shadow-2xl transform hover:scale-105 transition-transform duration-300">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-gray-800 via-blue-600 to-indigo-600 bg-clip-text text-transparent animate-gradient">
                  Tableau de Bord Superviseur
                </h1>
                
              </div>
            </div>
            
            {/* Enhanced Stats Overview */}
            <div className="hidden lg:flex items-center gap-4">
              <div className="px-4 py-3 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200/50 transform hover:scale-105 transition-transform duration-300">
                <div className="text-sm text-gray-600">Sondages</div>
                <div className="text-xl font-bold text-blue-700">{surveys.length}</div>
              </div>
              <div className="px-4 py-3 bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl border border-emerald-200/50 transform hover:scale-105 transition-transform duration-300">
                <div className="text-sm text-gray-600">Sessions</div>
                <div className="text-xl font-bold text-emerald-700">{searchSessions.length}</div>
              </div>
              <div className="px-4 py-3 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border border-amber-200/50 transform hover:scale-105 transition-transform duration-300">
                <div className="text-sm text-gray-600">RDV/Mois</div>
                <div className="text-xl font-bold text-amber-700">{calendarStats.totalAppointments}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Error Alert */}
        {apiError && (
          <div className="mb-6 animate-fadeIn">
            <div className="p-4 bg-gradient-to-r from-amber-50/90 to-amber-100/90 border border-amber-200/50 rounded-2xl backdrop-blur-sm shadow-lg">
              <div className="flex items-center gap-3">
                <svg className="w-6 h-6 text-amber-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-2.034-.833-2.804 0L3.256 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <div className="flex-1">
                  <p className="text-amber-700 font-medium">{apiError}</p>
                  <p className="text-amber-600 text-sm mt-1">Fonctionnalité limitée - Données de démonstration utilisées</p>
                </div>
                <button
                  onClick={() => setApiError(null)}
                  className="ml-2 p-2 text-amber-600 hover:text-amber-800 hover:bg-amber-100 rounded-lg transition-colors duration-300"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Enhanced Surveys Selection */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Sélection du Sondage</h2>
            <div className="text-sm text-gray-500">
              {allSurveysLoaded ? `${surveys.length} sondages disponibles` : 'Chargement...'}
            </div>
          </div>
          
          {loading ? (
            <LoadingSpinner text="Chargement des sondages..." />
          ) : surveys.length === 0 ? (
            <div className="text-center py-8 bg-gradient-to-br from-gray-50/80 to-white/80 rounded-2xl border border-gray-200/50 shadow-sm">
              <p className="text-gray-600">Aucun sondage disponible pour le moment</p>
            </div>
          ) : (
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-400 to-indigo-500 rounded-xl blur opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
              <select
                value={selectedSurvey?.id || ''}
                onChange={(e) => handleSurveySelect(e.target.value)}
                className="relative w-full bg-white/90 backdrop-blur-sm border border-gray-200/50 rounded-xl px-4 py-3 text-gray-700 text-sm font-medium focus:ring-3 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all duration-300 hover:border-blue-300 appearance-none transform hover:scale-105"
              >
                <option value="" disabled>Sélectionnez un sondage...</option>
                {surveys.map((survey) => (
                  <option key={survey.id} value={survey.id}>
                    {survey.title || `Sondage ${survey.id}`} (ID: {survey.id})
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          )}
        </div>

        {selectedSurvey && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Calendar & Search */}
            <div className="lg:col-span-2 space-y-6">
              {/* Enhanced Agent Search Section */}
              <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl p-6 border border-gray-200/50 transform transition-all duration-300 hover:shadow-2xl">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                  <div>
                    <h3 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                      Nouvelle Recherche
                    </h3>
                    <p className="text-gray-600 text-sm mt-1">
                      Créez une nouvelle session de recherche (valable 5 minutes)
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    {searchSessions.length > 0 && (
                      <div className="px-4 py-2 bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-700 rounded-xl text-sm font-semibold shadow-sm transform hover:scale-105 transition-transform duration-300">
                        {searchSessions.length} session(s) active(s)
                      </div>
                    )}
                  </div>
                </div>

                {/* Selected Agents Display - Enhanced */}
                {selectedAgents.length > 0 && (
                  <div className="mb-6 animate-fadeIn">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-sm font-medium text-gray-700">Agents sélectionnés:</span>
                      <span className="px-3 py-1 bg-gradient-to-r from-blue-100 to-blue-200 text-blue-700 rounded-full text-sm font-semibold shadow-sm animate-pulse">
                        {selectedAgents.length}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {selectedAgents.map(agent => (
                        <div
                          key={agent.id}
                          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 shadow-sm hover:shadow transition-all duration-300 transform hover:scale-105"
                        >
                          <span className="text-sm font-medium text-blue-700">
                            {agent.username}
                          </span>
                          <button
                            onClick={() => toggleAgentSelection(agent)}
                            className="text-blue-500 hover:text-blue-700 transition-colors duration-300"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Enhanced Agents List */}
                <div className="mb-6">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4">
                    Sélectionnez des Agents ENQUÊTEUR
                  </h4>
                  {enqueteurAgents.length === 0 ? (
                    <div className="text-center py-8 bg-gradient-to-br from-gray-50/80 to-gray-100/80 rounded-xl border border-gray-200/50">
                      <p className="text-gray-600">Aucun agent ENQUÊTEUR disponible</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                      {enqueteurAgents.map(agent => {
                        const isSelected = selectedAgents.some(a => a.id === agent.id);
                        return (
                          <button
                            key={agent.id}
                            onClick={() => toggleAgentSelection(agent)}
                            className={`relative p-4 rounded-xl border transition-all duration-300 transform hover:scale-105 ${
                              isSelected
                                ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg scale-105 animate-pulse'
                                : 'bg-white/90 text-gray-700 hover:bg-gradient-to-r hover:from-blue-50/90 hover:to-indigo-50/90 border-gray-200/50 hover:border-blue-300/50 hover:shadow'
                            }`}
                          >
                            {/* Selection indicator */}
                            {isSelected && (
                              <div className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full border-3 border-white shadow-lg flex items-center justify-center animate-bounce">
                                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              </div>
                            )}
                            
                            <div className="text-left">
                              <div className="font-semibold text-sm mb-1 truncate">
                                {agent.username}
                              </div>
                              <div className="text-xs text-gray-500 truncate">
                                ID: {agent.id}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Enhanced Search Button */}
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl blur opacity-0 group-hover:opacity-50 transition-opacity duration-300"></div>
                  <button
                    onClick={createSearchSession}
                    disabled={selectedAgents.length === 0 || searching}
                    className="relative w-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl px-4 py-3 text-sm font-semibold hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 transform hover:scale-105"
                  >
                    {searching ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                        Création de session...
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Créer une nouvelle session de recherche
                      </div>
                    )}
                  </button>
                </div>
              </div>

              {/* Enhanced Active Sessions List */}
              {searchSessions.length > 0 && (
                <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl p-6 border border-gray-200/50 animate-fadeIn">
                  <h3 className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent mb-4 animate-gradient">
                    Sessions Actives ({searchSessions.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {searchSessions.map(session => {
                      const sessionAge = differenceInMinutes(Date.now(), session.createdAt);
                      const isExpired = sessionAge >= 5;
                      const isActive = activeSessionId === session.id;
                      
                      return (
                        <div
                          key={session.id}
                          className={`relative p-4 rounded-xl border transition-all duration-300 transform hover:scale-105 ${
                            isActive
                              ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg scale-105 animate-pulse'
                              : 'bg-white/90 text-gray-700 border-gray-200/50 hover:bg-gradient-to-r hover:from-emerald-50/90 hover:to-green-50/90 hover:border-emerald-300/50 hover:shadow'
                          }`}
                        >
                          <button
                            onClick={() => setActiveSessionId(session.id)}
                            className="w-full text-left"
                          >
                            <div className="font-semibold text-sm mb-1 truncate">
                              {session.searchName}
                            </div>
                            <div className="text-xs opacity-75 mb-2">
                              {session.agents.length} agent(s) • {session.searchResults.length} RDV
                            </div>
                            <div className={`text-xs px-2 py-1 rounded ${isExpired ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {isExpired ? 'Expiré' : `${5 - sessionAge}min restantes`}
                            </div>
                          </button>
                          <button
                            onClick={() => closeSearchSession(session.id)}
                            className="absolute top-2 right-2 text-gray-400 hover:text-red-500 transition-colors duration-300"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Enhanced Calendar Section */}
              <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl p-6 border border-gray-200/50">
                {/* Calendar Header with Stats */}
                <div className="mb-8">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-6">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => navigateMonth(-1)}
                        className="group p-3.5 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 rounded-xl transition-all duration-300 hover:shadow-xl border border-gray-200/50 transform hover:scale-110"
                      >
                        <svg className="w-6 h-6 text-gray-600 group-hover:text-blue-600 transition-colors" 
                            fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>
                      
                      <h2 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-gray-800 via-blue-600 to-indigo-600 bg-clip-text text-transparent animate-gradient">
                        {format(currentDate, 'MMMM yyyy', { locale: fr })}
                      </h2>
                      
                      <button
                        onClick={() => navigateMonth(1)}
                        className="group p-3.5 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 rounded-xl transition-all duration-300 hover:shadow-xl border border-gray-200/50 transform hover:scale-110"
                      >
                        <svg className="w-6 h-6 text-gray-600 group-hover:text-blue-600 transition-colors" 
                            fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                    
                    {/* Enhanced Monthly Stats */}
                    <div className="flex flex-wrap gap-4">
                      <div className="px-4 py-3 bg-gradient-to-br from-blue-50/80 to-blue-100/80 rounded-xl border border-blue-200/50 transform hover:scale-105 transition-transform duration-300">
                        <div className="text-sm text-gray-600">Total RDV</div>
                        <div className="text-xl font-bold text-blue-700">
                          {calendarStats.totalAppointments}
                        </div>
                      </div>
                      
                      <button
                        onClick={() => {
                          const today = new Date();
                          setCurrentDate(today);
                          fetchAppointments(today);
                          setActiveSessionId(null);
                        }}
                        className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 font-semibold shadow-lg transform hover:scale-105"
                      >
                        Aujourd'hui
                      </button>
                    </div>
                  </div>

                  {/* Loading indicator for daily counts */}
                  {loadingSurvey && (
                    <div className="flex items-center justify-center py-4">
                      <div className="animate-spin rounded-full h-8 w-8 border-3 border-blue-500 border-t-transparent"></div>
                    </div>
                  )}
                </div>

                {/* Enhanced Calendar Grid */}
                <div className="grid grid-cols-7 gap-2 mb-4">
                  {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((day, index) => (
                    <div key={day} className="text-center py-3">
                      <span className={`px-3 py-2 rounded-xl text-sm font-bold transition-colors duration-300 ${
                        index === 0 ? 'text-rose-600 bg-rose-50/50' :
                        index === 6 ? 'text-blue-600 bg-blue-50/50' :
                        'text-gray-700 bg-gray-50/50'
                      }`}>
                        {day}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {calendarDays.map((day, index) => {
                    const colStartClass = getDayColumnClass(day.date, index);
                    const isSelected = selectedDate && 
                      format(selectedDate, 'yyyy-MM-dd') === day.dateString;
                    const isHovered = hoveredDay === day.dateString ? true : false;
                    const isWeekend = day.date.getDay() === 0 || day.date.getDay() === 6;
                    const countStyle = getCountStyle(day.appointmentCount);
                    const dayBg = getDayBackground(day, !!isSelected, isHovered);
                    
                    return (
                      <div
                        key={day.dateString}
                        className={`${colStartClass} relative`}
                        onMouseEnter={() => setHoveredDay(day.dateString)}
                        onMouseLeave={() => setHoveredDay(null)}
                      >
                        <div
                          className={`relative h-24 rounded-xl p-3 cursor-pointer transition-all duration-300 flex flex-col backdrop-blur-sm ${dayBg} ${
                            !day.isCurrentMonth ? 'opacity-40' : ''
                          }`}
                          onClick={() => {
                            fetchAppointments(day.date);
                            setActiveSessionId(null);
                          }}
                        >
                          {/* Date Number */}
                          <div className="flex justify-between items-start mb-2">
                            <span className={`text-lg font-bold transition-colors duration-300 ${
                              day.isToday 
                                ? 'text-blue-600' 
                                : isWeekend
                                  ? 'text-gray-500'
                                  : 'text-gray-800'
                            } ${isSelected ? 'text-blue-700' : ''}`}>
                              {day.formattedDate}
                            </span>
                            
                            {/* Today Indicator */}
                            {day.isToday && !isSelected && (
                              <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full animate-pulse"></div>
                            )}
                          </div>
                          
                          {/* Appointment Count */}
                          {day.appointmentCount > 0 && (
                            <div className="mt-auto flex justify-center">
                              <div className={`${countStyle.size} ${countStyle.color} rounded-full flex items-center justify-center font-bold transition-all duration-300 transform hover:scale-110`}>
                                {day.appointmentCount}
                              </div>
                            </div>
                          )}
                          
                          {/* Selected Date Indicator */}
                          {isSelected && (
                            <div className="absolute inset-0 border-3 border-blue-500/30 rounded-xl pointer-events-none animate-pulse"></div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Appointments List or Search Results - Fixed with proper height */}
            <div className="lg:col-span-1">
              <div className="sticky top-6" style={{ height: 'calc(100vh - 120px)' }}>
                {activeSession ? (
                  <SearchResults
                    session={activeSession}
                    agents={agents}
                    onClose={() => setActiveSessionId(null)}
                    onFiltersUpdate={handleSessionFiltersUpdate}
                    onAppointmentClick={handleAppointmentClick}
                    onLoadMore={loadMoreAppointments}
                  />
                ) : (
                  <AppointmentsList
                    selectedDate={selectedDate}
                    appointments={appointments}
                    loading={loadingAppointments}
                    agents={agents}
                    priorityFilter={priorityFilter}
                    timeFilter={timeFilter}
                    onPriorityFilterChange={setPriorityFilter}
                    onTimeFilterChange={setTimeFilter}
                    onAppointmentClick={handleAppointmentClick}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Enhanced Empty State - No Survey Selected */}
        {!selectedSurvey && surveys.length > 0 && (
          <div className="text-center py-16 bg-gradient-to-br from-white/80 to-gray-50/80 backdrop-blur-sm rounded-3xl shadow-2xl border border-gray-200/50 animate-fadeIn">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-blue-100/80 to-indigo-100/80 rounded-2xl mb-8 backdrop-blur-sm animate-float">
              <svg className="w-12 h-12 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold bg-gradient-to-r from-gray-700 to-gray-900 bg-clip-text text-transparent mb-4 animate-gradient">
              Sélectionnez un sondage
            </h3>
            <p className="text-gray-600 max-w-md mx-auto mb-8">
              Choisissez un sondage dans la liste pour afficher et rechercher les rendez-vous des agents
            </p>
            <div className="flex items-center justify-center gap-3 text-gray-500">
              <svg className="w-6 h-6 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
              <span className="font-medium">Sélectionnez un sondage dans le menu déroulant</span>
            </div>
          </div>
        )}

        {/* Enhanced Empty State - No Surveys */}
        {surveys.length === 0 && !loading && allSurveysLoaded && (
          <div className="text-center py-16 bg-gradient-to-br from-white/80 to-gray-50/80 backdrop-blur-sm rounded-3xl shadow-2xl border border-gray-200/50">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-gray-100/80 to-gray-200/80 rounded-2xl mb-8 backdrop-blur-sm animate-pulse">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-gray-700 mb-4">Aucun sondage disponible</h3>
            <p className="text-gray-600 max-w-md mx-auto">
              Aucun sondage n'est actuellement disponible dans le système
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppointmentCalendar;