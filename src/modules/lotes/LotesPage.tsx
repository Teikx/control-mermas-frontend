import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { PageTransition } from '../../components/transitions/PageTransition';
import api from '../../api/axiosConfig';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  PlusCircle, 
  ArrowUpDown, 
  ChevronLeft, 
  ChevronRight, 
  Check, 
  AlertTriangle, 
  Calendar, 
  Search, 
  Filter,
  Package,
  CheckCircle2,
  Clock,
  DollarSign
} from 'lucide-react';

interface Producto {
  id: number;
  nombre: string;
}

interface Lote {
  id: number;
  producto_id: number;
  cantidad_inicial: number;
  cantidad_actual: number;
  fecha_vencimiento: string;
  estado: 'ACTIVO' | 'REVISADO';
  producto: Producto;
}

type SortField = 'producto' | 'cantidad_inicial' | 'cantidad_actual' | 'fecha_vencimiento' | 'estado';
type SortOrder = 'asc' | 'desc';

// Helper component for product avatar/thumbnail
const ProductThumbnail: React.FC<{ name: string }> = ({ name }) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const gradients = [
    'from-blue-500 to-cyan-400 text-blue-950',
    'from-sky-500 to-blue-400 text-sky-950',
    'from-blue-600 to-indigo-400 text-blue-900',
    'from-cyan-500 to-blue-400 text-cyan-950',
  ];
  const gradient = gradients[Math.abs(hash) % gradients.length];
  const initials = name.slice(0, 2).toUpperCase();

  return (
    <div className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${gradient} flex items-center justify-center font-bold text-xs shadow-sm border border-white/10 shrink-0`}>
      {initials}
    </div>
  );
};

const LotesPage: React.FC = () => {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [isLoteDialogOpen, setIsLoteDialogOpen] = useState(false);
  const [isMermaDialogOpen, setIsMermaDialogOpen] = useState(false);
  const [currentLote, setCurrentLote] = useState<Partial<Lote>>({ cantidad_inicial: 0, fecha_vencimiento: '' });
  const [selectedLoteId, setSelectedLoteId] = useState<number | null>(null);
  const [cantidadMerma, setCantidadMerma] = useState(0);
  const [loteError, setLoteError] = useState<string | null>(null);
  const [mermaError, setMermaError] = useState<string | null>(null);
  const [isVentaDialogOpen, setIsVentaDialogOpen] = useState(false);
  const [cantidadVenta, setCantidadVenta] = useState(0);
  const [ventaError, setVentaError] = useState<string | null>(null);

  // Clear errors and inputs on dialog state changes
  useEffect(() => {
    if (!isLoteDialogOpen) {
      setLoteError(null);
      setCurrentLote({ cantidad_inicial: 0, fecha_vencimiento: '' });
    }
  }, [isLoteDialogOpen]);

  useEffect(() => {
    if (!isMermaDialogOpen) {
      setMermaError(null);
      setCantidadMerma(0);
    }
  }, [isMermaDialogOpen]);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVO' | 'REVISADO'>('ALL');
  const [productFilter, setProductFilter] = useState<string>('ALL');

  // Sorting state
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const fetchLotes = useCallback(async () => {
    try {
      const response = await api.get('/lotes-inventario');
      setLotes(response.data);
    } catch (error) {
      console.error('Error fetching lotes:', error);
    }
  }, []);

  const fetchProductos = useCallback(async () => {
    try {
      const response = await api.get('/productos');
      setProductos(response.data);
    } catch (error) {
      console.error('Error fetching productos:', error);
    }
  }, []);

  useEffect(() => {
    fetchLotes();
    fetchProductos();
  }, [fetchLotes, fetchProductos]);

  const handleCreateLote = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoteError(null);

    // Validations
    if (!currentLote.producto_id) {
      setLoteError('Por favor, selecciona un producto.');
      return;
    }

    const cant = Number(currentLote.cantidad_inicial);
    if (isNaN(cant) || !Number.isInteger(cant) || cant <= 0) {
      setLoteError('La cantidad inicial debe ser un número entero mayor a 0.');
      return;
    }

    if (!currentLote.fecha_vencimiento) {
      setLoteError('Por favor, selecciona una fecha de vencimiento.');
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const vencimiento = new Date(currentLote.fecha_vencimiento + 'T00:00:00');
    if (isNaN(vencimiento.getTime())) {
      setLoteError('Por favor, ingresa una fecha de vencimiento válida.');
      return;
    }

    if (vencimiento <= today) {
      setLoteError('La fecha de vencimiento debe ser una fecha futura (posterior a hoy).');
      return;
    }

    try {
      await api.post('/lotes-inventario', currentLote);
      setIsLoteDialogOpen(false);
      setCurrentLote({ cantidad_inicial: 0, fecha_vencimiento: '' });
      fetchLotes();
    } catch (error) {
      console.error('Error creating lote:', error);
      setLoteError('Ocurrió un error al registrar el lote. Inténtalo de nuevo.');
    }
  };

  const handleOpenMermaDialog = (loteId: number) => {
    setSelectedLoteId(loteId);
    setIsMermaDialogOpen(true);
  };

  const handleOpenVentaDialog = (loteId: number) => {
    setSelectedLoteId(loteId);
    setCantidadVenta(0);
    setVentaError(null);
    setIsVentaDialogOpen(true);
  };

  const handleCloseVentaDialog = () => {
    setIsVentaDialogOpen(false);
    setCantidadVenta(0);
    setVentaError(null);
    setSelectedLoteId(null);
  };

  const handleRegistrarMerma = async () => {
    if (!selectedLoteId) return;
    setMermaError(null);

    const targetLote = lotes.find(l => l.id === selectedLoteId);
    if (!targetLote) {
      setMermaError('No se encontró el lote seleccionado.');
      return;
    }

    const cant = Number(cantidadMerma);
    if (isNaN(cant) || !Number.isInteger(cant) || cant <= 0) {
      setMermaError('La cantidad mermada debe ser un número entero mayor a 0.');
      return;
    }

    if (cant > targetLote.cantidad_actual) {
      setMermaError(`La cantidad mermada (${cant}) no puede ser mayor que la cantidad actual en el lote (${targetLote.cantidad_actual}).`);
      return;
    }

    try {
      await api.post(`/lotes-inventario/${selectedLoteId}/registrar-merma`, { cantidad_mermada: cant });
      setIsMermaDialogOpen(false);
      setCantidadMerma(0);
      setSelectedLoteId(null);
      fetchLotes();
    } catch (error) {
      console.error('Error registering merma:', error);
      setMermaError('Ocurrió un error al registrar la merma. Inténtalo de nuevo.');
    }
  };

  const handleRegistrarVenta = async () => {
    if (!selectedLoteId) return;
    setVentaError(null);

    const targetLote = lotes.find(l => l.id === selectedLoteId);
    if (!targetLote) {
      setVentaError('No se encontró el lote seleccionado.');
      return;
    }

    const cant = Number(cantidadVenta);
    if (isNaN(cant) || !Number.isInteger(cant) || cant <= 0) {
      setVentaError('La cantidad vendida debe ser un número entero mayor a 0.');
      return;
    }

    if (cant > targetLote.cantidad_actual) {
      setVentaError(`La cantidad vendida (${cant}) no puede ser mayor que la cantidad actual en el lote (${targetLote.cantidad_actual}).`);
      return;
    }

    try {
      const newCantidadActual = targetLote.cantidad_actual - cant;
      const payload: { cantidad_actual: number; estado?: 'ACTIVO' | 'REVISADO' } = {
        cantidad_actual: newCantidadActual,
      };
      
      if (newCantidadActual === 0) {
        payload.estado = 'REVISADO';
      }

      await api.patch(`/lotes-inventario/${selectedLoteId}`, payload);
      handleCloseVentaDialog();
      fetchLotes();
    } catch (error) {
      console.error('Error registering venta:', error);
      setVentaError('Ocurrió un error al registrar la venta. Inténtalo de nuevo.');
    }
  };

  const handleMarcarRevisado = async (id: number) => {
    try {
      await api.patch(`/lotes-inventario/${id}/marcar-revisado`);
      fetchLotes();
    } catch (error) {
      console.error('Error marking reviewed:', error);
    }
  };

  // Handle Sort
  const requestSort = (field: SortField) => {
    let order: SortOrder = 'asc';
    if (sortField === field && sortOrder === 'asc') {
      order = 'desc';
    }
    setSortField(field);
    setSortOrder(order);
    setCurrentPage(1); // Reset to page 1 on sort change
  };

  // Filter and Sort Logic
  const filteredAndSortedLotes = useMemo(() => {
    let result = [...lotes];

    // 1. Search Filter
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      result = result.filter(lote => 
        lote.producto.nombre.toLowerCase().includes(term)
      );
    }

    // 2. Product Filter
    if (productFilter !== 'ALL') {
      const prodId = Number(productFilter);
      result = result.filter(lote => lote.producto_id === prodId || lote.producto?.id === prodId);
    }

    // 3. Status Filter
    if (statusFilter !== 'ALL') {
      result = result.filter(lote => lote.estado === statusFilter);
    }

    // 3. Sorting
    result.sort((a, b) => {
      // DEFAULT SORTING: Active lots first, revised lots last.
      // If sortField is not explicitly set, we apply this default.
      if (!sortField) {
        if (a.estado === 'ACTIVO' && b.estado === 'REVISADO') return -1;
        if (a.estado === 'REVISADO' && b.estado === 'ACTIVO') return 1;
        
        // If status is the same, default sort by expiration date (earliest first)
        return new Date(a.fecha_vencimiento).getTime() - new Date(b.fecha_vencimiento).getTime();
      }

      // Explicit sorting requested by clicking column headers
      let valA: any = a[sortField];
      let valB: any = b[sortField];

      // Special case for nested product name
      if (sortField === 'producto') {
        valA = a.producto.nombre.toLowerCase();
        valB = b.producto.nombre.toLowerCase();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [lotes, searchTerm, statusFilter, productFilter, sortField, sortOrder]);

  // Pagination Logic
  const paginatedLotes = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredAndSortedLotes.slice(startIndex, startIndex + pageSize);
  }, [filteredAndSortedLotes, currentPage]);

  const totalPages = Math.ceil(filteredAndSortedLotes.length / pageSize);

  // Helper for date formatting
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  // Helper for urgency styling on active lots
  const getExpirationBadge = (lote: Lote) => {
    if (lote.estado === 'REVISADO') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
          <Calendar className="h-3 w-3" />
          {formatDate(lote.fecha_vencimiento)}
        </span>
      );
    }

    const today = new Date();
    today.setHours(0,0,0,0);
    const target = new Date(lote.fecha_vencimiento + 'T00:00:00');
    const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full border border-red-100">
          <AlertTriangle className="h-3 w-3 text-red-500" />
          Vencido ({Math.abs(diffDays)}d)
        </span>
      );
    } else if (diffDays <= 4) {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-100">
          <Clock className="h-3 w-3 text-amber-500 animate-pulse" />
          Crítico ({diffDays}d)
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-50 px-2.5 py-0.5 rounded-full border border-slate-200">
        <Calendar className="h-3 w-3 text-slate-400" />
        {formatDate(lote.fecha_vencimiento)}
      </span>
    );
  };

  return (
    <PageTransition>
    <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      
      {/* ─── Header ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Inventario de Lotes
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Visualiza, ordena y gestiona el estado y vencimiento de los lotes de productos en stock.
          </p>
        </div>
        <Button 
          onClick={() => setIsLoteDialogOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-100/10 dark:shadow-none rounded-xl px-4 py-2.5 transition-all w-full sm:w-auto"
        >
          <PlusCircle className="mr-2 h-4.5 w-4.5" />
          Nuevo Lote
        </Button>
      </div>

      {/* ─── Search & Filters Bar ─── */}
      <div className="flex flex-col md:flex-row gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm items-end md:items-center">
        
        {/* Search */}
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <Input
            placeholder="Buscar por nombre de producto..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-10 h-10 border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-blue-500 rounded-xl w-full"
          />
        </div>

        {/* Filters Group */}
        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto shrink-0">
          {/* Filter by Product */}
          <div className="relative w-full sm:w-[220px]">
            <Select 
              value={productFilter} 
              onValueChange={(value: string) => {
                setProductFilter(value);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-10 border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-blue-500 rounded-xl w-full">
                <Package className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0 pointer-events-none" />
                <SelectValue placeholder="Todos los productos" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="ALL">Todos los productos</SelectItem>
                {productos.map(p => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Filter by Status */}
          <div className="relative w-full sm:w-[180px]">
            <Select 
              value={statusFilter} 
              onValueChange={(value: any) => {
                setStatusFilter(value);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-10 border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-blue-500 rounded-xl w-full">
                <Filter className="h-4 w-4 text-slate-400 dark:text-slate-500 shrink-0 pointer-events-none" />
                <SelectValue placeholder="Todos los estados" />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="ALL">Todos los estados</SelectItem>
                <SelectItem value="ACTIVO">Activos (Pendientes)</SelectItem>
                <SelectItem value="REVISADO">Revisados</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Clear Filters Button */}
          {(searchTerm !== '' || statusFilter !== 'ALL' || productFilter !== 'ALL') && (
            <Button
              variant="ghost"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('ALL');
                setProductFilter('ALL');
                setCurrentPage(1);
              }}
              className="h-10 text-xs font-semibold text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl px-3 transition-all shrink-0 w-full sm:w-auto"
            >
              Limpiar filtros
            </Button>
          )}
        </div>

      </div>

      {/* ─── Lotes Table Card ─── */}
      <Card className="border-0 shadow-md rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/70 dark:bg-slate-900/40 border-b border-slate-100 dark:border-slate-800">
                <TableRow>
                  <TableHead className="py-4 pl-6">
                    <button 
                      onClick={() => requestSort('producto')}
                      className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      Producto
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">
                    <button 
                      onClick={() => requestSort('cantidad_inicial')}
                      className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      Cant. Inicial
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button 
                      onClick={() => requestSort('cantidad_actual')}
                      className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      Cant. Actual
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </TableHead>
                  <TableHead>
                    <button 
                      onClick={() => requestSort('fecha_vencimiento')}
                      className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      Vencimiento
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    <button 
                      onClick={() => requestSort('estado')}
                      className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      Estado
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </TableHead>
                  <TableHead className="text-right pr-6 py-4 text-slate-500 dark:text-slate-400">Acciones directas</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {paginatedLotes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-slate-400 dark:text-slate-550">
                      <div className="flex flex-col items-center justify-center">
                        <Package className="h-10 w-10 text-slate-300 dark:text-slate-650 mb-3 animate-pulse" />
                        <p className="font-semibold text-sm text-slate-600 dark:text-slate-400">No se encontraron lotes</p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Prueba a registrar un nuevo lote o cambia los filtros de búsqueda.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedLotes.map((lote) => (
                    <TableRow 
                      key={lote.id} 
                      className={`hover:bg-slate-50/50 dark:hover:bg-slate-850/40 transition-colors border-b border-slate-100 dark:border-slate-800 ${
                        lote.estado === 'REVISADO' ? 'opacity-70 bg-slate-50/30 dark:bg-slate-900/10' : ''
                      }`}
                    >
                      {/* Product Thumbnail + Name */}
                      <TableCell className="font-medium py-3.5 pl-6">
                        <div className="flex items-center gap-3">
                          <ProductThumbnail name={lote.producto.nombre} />
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                              {lote.producto.nombre}
                            </span>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                              ID Lote: #{lote.id}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      
                      <TableCell className="font-mono text-sm text-slate-600 dark:text-slate-400 hidden sm:table-cell">{lote.cantidad_inicial}</TableCell>
                      
                      <TableCell className="font-mono text-sm text-slate-800 dark:text-slate-150 font-bold">{lote.cantidad_actual}</TableCell>
                      
                      <TableCell>{getExpirationBadge(lote)}</TableCell>
                      
                      <TableCell className="hidden md:table-cell">
                        <Badge 
                          variant={lote.estado === 'ACTIVO' ? 'destructive' : 'secondary'}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${
                            lote.estado === 'ACTIVO' 
                              ? 'bg-blue-50 dark:bg-blue-950/20 border-blue-100 dark:border-blue-900/30 text-blue-700 dark:text-blue-450 hover:bg-blue-50 dark:hover:bg-blue-950/30' 
                              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-850'
                          }`}
                        >
                          {lote.estado === 'ACTIVO' ? 'Activo' : 'Revisado'}
                        </Badge>
                      </TableCell>
                      
                      {/* Direct Actions */}
                      <TableCell className="text-right pr-6 py-3.5">
                        {lote.estado === 'ACTIVO' ? (
                          <div className="flex justify-end gap-2">
                            {/* Sold completely (happy path) */}
                            <Button
                              onClick={() => handleMarcarRevisado(lote.id)}
                              size="sm"
                              variant="outline"
                              className="h-8 border-emerald-200 dark:border-emerald-900/30 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 hover:text-emerald-800 dark:hover:text-emerald-350 rounded-lg text-xs font-semibold px-2.5 py-1 flex items-center gap-1 transition-all"
                            >
                              <Check className="h-3.5 w-3.5 shrink-0" />
                              Vendido Completo
                            </Button>

                            {/* Record Sale */}
                            <Button
                              onClick={() => handleOpenVentaDialog(lote.id)}
                              size="sm"
                              variant="outline"
                              className="h-8 border-blue-200 dark:border-blue-900/30 bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40 hover:text-blue-800 dark:hover:text-blue-350 rounded-lg text-xs font-semibold px-2.5 py-1 flex items-center gap-1 transition-all"
                            >
                              <DollarSign className="h-3.5 w-3.5 shrink-0" />
                              Registrar Venta
                            </Button>
                            
                            {/* Record Merma */}
                            <Button
                              onClick={() => handleOpenMermaDialog(lote.id)}
                              size="sm"
                              variant="outline"
                              className="h-8 border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 hover:text-red-800 dark:hover:text-red-350 rounded-lg text-xs font-semibold px-2.5 py-1 flex items-center gap-1 transition-all"
                            >
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              Registrar Merma
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold pr-3">
                            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                            <span>Venta cerrada sin mermas</span>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* ─── Pagination Bar ─── */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 px-6 py-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
          <div className="text-xs text-slate-500 dark:text-slate-450">
            Mostrando <span className="font-semibold text-slate-800 dark:text-slate-200">{Math.min(filteredAndSortedLotes.length, (currentPage - 1) * pageSize + 1)}</span> a{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{Math.min(filteredAndSortedLotes.length, currentPage * pageSize)}</span> de{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{filteredAndSortedLotes.length}</span> lotes
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="h-9 w-9 p-0 rounded-xl border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            
            {Array.from({ length: totalPages }).map((_, index) => {
              const pageNum = index + 1;
              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`h-9 w-9 rounded-xl text-xs font-semibold transition-all ${
                    currentPage === pageNum 
                      ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm' 
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {pageNum}
                </Button>
              );
            })}
            
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="h-9 w-9 p-0 rounded-xl border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Modal de Crear Lote */}
      <Dialog open={isLoteDialogOpen} onOpenChange={setIsLoteDialogOpen}>
        <DialogContent className="sm:max-w-[425px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">Registrar Nuevo Lote</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">Añade un nuevo lote de producto al inventario.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateLote} className="space-y-4 pt-2">
            {loteError && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm animate-in fade-in slide-in-from-top-1 duration-200">
                <AlertTriangle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-300">Error de validación</p>
                  <p className="text-xs text-red-400/90 mt-0.5">{loteError}</p>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="producto_id" className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Producto</Label>
              <Select onValueChange={(value) => setCurrentLote({ ...currentLote, producto_id: Number(value) })} required>
                <SelectTrigger className="rounded-xl border-slate-200 focus:border-blue-500 focus:ring-blue-500">
                  <SelectValue placeholder="Selecciona un producto" />
                </SelectTrigger>
                <SelectContent>
                  {productos.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cantidad_inicial" className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Cantidad Inicial</Label>
              <Input id="cantidad_inicial" type="number" onChange={(e) => setCurrentLote({ ...currentLote, cantidad_inicial: Number(e.target.value) })} required className="rounded-xl border-slate-200 focus:border-blue-500 focus:ring-blue-500" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fecha_vencimiento" className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Fecha Vencimiento</Label>
              <Input id="fecha_vencimiento" type="date" onChange={(e) => setCurrentLote({ ...currentLote, fecha_vencimiento: e.target.value })} required className="rounded-xl border-slate-200 focus:border-blue-500 focus:ring-blue-500" />
            </div>
            <DialogFooter className="pt-4 gap-2">
              <Button type="button" variant="outline" onClick={() => setIsLoteDialogOpen(false)} className="rounded-xl border-slate-200 text-slate-700">Cancelar</Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl">Registrar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Merma */}
      <Dialog open={isMermaDialogOpen} onOpenChange={setIsMermaDialogOpen}>
        <DialogContent className="sm:max-w-[425px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">Registrar Merma</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">Registra la cantidad de producto perdido en este lote.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {mermaError && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm animate-in fade-in slide-in-from-top-1 duration-200">
                <AlertTriangle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-300">Error de validación</p>
                  <p className="text-xs text-red-400/90 mt-0.5">{mermaError}</p>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="cantidad_merma" className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Cantidad Mermada</Label>
              <Input id="cantidad_merma" type="number" value={cantidadMerma} onChange={(e) => setCantidadMerma(Number(e.target.value))} className="rounded-xl border-slate-200 focus:border-blue-500 focus:ring-blue-500" />
            </div>
          </div>
          <DialogFooter className="pt-4 gap-2">
            <Button type="button" variant="outline" onClick={() => setIsMermaDialogOpen(false)} className="rounded-xl border-slate-200 text-slate-700">Cancelar</Button>
            <Button type="button" onClick={handleRegistrarMerma} className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl">Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Venta */}
      <Dialog open={isVentaDialogOpen} onOpenChange={(open) => { if (!open) handleCloseVentaDialog(); }}>
        <DialogContent className="sm:max-w-[425px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900">Registrar Venta</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Registra la cantidad de unidades vendidas de este lote.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {ventaError && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm animate-in fade-in slide-in-from-top-1 duration-200">
                <AlertTriangle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-300">Error de validación</p>
                  <p className="text-xs text-red-400/90 mt-0.5">{ventaError}</p>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="cantidad_venta" className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Cantidad Vendida</Label>
              <Input 
                id="cantidad_venta" 
                type="number" 
                value={cantidadVenta || ''} 
                onChange={(e) => setCantidadVenta(Number(e.target.value))} 
                className="rounded-xl border-slate-200 focus:border-blue-500 focus:ring-blue-500" 
              />
            </div>
          </div>
          <DialogFooter className="pt-4 gap-2">
            <Button type="button" variant="outline" onClick={handleCloseVentaDialog} className="rounded-xl border-slate-200 text-slate-700">Cancelar</Button>
            <Button type="button" onClick={handleRegistrarVenta} className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl">Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </PageTransition>
  );
};

export default LotesPage;
