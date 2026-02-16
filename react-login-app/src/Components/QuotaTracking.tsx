import React, { useCallback, useDeferredValue, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { authService } from '../services/authService';

// ----------------------------------
// Types
// ----------------------------------
type Role = 'SUPERVISEUR' | 'ENQUETEUR' | 'ADMIN' | 'UNKNOWN' | string;

interface Quota {
  enqueteId: number;
  variableQuota: string;
  libelleReponse: string;
  objectifMinimum: number;
  objectifMaximum: number;
  completes: number;
  restant: number;
  autoriserDepassement: boolean;
}

interface Survey {
  id?: number;
  surveyId?: number;
  title?: string;
  libelle?: string;
  name?: string;
}

interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor: string[];
    borderColor: string[];
    borderWidth: number;
  }[];
}

type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';

type State = {
  status: AsyncStatus;
  error: string | null;
  role: Role;
  basePath: string;

  surveys: Survey[];
  quotas: Quota[];
  selectedSurveyTitle: string;

  // charts
  chartData: {
    completionByVariable: ChartData;
    statusDistribution: ChartData;
    topPerformers: ChartData;
    quotaUtilization: ChartData;
  } | null;
};

type Action =
  | { type: 'INIT_ROLE'; role: Role; basePath: string }
  | { type: 'LOADING' }
  | { type: 'ERROR'; error: string }
  | { type: 'SET_SURVEYS'; surveys: Survey[] }
  | { type: 'SET_QUOTAS'; quotas: Quota[] }
  | { type: 'SET_TITLE'; title: string }
  | { type: 'SET_CHARTS'; chartData: State['chartData'] }
  | { type: 'RESET_VIEW' };

const initialState: State = {
  status: 'idle',
  error: null,
  role: 'UNKNOWN',
  basePath: '/enqueteur/quotas',

  surveys: [],
  quotas: [],
  selectedSurveyTitle: '',

  chartData: null,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'INIT_ROLE':
      return { ...state, role: action.role, basePath: action.basePath };
    case 'LOADING':
      return { ...state, status: 'loading', error: null };
    case 'ERROR':
      return { ...state, status: 'error', error: action.error };
    case 'SET_SURVEYS':
      return { ...state, status: 'success', surveys: action.surveys };
    case 'SET_QUOTAS':
      return { ...state, status: 'success', quotas: action.quotas };
    case 'SET_TITLE':
      return { ...state, selectedSurveyTitle: action.title };
    case 'SET_CHARTS':
      return { ...state, chartData: action.chartData };
    case 'RESET_VIEW':
      return { ...state, quotas: [], chartData: null, error: null, selectedSurveyTitle: '' };
    default:
      return state;
  }
}

// ----------------------------------
// Config
// ----------------------------------
const API_CONFIG = {
  QUOTAS_BASE_URL: 'http://localhost:8072',
  SURVEYS_BASE_URL: 'http://localhost:8073',
  ENDPOINTS: {
    QUOTAS: '/api/quotas/survey',
    AGENT_TASKS: '/api/statistics/agent', // /{agentId}/tasks
    SURVEY_BY_ID: '/api/test/survey', // /{surveyId}
  },
};

const COLORS = {
  bg: 'bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50',
  card: 'bg-white border border-gray-200 shadow-sm',
};

