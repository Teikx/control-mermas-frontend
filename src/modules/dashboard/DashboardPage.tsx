import React, { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../../api/axiosConfig';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  RefreshCw, TrendingUp, Package, AlertTriangle, BarChart3,
  LineChart as LineChartIcon, Bell, CheckCircle2, XCircle,
  Calendar, ArrowUpRight, ArrowDownRight, Clock, ShieldAlert,
  Sparkles, Brain, AlertCircle, Loader2
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import {
  Bar, BarChart as RechartsBarChart, XAxis, YAxis, CartesianGrid,
  ResponsiveContainer, Tooltip,
  Area, AreaChart as RechartsAreaChart, Cell, PieChart, Pie
} from 'recharts';
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PageTransition } from '../../components/transitions/PageTransition';
import './dashboard.css';

// ── Interfaces ──

interface LoteEnRiesgo {
  id: number;
  producto: { nombre: string };
  fecha_vencimiento: string;
  cantidad_actual: number;
}

interface ProductoMerma {
  nombre: string;
  total_mermado: string;
}

interface EvolucionMerma {
  mes: string;
  year: number;
  cantidad: number;
}

interface LoteInventario {
  id: number;
  producto: { nombre: string };
  cantidad_inicial: number;
  cantidad_actual: number;
  fecha_vencimiento: string;
  estado: 'ACTIVO' | 'REVISADO';
}

type Range = "3m" | "6m" | "1y" | "all";

// ── Palette ──

const COLORS = {
  red:    'hsl(0, 72%, 51%)',
  amber:  'hsl(38, 92%, 50%)',
  green:  'hsl(142, 76%, 36%)',
  blue:   'hsl(221, 83%, 53%)',
  indigo: 'hsl(239, 84%, 67%)',
  violet: 'hsl(263, 70%, 50%)',
  slate:  'hsl(215, 20%, 65%)',
};

const BAR_COLORS = [
  'hsl(221, 83%, 53%)',
  'hsl(221, 83%, 60%)',
  'hsl(221, 83%, 67%)',
  'hsl(221, 83%, 74%)',
  'hsl(221, 83%, 80%)',
];