function getAuthHeaders(): HeadersInit {
  const headers: HeadersInit = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  const token = authService.getToken?.();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

function getSurveyId(s: Survey): number | null {
  const id = s.surveyId ?? s.id;
  return typeof id === 'number' ? id : null;
}

function getSurveyTitle(s: Survey): string {
  return s.title || s.libelle || s.name || `Enquête #${getSurveyId(s) ?? ''}`;
}

// ----------------------------------
// UI: small components
// ----------------------------------
const RoleBadge: React.FC<{ role: Role }> = ({ role }) => {
  const isSup = role === 'SUPERVISEUR';
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${
        isSup ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-green-100 text-green-800 border-green-200'
      }`}
    >
      {isSup ? '👨‍💼 Superviseur' : '👥 Enquêteur'}
    </span>
  );
};

const LoadingScreen: React.FC = () => (
  <div className={`min-h-screen ${COLORS.bg} flex items-center justify-center`}>
    <div className="text-center">
      <div className="relative mx-auto w-16 h-16">
        <div className="w-16 h-16 border-4 border-blue-200 rounded-full animate-spin" />
        <div className="absolute inset-2 border-4 border-transparent border-t-blue-600 rounded-full animate-spin" />
      </div>
      <p className="text-lg text-gray-700 font-medium mt-6">Chargement...</p>
      <p className="text-gray-500 mt-2">Récupération des données</p>
    </div>
  </div>
);

const ErrorScreen: React.FC<{ error: string; onRetry: () => void; onBack: () => void }> = ({ error, onRetry, onBack }) => (
  <div className={`min-h-screen ${COLORS.bg} flex items-center justify-center px-4`}>
    <div className="text-center max-w-md">
      <div className="w-16 h-16 bg-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-md">
        <span className="text-2xl text-white">⚠️</span>
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Erreur</h2>
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6 text-left">
        <p className="text-gray-700 whitespace-pre-line text-sm">{error}</p>
      </div>
      <div className="flex gap-3 justify-center">
        <button onClick={onRetry} className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 font-medium">
          🔄 Réessayer
        </button>
        <button onClick={onBack} className="bg-white text-gray-700 px-6 py-3 rounded-xl hover:bg-gray-50 font-medium border border-gray-200">
          📋 Retour
        </button>
      </div>
    </div>
  </div>
);

function calcCompletionRate(q: Quota): number {
  const target = q.objectifMaximum || q.objectifMinimum;
  if (!target) return 0;
  return Math.min(100, (q.completes / target) * 100);
}

function quotaStatus(q: Quota) {
  const pct = calcCompletionRate(q);
  const done = pct >= 100;

  if (done) return { pct, done, label: 'Complété', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200', bar: 'from-emerald-300 to-emerald-500', pctText: 'text-emerald-700' };
  if (pct >= 70) return { pct, done, label: 'Bien avancé', badge: 'bg-cyan-100 text-cyan-800 border-cyan-200', bar: 'from-cyan-300 to-cyan-500', pctText: 'text-cyan-700' };
  if (pct >= 50) return { pct, done, label: 'En cours', badge: 'bg-amber-100 text-amber-800 border-amber-200', bar: 'from-amber-300 to-amber-500', pctText: 'text-amber-700' };
  return { pct, done, label: 'À renforcer', badge: 'bg-rose-100 text-rose-800 border-rose-200', bar: 'from-rose-300 to-rose-500', pctText: 'text-rose-700' };
}

const QuotaCard: React.FC<{ quota: Quota }> = ({ quota }) => {
  const st = quotaStatus(quota);
  const target = quota.objectifMaximum || quota.objectifMinimum;

  return (
    <div className={`${COLORS.card} rounded-xl p-4 hover:shadow-md transition-shadow`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-gray-900 line-clamp-2">{quota.libelleReponse}</div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
              🎯 {quota.objectifMinimum}-{quota.objectifMaximum}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border ${
                quota.autoriserDepassement ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'
              }`}
            >
              {quota.autoriserDepassement ? '✅ Dépassement' : '❌ Dépassement'}
            </span>
          </div>
        </div>

        <div className={`shrink-0 px-3 py-1 rounded-lg text-xs font-semibold border ${st.badge}`}>{st.label}</div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-gray-50 border border-gray-200 p-2">
          <div className="text-lg font-bold text-gray-900">{quota.completes}</div>
          <div className="text-[11px] text-gray-500 font-medium uppercase">Complétés</div>
        </div>
        <div className="rounded-lg bg-gray-50 border border-gray-200 p-2">
          <div className={`text-lg font-bold ${quota.restant === 0 ? 'text-emerald-600' : 'text-orange-600'}`}>{quota.restant}</div>
          <div className="text-[11px] text-gray-500 font-medium uppercase">Restants</div>
        </div>
        <div className="rounded-lg bg-gray-50 border border-gray-200 p-2">
          <div className={`text-lg font-bold ${st.pctText}`}>{st.pct.toFixed(0)}%</div>
          <div className="text-[11px] text-gray-500 font-medium uppercase">Progress</div>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex justify-between text-xs text-gray-600 mb-1">
          <span>Progression</span>
          <span className="text-gray-900 font-medium">
            {quota.completes}/{target}
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2.5">
          <div className={`h-2.5 rounded-full bg-gradient-to-r ${st.bar} transition-all duration-500 ease-out`} style={{ width: `${Math.min(100, st.pct)}%` }} />
        </div>
      </div>
    </div>
  );
};