// ── Helpers ──

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + 'T00:00:00');
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function urgencyLabel(days: number): { text: string; color: string; bg: string } {
  if (days <= 0) return { text: 'Vencido', color: 'hsl(0, 72%, 43%)', bg: 'hsl(0, 80%, 95%)' };
  if (days <= 2) return { text: 'Crítico', color: 'hsl(0, 72%, 51%)', bg: 'hsl(0, 80%, 95%)' };
  if (days <= 4) return { text: 'Urgente', color: 'hsl(25, 95%, 53%)', bg: 'hsl(25, 90%, 95%)' };
  return { text: 'Próximo', color: 'hsl(38, 92%, 50%)', bg: 'hsl(38, 90%, 95%)' };
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-3 py-2 shadow-lg text-xs">
        <p className="font-semibold text-slate-700 dark:text-slate-200 mb-0.5">{label || payload[0]?.payload?.fullName || payload[0]?.payload?.fullMonth}</p>
        {payload.map((entry: any, i: number) => (
          <p key={i} className="text-slate-500 dark:text-slate-400">
            {entry.name || 'Valor'}: <span className="font-semibold text-slate-900 dark:text-slate-100">{entry.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// ── Component ──

const DashboardPage: React.FC = () => {
  const [lotesEnRiesgo, setLotesEnRiesgo] = useState<LoteEnRiesgo[]>([]);
  const [totalMermas, setTotalMermas] = useState(0);
  const [topProductos, setTopProductos] = useState<ProductoMerma[]>([]);
  const [evolucionMermas, setEvolucionMermas] = useState<EvolucionMerma[]>([]);
  const [allLotes, setAllLotes] = useState<LoteInventario[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [range, setRange] = useState<Range>("6m");
  const [triggerLoading, setTriggerLoading] = useState(false);
  const [triggerResult, setTriggerResult] = useState<{ procesados: number; alertados: number } | null>(null);

  const [iaAnalysisLoading, setIaAnalysisLoading] = useState(false);
  const [iaAnalysisResult, setIaAnalysisResult] = useState<string | null>(null);
  const [iaAnalysisError, setIaAnalysisError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async (currentRange: Range, isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const [riesgoRes, mermasRes, topRes, evolucionRes, lotesRes] = await Promise.all([
        api.get('/dashboard/lotes-en-riesgo'),
        api.get('/dashboard/mermas-del-mes'),
        api.get('/dashboard/top-productos-merma'),
        api.get(`/dashboard/evolucion-mermas?rango=${currentRange}`),
        api.get('/lotes-inventario'),
      ]);
      setLotesEnRiesgo(riesgoRes.data);
      setTotalMermas(mermasRes.data.total_mermas_mes_actual);
      setTopProductos(topRes.data);
      setEvolucionMermas(evolucionRes.data);
      setAllLotes(lotesRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData(range);
  }, [fetchDashboardData, range]);

  // ── Derived data ──

  const topProductosData = useMemo(() =>
    topProductos.map(p => ({
      name: p.nombre.length > 14 ? p.nombre.substring(0, 12) + '…' : p.nombre,
      fullName: p.nombre,
      total: parseInt(p.total_mermado, 10),
    })),
    [topProductos]
  );

  const evolucionMermasData = useMemo(() =>
    evolucionMermas.map(e => ({
      month: e.mes.substring(0, 3),
      fullMonth: `${e.mes} ${e.year}`,
      mermas: e.cantidad,
    })),
    [evolucionMermas]
  );

  const lotesVencidos = useMemo(() =>
    allLotes.filter(l => {
      const days = daysUntil(l.fecha_vencimiento);
      return days <= 0 && l.estado === 'ACTIVO';
    }),
    [allLotes]
  );

  const lotesRevisados = useMemo(() =>
    allLotes
      .filter(l => l.estado === 'REVISADO')
      .sort((a, b) => b.id - a.id),
    [allLotes]
  );

  const totalLotesActivos = useMemo(() =>
    allLotes.filter(l => l.estado === 'ACTIVO').length,
    [allLotes]
  );

  const estadoLotesData = useMemo(() => {
    const activos = allLotes.filter(l => l.estado === 'ACTIVO').length;
    const revisados = allLotes.filter(l => l.estado === 'REVISADO').length;
    const enRiesgo = lotesEnRiesgo.length;
    const vencidos = lotesVencidos.length;
    return [
      { name: 'Activos', value: Math.max(0, activos - enRiesgo - vencidos), fill: COLORS.green },
      { name: 'En Riesgo', value: enRiesgo, fill: COLORS.amber },
      { name: 'Vencidos', value: vencidos, fill: COLORS.red },
      { name: 'Revisados', value: revisados, fill: COLORS.slate },
    ].filter(d => d.value > 0);
  }, [allLotes, lotesEnRiesgo, lotesVencidos]);

  const saludInventario = useMemo(() => {
    if (totalLotesActivos === 0) return 100;
    const safe = totalLotesActivos - lotesEnRiesgo.length - lotesVencidos.length;
    return Math.round(Math.max(0, safe / totalLotesActivos) * 100);
  }, [totalLotesActivos, lotesEnRiesgo, lotesVencidos]);

  const handleRangeChange = (newRange: string) => {
    if (newRange === "3m" || newRange === "6m" || newRange === "1y" || newRange === "all") {
      setRange(newRange);
    }
  };

  const handleTriggerDaily = async () => {
    setTriggerLoading(true);
    setTriggerResult(null);
    try {
      const res = await api.post('/notificaciones/trigger-diario');
      setTriggerResult(res.data.data);
    } catch (error) {
      console.error('Error al disparar alerta:', error);
    } finally {
      setTriggerLoading(false);
    }
  };

  const handleRefresh = () => {
    setTriggerResult(null);
    fetchDashboardData(range, true);
  };

  const handleGenerateIAAnalysis = async () => {
    setIaAnalysisLoading(true);
    setIaAnalysisError(null);
    try {
      const res = await api.get('/dashboard/analisis-ia');
      setIaAnalysisResult(res.data.analisis);
    } catch (error: any) {
      console.error('Error fetching IA analysis:', error);
      setIaAnalysisError(error.response?.data?.message || 'Error al conectar con la Inteligencia Artificial. Asegúrate de que los servicios estén configurados correctamente.');
    } finally {
      setIaAnalysisLoading(false);
    }
  };

  // ── Gauge helpers ──
  const arcLength = Math.PI * 40; // ~125.66
  const saludColor = saludInventario >= 70 ? COLORS.green : saludInventario >= 40 ? COLORS.amber : COLORS.red;

  // ── Loading skeleton ──

  if (isLoading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-5 max-w-[1400px] mx-auto">
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="lg:col-span-2 h-[340px] rounded-xl" />
          <Skeleton className="h-[340px] rounded-xl" />
        </div>
        <Skeleton className="h-[340px] rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-[360px] rounded-xl" />
          <Skeleton className="h-[360px] rounded-xl" />
        </div>
        <Skeleton className="h-[300px] rounded-xl" />
      </div>
    );
  }

  // ── Render ──

  return (
    <PageTransition>
    <div className="p-4 md:p-6 lg:p-8 space-y-5 max-w-[1400px] mx-auto">

      {/* ─── Header ─── */}
      <div className="dash-animate dash-delay-1 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Panel de Control
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Visión completa del inventario y mermas operativas.
          </p>
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto md:self-center">
          <Button
            variant="outline"
            size="sm"
            onClick={handleTriggerDaily}
            disabled={triggerLoading}
            className="flex-1 md:flex-initial text-xs"
          >
            <Bell className={`mr-1.5 h-3.5 w-3.5 ${triggerLoading ? 'dash-spin' : ''}`} />
            {triggerLoading ? 'Enviando…' : 'Disparar Alerta'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex-1 md:flex-initial"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isRefreshing ? 'dash-spin' : ''}`} />
            Actualizar
          </Button>
        </div>
      </div>

      {/* Alert trigger result */}
      {triggerResult && (
        <div className="dash-animate dash-delay-1 flex items-center gap-3 px-4 py-3 rounded-lg border border-green-200 bg-green-50 text-sm text-green-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Verificación completada: <strong>{triggerResult.procesados}</strong> lotes procesados,
            <strong> {triggerResult.alertados}</strong> alertados por correo.
          </span>
        </div>
      )}

      {/* ─── KPI row ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Mermas este mes */}
        <Card className="dash-animate dash-delay-2 dash-card border-0 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-5 flex items-center gap-4">
            <div
              className="dash-kpi-icon bg-red-50 text-red-500"
              style={{ '--pulse-color': 'rgba(239, 68, 68, 0.25)' } as React.CSSProperties}
            >
              <TrendingUp className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Mermas del mes</p>
              <p className="dash-kpi-value text-2xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">{totalMermas}</p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">unidades perdidas</p>
            </div>
          </CardContent>
        </Card>

        {/* Lotes en riesgo */}
        <Card className="dash-animate dash-delay-3 dash-card border-0 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-5 flex items-center gap-4">
            <div
              className="dash-kpi-icon bg-amber-50 dark:bg-amber-950/20 text-amber-500"
              style={{ '--pulse-color': 'rgba(245, 158, 11, 0.25)' } as React.CSSProperties}
            >
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">En riesgo</p>
              <p className="dash-kpi-value text-2xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">{lotesEnRiesgo.length}</p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">próximos 7 días</p>
            </div>
          </CardContent>
        </Card>

        {/* Lotes vencidos */}
        <Card className="dash-animate dash-delay-4 dash-card border-0 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-5 flex items-center gap-4">
            <div
              className="dash-kpi-icon bg-orange-50 dark:bg-orange-950/20 text-orange-500"
              style={{ '--pulse-color': 'rgba(249, 115, 22, 0.25)' } as React.CSSProperties}
            >
              <XCircle className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Vencidos</p>
              <p className="dash-kpi-value text-2xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">{lotesVencidos.length}</p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">requieren revisión</p>
            </div>
          </CardContent>
        </Card>

        {/* Salud del inventario */}
        <Card className="dash-animate dash-delay-5 dash-card border-0 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-5 flex items-center gap-4">
            <div
              className="dash-kpi-icon bg-blue-50 dark:bg-blue-950/20 text-blue-500"
              style={{ '--pulse-color': 'rgba(59, 130, 246, 0.25)' } as React.CSSProperties}
            >
              <Package className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Salud inventario</p>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <p className="dash-kpi-value text-2xl font-bold text-slate-900 dark:text-slate-100">{saludInventario}%</p>
                {saludInventario >= 70 ? (
                  <ArrowUpRight className="h-4 w-4 text-green-500" />
                ) : (
                  <ArrowDownRight className="h-4 w-4 text-red-500" />
                )}
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">lotes sin riesgo</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── IA Analysis Section ─── */}
      <Card className="dash-animate dash-delay-4 dash-ia-card border shadow-md rounded-2xl overflow-hidden relative">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-white/40 to-sky-50/50 dark:from-blue-950/20 dark:via-slate-900/40 dark:to-sky-950/20 backdrop-blur-xl -z-10" />
        <CardHeader className="pb-3 border-b border-blue-100/50 dark:border-blue-900/30 bg-white/40 dark:bg-slate-900/40">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-[18px] font-bold text-blue-900 dark:text-blue-200">
                <Brain className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                Análisis Inteligente
              </CardTitle>
              <CardDescription className="text-xs text-blue-700/70 dark:text-blue-300/70 mt-1">
                Genera insights y recomendaciones automáticas sobre el estado actual del inventario utilizando Inteligencia Artificial.
              </CardDescription>
            </div>
            <Button
              onClick={handleGenerateIAAnalysis}
              disabled={iaAnalysisLoading}
              className="dash-ia-button bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-700 hover:to-sky-700 text-white shadow-lg shadow-blue-200 border-0 transition-all duration-300 transform hover:scale-[1.02] active:scale-95 w-full md:w-auto"
            >
              {iaAnalysisLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analizando...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generar Recomendaciones con IA
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="p-5 md:p-6 min-h-[140px] flex flex-col justify-center">
            {iaAnalysisLoading && (
              <div className="space-y-4 w-full animate-pulse">
                <Skeleton className="h-6 w-1/3 bg-blue-100/50 dark:bg-blue-900/30 rounded-md" />
                <Skeleton className="h-4 w-full bg-blue-50/50 dark:bg-blue-900/10 rounded-md" />
                <Skeleton className="h-4 w-5/6 bg-blue-50/50 dark:bg-blue-900/10 rounded-md" />
                <Skeleton className="h-4 w-4/6 bg-blue-50/50 dark:bg-blue-900/10 rounded-md" />
              </div>
            )}
            
            {!iaAnalysisLoading && !iaAnalysisResult && !iaAnalysisError && (
              <div className="text-center text-blue-300 dark:text-blue-400/60 flex flex-col items-center justify-center py-4">
                <Sparkles className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-sm">Haz clic en el botón superior para generar un análisis.</p>
              </div>
            )}

            {!iaAnalysisLoading && iaAnalysisError && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50/80 dark:bg-red-950/20 border border-red-100 dark:border-red-900/30 text-red-800 dark:text-red-200 text-sm">
                <AlertCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-900 dark:text-red-100 mb-1">No se pudo generar el análisis</p>
                  <p>{iaAnalysisError}</p>
                </div>
              </div>
            )}

            {!iaAnalysisLoading && iaAnalysisResult && (
              <div className="dash-markdown prose prose-blue dark:prose-invert max-w-none text-sm text-slate-700 dark:text-slate-200">
                <ReactMarkdown>{iaAnalysisResult}</ReactMarkdown>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ─── Charts row: Top productos + Estado lotes + Indicador ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

        {/* Top 5 Productos con merma — bar chart */}
        <Card className="dash-animate dash-delay-5 dash-card lg:col-span-5 border-0 shadow-sm rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold text-slate-800 dark:text-slate-200">
              <BarChart3 className="h-4 w-4 text-blue-500" />
              Productos con mayor merma
            </CardTitle>
            <CardDescription className="text-xs">Top 5 con más unidades perdidas.</CardDescription>
          </CardHeader>
          <CardContent className="pb-4">
            {topProductosData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[220px] text-slate-400 dark:text-slate-500">
                <BarChart3 className="h-10 w-10 mb-2 dash-empty-icon" />
                <p className="text-sm">Sin datos de mermas</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <RechartsBarChart data={topProductosData} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(220, 14%, 92%)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: 'hsl(215, 16%, 47%)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: 'hsl(215, 16%, 47%)' }}
                    axisLine={false}
                    tickLine={false}
                    width={32}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="total" radius={[6, 6, 0, 0]} animationDuration={800}>
                    {topProductosData.map((_, idx) => (
                      <Cell key={`cell-${idx}`} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </RechartsBarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Estado de lotes — donut */}
        <Card className="dash-animate dash-delay-6 dash-card lg:col-span-4 border-0 shadow-sm rounded-xl">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold text-slate-800 dark:text-slate-200">
              <Package className="h-4 w-4 text-blue-500" />
              Estado de Lotes
            </CardTitle>
            <CardDescription className="text-xs">Distribución del inventario.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center pb-4">
            {estadoLotesData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[180px] text-slate-400 dark:text-slate-500">
                <Package className="h-10 w-10 mb-2 dash-empty-icon" />
                <p className="text-sm">Sin lotes registrados</p>
              </div>
            ) : (
              <>
                <div className="relative">
                  <ResponsiveContainer width={180} height={180}>
                    <PieChart>
                      <Pie
                        data={estadoLotesData}
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={76}
                        paddingAngle={3}
                        dataKey="value"
                        animationDuration={800}
                        stroke="none"
                      >
                        {estadoLotesData.map((entry, idx) => (
                          <Cell key={`pie-${idx}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} position={{ y: -20 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Center label */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 leading-none">{allLotes.length}</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-550 uppercase tracking-wider mt-0.5">total</span>
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-1">
                  {estadoLotesData.map((entry) => (
                    <div key={entry.name} className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.fill }} />
                      {entry.name}: <span className="font-semibold text-slate-800 dark:text-slate-200">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Indicador de salud — SVG gauge */}
        <Card className="dash-animate dash-delay-7 dash-card lg:col-span-3 border-0 shadow-sm rounded-xl">
          <CardHeader className="pb-0">
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold text-slate-800 dark:text-slate-200">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Salud
            </CardTitle>
            <CardDescription className="text-xs">Lotes activos sin riesgo.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center pt-2 pb-4">
            <div className="relative w-full max-w-[160px] aspect-[2/1.2] flex flex-col items-center justify-end overflow-hidden mx-auto">
              <svg className="w-full h-full" viewBox="0 0 100 58">
                <path
                  d="M 10 52 A 40 40 0 0 1 90 52"
                  fill="none"
                  stroke="hsl(220, 14%, 93%)"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M 10 52 A 40 40 0 0 1 90 52"
                  fill="none"
                  stroke={saludColor}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={arcLength}
                  strokeDashoffset={arcLength * (1 - saludInventario / 100)}
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-end pb-0.5">
                <span className="dash-kpi-value text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 leading-none">
                  {saludInventario}%
                </span>
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-1">
                  {saludInventario >= 70 ? 'Saludable' : saludInventario >= 40 ? 'Atención' : 'Crítico'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 w-full mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="text-center">
                <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{totalLotesActivos}</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">Activos</p>
              </div>
              <div className="text-center">
                <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{lotesRevisados.length}</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">Revisados</p>
              </div>
              <div className="text-center">
                <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{allLotes.length}</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── Evolución de mermas — full width area chart ─── */}
      <Card className="dash-animate dash-delay-6 dash-card border-0 shadow-sm rounded-xl">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold text-slate-800 dark:text-slate-200">
              <LineChartIcon className="h-4 w-4 text-green-500" />
              Evolución de Mermas
            </CardTitle>
            <CardDescription className="text-xs">Tendencia histórica de unidades perdidas por mes.</CardDescription>
          </div>
          <div className="flex justify-start sm:justify-start">
            <ToggleGroup type="single" value={range} onValueChange={handleRangeChange} size="sm" variant="outline" className="bg-background flex-wrap justify-start">
              <ToggleGroupItem value="3m" className="text-xs px-2.5">3m</ToggleGroupItem>
              <ToggleGroupItem value="6m" className="text-xs px-2.5">6m</ToggleGroupItem>
              <ToggleGroupItem value="1y" className="text-xs px-2.5">1a</ToggleGroupItem>
              <ToggleGroupItem value="all" className="text-xs px-2.5">Todo</ToggleGroupItem>
            </ToggleGroup>
          </div>
        </CardHeader>
        <CardContent className="pb-4">
          {evolucionMermasData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[200px] text-slate-400 dark:text-slate-500">
              <LineChartIcon className="h-10 w-10 mb-2 dash-empty-icon" />
              <p className="text-sm">Sin datos históricos disponibles</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <RechartsAreaChart data={evolucionMermasData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="mermaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={COLORS.blue} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={COLORS.blue} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(220, 14%, 92%)" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(215, 16%, 47%)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(215, 16%, 47%)' }} axisLine={false} tickLine={false} width={36} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="mermas"
                  stroke={COLORS.blue}
                  strokeWidth={2.5}
                  fill="url(#mermaGradient)"
                  dot={{ r: 3, fill: COLORS.blue, strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: COLORS.blue, stroke: '#fff', strokeWidth: 2 }}
                  animationDuration={1000}
                />
              </RechartsAreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* ─── Tables row: Lotes en riesgo + Vencidos ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Lotes en riesgo */}
        <Card className="dash-animate dash-delay-7 dash-card border-0 shadow-sm rounded-xl">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold text-slate-800 dark:text-slate-200">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Lotes en Riesgo
              {lotesEnRiesgo.length > 0 && (
                <Badge variant="destructive" className="ml-auto text-[10px] font-semibold">
                  {lotesEnRiesgo.length}
                </Badge>
              )}
            </CardTitle>
            <CardDescription className="text-xs">Vencen en los próximos 7 días.</CardDescription>
          </CardHeader>
          <CardContent className="pb-2">
            {lotesEnRiesgo.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400 dark:text-slate-500">
                <CheckCircle2 className="h-10 w-10 mb-2 text-green-400 dash-empty-icon" />
                <p className="text-sm font-medium text-green-600">Sin lotes en riesgo</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Todos los lotes están dentro de fecha.</p>
              </div>
            ) : (
              <div className="max-h-[280px] overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent border-slate-100 dark:border-slate-800">
                      <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Producto</TableHead>
                      <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Vencimiento</TableHead>
                      <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Urgencia</TableHead>
                      <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Cant.</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lotesEnRiesgo.map((lote, i) => {
                      const days = daysUntil(lote.fecha_vencimiento);
                      const urgency = urgencyLabel(days);
                      return (
                        <TableRow
                          key={lote.id}
                          className="dash-table-row border-slate-50 dark:border-slate-800/50 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                          style={{ animationDelay: `${0.05 * i}s` }}
                        >
                          <TableCell className="font-medium text-sm text-slate-800 dark:text-slate-200 py-2.5">{lote.producto.nombre}</TableCell>
                          <TableCell className="text-sm text-slate-600 dark:text-slate-450 py-2.5 hidden sm:table-cell">
                            <div className="flex items-center gap-1.5">
                              <Calendar className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                              {formatDate(lote.fecha_vencimiento)}
                            </div>
                          </TableCell>
                          <TableCell className="py-2.5">
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full"
                              style={{ color: urgency.color, backgroundColor: urgency.bg }}
                            >
                              <Clock className="h-2.5 w-2.5" />
                              {days <= 0 ? urgency.text : `${days}d — ${urgency.text}`}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 py-2.5">{lote.cantidad_actual}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
          <CardFooter className="text-[11px] text-gray-400 pt-2 pb-4">
            Se consideran en riesgo los lotes activos que vencen en 7 días o menos.
          </CardFooter>
        </Card>

        {/* Lotes vencidos */}
        <Card className="dash-animate dash-delay-8 dash-card border-0 shadow-sm rounded-xl">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-[15px] font-semibold text-slate-800 dark:text-slate-200">
              <XCircle className="h-4 w-4 text-red-500" />
              Lotes Vencidos
              {lotesVencidos.length > 0 && (
                <Badge variant="destructive" className="ml-auto text-[10px] font-semibold">
                  {lotesVencidos.length}
                </Badge>
              )}
            </CardTitle>
            <CardDescription className="text-xs">Activos con fecha de vencimiento pasada.</CardDescription>
          </CardHeader>
          <CardContent className="pb-2">
            {lotesVencidos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-slate-400 dark:text-slate-500">
                <CheckCircle2 className="h-10 w-10 mb-2 text-green-400 dash-empty-icon" />
                <p className="text-sm font-medium text-green-600">Todo al día</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">No hay lotes vencidos pendientes de revisión.</p>
              </div>
            ) : (
              <div className="max-h-[280px] overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent border-slate-100 dark:border-slate-800">
                      <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Producto</TableHead>
                      <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Venció</TableHead>
                      <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Días vencido</TableHead>
                      <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Cant.</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lotesVencidos.map((lote, i) => {
                      const daysExpired = Math.abs(daysUntil(lote.fecha_vencimiento));
                      return (
                        <TableRow
                          key={lote.id}
                          className="dash-table-row border-slate-50 dark:border-slate-800/50 hover:bg-red-50/30 dark:hover:bg-red-950/20"
                          style={{ animationDelay: `${0.05 * i}s` }}
                        >
                          <TableCell className="font-medium text-sm text-slate-800 dark:text-slate-200 py-2.5">{lote.producto.nombre}</TableCell>
                          <TableCell className="text-sm text-slate-600 dark:text-slate-450 py-2.5 hidden sm:table-cell">
                            <div className="flex items-center gap-1.5">
                              <Calendar className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                              {formatDate(lote.fecha_vencimiento)}
                            </div>
                          </TableCell>
                          <TableCell className="py-2.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full text-red-700 bg-red-50">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              hace {daysExpired} {daysExpired === 1 ? 'día' : 'días'}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 py-2.5">{lote.cantidad_actual}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
          <CardFooter className="text-[11px] text-gray-400 pt-2 pb-4">
            Estos lotes requieren ser marcados como revisados o registrar su merma.
          </CardFooter>
        </Card>
      </div>

      {/* ─── Recently reviewed table ─── */}
      <Card className="dash-animate dash-delay-8 dash-card border-0 shadow-sm rounded-xl">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-[15px] font-semibold text-slate-800 dark:text-slate-200">
            <CheckCircle2 className="h-4 w-4 text-slate-500" />
            Últimos Lotes Revisados
            <Badge variant="secondary" className="ml-auto text-[10px] font-semibold">
              {lotesRevisados.length}
            </Badge>
          </CardTitle>
          <CardDescription className="text-xs">Lotes que ya fueron verificados y cerrados.</CardDescription>
        </CardHeader>
        <CardContent className="pb-4">
          {lotesRevisados.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-slate-400 dark:text-slate-500">
              <Clock className="h-10 w-10 mb-2 dash-empty-icon" />
              <p className="text-sm">Aún no hay lotes revisados</p>
            </div>
          ) : (
            <div className="max-h-[320px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-slate-100 dark:border-slate-800">
                    <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Producto</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Fecha vencimiento</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right hidden sm:table-cell">Cant. Inicial</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Cant. Final</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Merma</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lotesRevisados.slice(0, 10).map((lote, i) => {
                    const merma = lote.cantidad_inicial - lote.cantidad_actual;
                    return (
                      <TableRow
                        key={lote.id}
                        className="dash-table-row border-slate-50 dark:border-slate-800/50 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                        style={{ animationDelay: `${0.05 * i}s` }}
                      >
                        <TableCell className="font-medium text-sm text-slate-800 dark:text-slate-200 py-2.5">{lote.producto.nombre}</TableCell>
                        <TableCell className="text-sm text-slate-600 dark:text-slate-450 py-2.5 hidden sm:table-cell">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3 w-3 text-slate-400 dark:text-slate-500" />
                            {formatDate(lote.fecha_vencimiento)}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm text-slate-600 dark:text-slate-350 py-2.5 hidden sm:table-cell">{lote.cantidad_inicial}</TableCell>
                        <TableCell className="text-right font-mono text-sm text-slate-600 dark:text-slate-350 py-2.5">{lote.cantidad_actual}</TableCell>
                        <TableCell className="text-right font-mono text-sm font-semibold py-2.5">
                          {merma > 0 ? (
                            <span className="text-red-600">-{merma}</span>
                          ) : (
                            <span className="text-green-600">0</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
        {lotesRevisados.length > 10 && (
          <CardFooter className="text-[11px] text-gray-400 pt-0 pb-4">
            Mostrando los últimos 10 de {lotesRevisados.length} lotes revisados.
          </CardFooter>
        )}
      </Card>

    </div>
    </PageTransition>
  );
};

export default DashboardPage;