// ----------------------------------
// Charts (kept simple like your version)
// ----------------------------------
const BarChart: React.FC<{ data: ChartData; title: string; height?: number }> = ({ data, title, height = 220 }) => {
  const maxValue = Math.max(...data.datasets[0].data, 0);
  return (
    <div className={`${COLORS.card} rounded-xl p-4`}>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <div className="space-y-2" style={{ height }}>
        {data.labels.map((label, i) => {
          const v = data.datasets[0].data[i];
          const pct = maxValue > 0 ? (v / maxValue) * 100 : 0;
          return (
            <div key={i} className="flex items-center gap-3">
              <div className="w-28 text-sm text-gray-600 truncate">{label}</div>
              <div className="flex-1">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>{v}</span>
                  <span>{maxValue > 0 ? ((v / maxValue) * 100).toFixed(1) : 0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div className="h-3 rounded-full transition-all duration-500 ease-out" style={{ width: `${pct}%`, backgroundColor: data.datasets[0].backgroundColor[i] }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const PieChart: React.FC<{ data: ChartData; title: string }> = ({ data, title }) => {
  const total = data.datasets[0].data.reduce((s, v) => s + v, 0);
  return (
    <div className={`${COLORS.card} rounded-xl p-4`}>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <div className="flex flex-col gap-3">
        {data.labels.map((label, i) => {
          const v = data.datasets[0].data[i];
          const pct = total > 0 ? (v / total) * 100 : 0;
          return (
            <div key={i} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: data.datasets[0].backgroundColor[i] }} />
                <span className="text-sm text-gray-700">{label}</span>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-gray-900">{v}</div>
                <div className="text-xs text-gray-500">{pct.toFixed(1)}%</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ----------------------------------
// Main
// ----------------------------------
const QuotaTracking: React.FC = () => {
  const { surveyId } = useParams<{ surveyId: string }>();
  const navigate = useNavigate();

  const [state, dispatch] = useReducer(reducer, initialState);

  // view state
  const [showSurveySelection, setShowSurveySelection] = useState<boolean>(!surveyId);

  // ui filters
  const [surveySearch, setSurveySearch] = useState('');
  const deferredSurveySearch = useDeferredValue(surveySearch);

  const [quotaSearch, setQuotaSearch] = useState('');
  const deferredQuotaSearch = useDeferredValue(quotaSearch);

  const [hideCompleted, setHideCompleted] = useState(false);

  // cache survey by id to avoid refetching titles
  const surveyCacheRef = useRef<Map<number, Survey>>(new Map());

  // abort controllers
  const abortRef = useRef<AbortController | null>(null);

  const role = useMemo<Role>(() => authService.getRole?.() || 'UNKNOWN', []);
  const agentId = useMemo<number | null>(() => authService.getAgentId?.() ?? null, []);

  const basePath = useMemo(() => (role === 'SUPERVISEUR' ? '/supervisor/quotas' : '/enqueteur/quotas'), [role]);

  // init role
  useEffect(() => {
    dispatch({ type: 'INIT_ROLE', role, basePath });
  }, [role, basePath]);

  const safeAbort = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    return abortRef.current.signal;
  }, []);

  const fetchSurveyById = useCallback(async (id: number): Promise<Survey | null> => {
    const cached = surveyCacheRef.current.get(id);
    if (cached) return cached;

    const res = await fetch(`${API_CONFIG.SURVEYS_BASE_URL}${API_CONFIG.ENDPOINTS.SURVEY_BY_ID}/${id}`, {
      method: 'GET',
      headers: getAuthHeaders(),
      mode: 'cors',
      credentials: 'include',
    });

    if (!res.ok) return null;

    const data = (await res.json()) as Survey;
    surveyCacheRef.current.set(id, data);
    return data;
  }, []);

  const fetchSurveys = useCallback(async () => {
    const signal = safeAbort();
    dispatch({ type: 'LOADING' });

    try {
      if (role === 'SUPERVISEUR') {
        // keep your supervisor “incremental” behavior (but cleaner)
        const surveysList: Survey[] = [];

        let cursor = 1;
        let consecutiveErrors = 0;
        const maxConsecutiveErrors = 8;
        const maxSurveys = 2000;

        while (cursor <= maxSurveys && consecutiveErrors < maxConsecutiveErrors) {
          if (signal.aborted) return;

          const s = await fetchSurveyById(cursor);
          if (s) {
            surveysList.push(s);
            cursor++;
            consecutiveErrors = 0;
          } else {
            // stop at first missing survey
            break;
          }
        }

        dispatch({ type: 'SET_SURVEYS', surveys: surveysList });
        return;
      }

      // ENQUETEUR: only his surveys (same flow you used)
      if (!agentId) {
        dispatch({ type: 'SET_SURVEYS', surveys: [] });
        return;
      }

      const tasksRes = await fetch(`${API_CONFIG.SURVEYS_BASE_URL}${API_CONFIG.ENDPOINTS.AGENT_TASKS}/${agentId}/tasks`, {
        method: 'GET',
        headers: getAuthHeaders(),
        mode: 'cors',
        credentials: 'include',
        signal,
      });

      if (!tasksRes.ok) throw new Error("Impossible de charger les enquêtes de l'agent.");

      const ids = (await tasksRes.json()) as number[];

      const settled = await Promise.allSettled(ids.map((id) => fetchSurveyById(id)));
      const surveysData = settled
        .filter((r): r is PromiseFulfilledResult<Survey | null> => r.status === 'fulfilled')
        .map((r) => r.value)
        .filter((s): s is Survey => !!s && typeof getSurveyId(s) === 'number');

      dispatch({ type: 'SET_SURVEYS', surveys: surveysData });
    } catch (e) {
      if (signal.aborted) return;
      dispatch({ type: 'ERROR', error: e instanceof Error ? e.message : 'Erreur lors du chargement des enquêtes.' });
    }
  }, [agentId, fetchSurveyById, role, safeAbort]);

  const fetchQuotas = useCallback(
    async (sid: number) => {
      const signal = safeAbort();
      dispatch({ type: 'LOADING' });

      try {
        const url = `${API_CONFIG.QUOTAS_BASE_URL}${API_CONFIG.ENDPOINTS.QUOTAS}/${sid}`;
        const res = await fetch(url, {
          method: 'GET',
          headers: getAuthHeaders(),
          mode: 'cors',
          credentials: 'include',
          signal,
        });

        if (!res.ok) {
          if (res.status === 401) throw new Error('Accès non autorisé. Veuillez vérifier vos permissions.');

          switch (res.status) {
            case 404:
              throw new Error(`Enquête #${sid} non trouvée.`);
            case 403:
              throw new Error('Accès refusé. Vérifiez vos permissions.');
            case 500:
              throw new Error('Erreur interne du serveur. Veuillez réessayer plus tard.');
            default:
              throw new Error(`Erreur serveur: ${res.status} ${res.statusText}`);
          }
        }

        const quotas = (await res.json()) as Quota[];
        dispatch({ type: 'SET_QUOTAS', quotas });

        // title
        const s = await fetchSurveyById(sid);
        dispatch({ type: 'SET_TITLE', title: s ? getSurveyTitle(s) : `Enquête #${sid}` });
      } catch (e) {
        if (signal.aborted) return;
        const msg =
          e instanceof TypeError && e.message.includes('Failed to fetch')
            ? `Erreur de connexion au serveur pour l'enquête #${sid}. Vérifiez le backend (8072) + CORS.`
            : e instanceof Error
            ? e.message
            : 'Une erreur inconnue est survenue';
        dispatch({ type: 'ERROR', error: msg });
      }
    },
    [fetchSurveyById, safeAbort]
  );

  // init: load surveys list and if route has surveyId load quotas
  useEffect(() => {
    fetchSurveys();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!surveyId) {
      setShowSurveySelection(true);
      return;
    }

    setShowSurveySelection(false);
    const sid = Number(surveyId);
    if (!Number.isFinite(sid)) return;
    fetchQuotas(sid);
  }, [fetchQuotas, surveyId]);

  // Derived: filtered surveys
  const filteredSurveys = useMemo(() => {
    const q = deferredSurveySearch.trim().toLowerCase();
    if (!q) return state.surveys;

    return state.surveys.filter((s) => {
      const id = getSurveyId(s);
      const title = getSurveyTitle(s).toLowerCase();
      return title.includes(q) || (id !== null && String(id).includes(q));
    });
  }, [deferredSurveySearch, state.surveys]);

  // Derived: quotas grouped
  const grouped = useMemo(() => {
    const map = new Map<string, Quota[]>();
    for (const q of state.quotas) {
      const key = q.variableQuota || 'Autre';
      const arr = map.get(key) ?? [];
      arr.push(q);
      map.set(key, arr);
    }
    return map;
  }, [state.quotas]);

  // Derived: quota filtering (search + hide completed)
  const filteredGrouped = useMemo(() => {
    const query = deferredQuotaSearch.trim().toLowerCase();
    const out = new Map<string, Quota[]>();

    grouped.forEach((list, key) => {
      const filtered = list.filter((q) => {
        if (hideCompleted && calcCompletionRate(q) >= 100) return false;
        if (!query) return true;
        return (
          q.libelleReponse?.toLowerCase().includes(query) ||
          q.variableQuota?.toLowerCase().includes(query) ||
          String(q.objectifMinimum).includes(query) ||
          String(q.objectifMaximum).includes(query)
        );
      });

      if (filtered.length) out.set(key, filtered);
    });

    return out;
  }, [deferredQuotaSearch, grouped, hideCompleted]);

  // Charts derived from quotas
  const chartData = useMemo((): State['chartData'] => {
    if (!state.quotas.length) return null;

    const keys = Array.from(grouped.keys());
    const values = keys.map((k) => grouped.get(k) ?? []);

    const completionByVariable: ChartData = {
      labels: keys,
      datasets: [
        {
          label: 'Taux de Complétion Moyen (%)',
          data: values.map((qs) => {
            const avg = qs.reduce((sum, q) => sum + calcCompletionRate(q), 0) / Math.max(1, qs.length);
            return Number(avg.toFixed(1));
          }),
          backgroundColor: [
            'rgba(59, 130, 246, 0.7)',
            'rgba(16, 185, 129, 0.7)',
            'rgba(245, 158, 11, 0.7)',
            'rgba(139, 92, 246, 0.7)',
            'rgba(14, 165, 233, 0.7)',
            'rgba(236, 72, 153, 0.7)',
          ],
          borderColor: ['rgb(59, 130, 246)', 'rgb(16, 185, 129)', 'rgb(245, 158, 11)', 'rgb(139, 92, 246)', 'rgb(14, 165, 233)', 'rgb(236, 72, 153)'],
          borderWidth: 1,
        },
      ],
    };

    const counts = {
      completed: state.quotas.filter((q) => calcCompletionRate(q) >= 100).length,
      wellAdvanced: state.quotas.filter((q) => {
        const p = calcCompletionRate(q);
        return p >= 70 && p < 100;
      }).length,
      inProgress: state.quotas.filter((q) => {
        const p = calcCompletionRate(q);
        return p >= 50 && p < 70;
      }).length,
      needsAttention: state.quotas.filter((q) => calcCompletionRate(q) < 50).length,
    };

    const statusDistribution: ChartData = {
      labels: ['Complétés', 'Bien Avancés', 'En Cours', 'À Renforcer'],
      datasets: [
        {
          label: 'Nombre de Quotas',
          data: [counts.completed, counts.wellAdvanced, counts.inProgress, counts.needsAttention],
          backgroundColor: ['rgba(16, 185, 129, 0.7)', 'rgba(14, 165, 233, 0.7)', 'rgba(245, 158, 11, 0.7)', 'rgba(239, 68, 68, 0.7)'],
          borderColor: ['rgb(16, 185, 129)', 'rgb(14, 165, 233)', 'rgb(245, 158, 11)', 'rgb(239, 68, 68)'],
          borderWidth: 1,
        },
      ],
    };

    const top = [...state.quotas].sort((a, b) => calcCompletionRate(b) - calcCompletionRate(a)).slice(0, 5);

    const topPerformers: ChartData = {
      labels: top.map((q) => (q.libelleReponse.length > 18 ? q.libelleReponse.slice(0, 18) + '...' : q.libelleReponse)),
      datasets: [
        {
          label: 'Taux de Complétion (%)',
          data: top.map((q) => Number(calcCompletionRate(q).toFixed(1))),
          backgroundColor: ['rgba(16, 185, 129, 0.7)', 'rgba(14, 165, 233, 0.7)', 'rgba(59, 130, 246, 0.7)', 'rgba(139, 92, 246, 0.7)', 'rgba(245, 158, 11, 0.7)'],
          borderColor: ['rgb(16, 185, 129)', 'rgb(14, 165, 233)', 'rgb(59, 130, 246)', 'rgb(139, 92, 246)', 'rgb(245, 158, 11)'],
          borderWidth: 1,
        },
      ],
    };

    const totalCompleted = state.quotas.reduce((sum, q) => sum + q.completes, 0);
    const totalRemaining = state.quotas.reduce((sum, q) => sum + q.restant, 0);
    const totalTarget = state.quotas.reduce((sum, q) => sum + (q.objectifMaximum || q.objectifMinimum), 0);

    const quotaUtilization: ChartData = {
      labels: ['Complétés', 'Restants', 'Non Utilisés'],
      datasets: [
        {
          label: 'Interviews',
          data: [totalCompleted, totalRemaining, Math.max(0, totalTarget - totalCompleted - totalRemaining)],
          backgroundColor: ['rgba(16, 185, 129, 0.7)', 'rgba(245, 158, 11, 0.7)', 'rgba(239, 68, 68, 0.7)'],
          borderColor: ['rgb(16, 185, 129)', 'rgb(245, 158, 11)', 'rgb(239, 68, 68)'],
          borderWidth: 1,
        },
      ],
    };

    return { completionByVariable, statusDistribution, topPerformers, quotaUtilization };
  }, [grouped, state.quotas]);

  // push chart data into reducer state (optional but keeps parity with your old file)
  useEffect(() => {
    dispatch({ type: 'SET_CHARTS', chartData });
  }, [chartData]);

  // actions
  const handleQuickSelect = useCallback(
    (sid: number) => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => navigate(`${basePath}/${sid}`), 120);

      const s = state.surveys.find((x) => getSurveyId(x) === sid);
      dispatch({ type: 'SET_TITLE', title: s ? getSurveyTitle(s) : `Enquête #${sid}` });
    },
    [basePath, navigate, state.surveys]
  );

  const handleBackToSelection = useCallback(() => {
    setShowSurveySelection(true);
    dispatch({ type: 'RESET_VIEW' });
    navigate(basePath);
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 80);
  }, [basePath, navigate]);

  const handleRetry = useCallback(() => {
    if (surveyId) {
      const sid = Number(surveyId);
      if (Number.isFinite(sid)) fetchQuotas(sid);
      return;
    }
    fetchSurveys();
  }, [fetchQuotas, fetchSurveys, surveyId]);

  // ----------------------------------
  // Render
  // ----------------------------------
  if (state.status === 'loading') return <LoadingScreen />;
  if (state.status === 'error' && state.error) return <ErrorScreen error={state.error} onRetry={handleRetry} onBack={handleBackToSelection} />;

  // Survey Selection
  if (showSurveySelection) {
    return (
      <div className={`min-h-screen ${COLORS.bg} py-8`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <div className="mb-4 flex justify-center">
              <RoleBadge role={state.role} />
            </div>
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg mb-5">
              <span className="text-2xl text-white">📊</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Suivi des Quotas</h1>
            <p className="text-gray-600 max-w-2xl mx-auto">Choisissez une enquête (titre). Recherche rapide + UI compacte.</p>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Enquêtes Disponibles</h2>
                <p className="text-gray-500 text-sm mt-1">{filteredSurveys.length} enquête(s)</p>
              </div>

              
            </div>

            {filteredSurveys.length === 0 ? (
              <div className="text-center py-10 text-gray-600">Aucun résultat.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredSurveys.map((s) => {
                  const id = getSurveyId(s);
                  if (id === null) return null;
                  const title = getSurveyTitle(s);

                  return (
                    <button
                      key={id}
                      onClick={() => handleQuickSelect(id)}
                      className="text-left group p-4 bg-white rounded-2xl border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all duration-200"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm text-gray-500">ID #{id}</div>
                          <div className="mt-1 text-base font-bold text-gray-900 group-hover:text-blue-600 line-clamp-2">{title}</div>
                        </div>
                        <div className="shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-sm">
                          ➜
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Quotas view
  const totalQuotas = state.quotas.length;
  const completedQuotas = state.quotas.filter((q) => calcCompletionRate(q) >= 100).length;
  const completionRate = totalQuotas > 0 ? (completedQuotas / totalQuotas) * 100 : 0;

  return (
    <div className={`min-h-screen ${COLORS.bg} py-6`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-5 bg-white border border-gray-200 p-4 rounded-xl shadow-sm">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={handleBackToSelection}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 font-medium bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors duration-200 border border-gray-200"
              >
                <span>←</span>
                Retour
              </button>

              <div className="h-8 w-px bg-gray-300 hidden sm:block" />

              <div className="text-center sm:text-left">
                <div className="text-lg font-bold text-gray-900">{state.selectedSurveyTitle || `Enquête #${surveyId}`}</div>
                <div className="text-xs text-gray-500">ID: #{surveyId}</div>
              </div>
            </div>

            <RoleBadge role={state.role} />
          </div>
        </div>

        {/* Compact global stats + filters */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <div className={`${COLORS.card} rounded-xl p-4`}>
            <p className="text-gray-600 text-xs font-medium uppercase tracking-wide">Total Quotas</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{totalQuotas}</p>
          </div>
          <div className={`${COLORS.card} rounded-xl p-4`}>
            <p className="text-gray-600 text-xs font-medium uppercase tracking-wide">Complétés</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{completedQuotas}</p>
          </div>
          <div className={`${COLORS.card} rounded-xl p-4`}>
            <p className="text-gray-600 text-xs font-medium uppercase tracking-wide">Taux</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{completionRate.toFixed(1)}%</p>
          </div>
          <div className={`${COLORS.card} rounded-xl p-4`}>
            <p className="text-gray-600 text-xs font-medium uppercase tracking-wide">Filtres</p>
            <div className="mt-2 flex flex-col gap-2">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={hideCompleted} onChange={(e) => setHideCompleted(e.target.checked)} />
                Masquer complétés
              </label>
              <input
                value={quotaSearch}
                onChange={(e) => setQuotaSearch(e.target.value)}
                placeholder="Rechercher quota (libellé/variable)..."
                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-300 bg-slate-50 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Charts */}
        {state.chartData && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
            <BarChart data={state.chartData.completionByVariable} title="Complétion par Variable" />
            <PieChart data={state.chartData.statusDistribution} title="Distribution des Statuts" />
            <BarChart data={state.chartData.topPerformers} title="Top 5 (Complétion)" />
            <PieChart data={state.chartData.quotaUtilization} title="Utilisation des Interviews" />
          </div>
        )}

        {/* Groups */}
        <div className="space-y-4">
          {Array.from(filteredGrouped.entries()).map(([variable, list]) => {
            const avg = list.reduce((sum, q) => sum + calcCompletionRate(q), 0) / Math.max(1, list.length);

            return (
              <details key={variable} open className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <summary className="cursor-pointer select-none px-5 py-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-blue-500">📋</span>
                    <div className="min-w-0">
                      <div className="text-base font-semibold text-gray-900 truncate">{variable}</div>
                      <div className="text-xs text-gray-500">
                        {list.length} quota(s) • {avg.toFixed(1)}% moyen
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-3 py-1 rounded-lg">Toggle</div>
                </summary>

                <div className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {list.map((q, idx) => (
                      <QuotaCard key={`${variable}-${idx}`} quota={q} />
                    ))}
                  </div>
                </div>
              </details>
            );
          })}
        </div>

        {/* Empty */}
        {state.quotas.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl shadow-sm border border-gray-200 mt-6">
            <div className="text-5xl mb-6">📊</div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Aucun Quota</h3>
            <p className="text-gray-600 mb-8 max-w-md mx-auto leading-relaxed">Aucun quota n'est défini pour cette enquête.</p>
            <button onClick={handleBackToSelection} className="bg-blue-600 text-white px-8 py-3 rounded-xl hover:bg-blue-700 font-medium">
              🔍 Changer d'enquête
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuotaTracking;
