import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/axiosConfig';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  PlusCircle, MoreHorizontal, Bell, BellRing, CalendarClock,
  Repeat, Package, ImageOff, Search, LayoutGrid, List,
  Pencil, Trash2, Clock, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PageTransition } from '../../components/transitions/PageTransition';
import './products.css';

// ── Types ──

interface Producto {
  id: number;
  nombre: string;
  imagen_url?: string;
  alerta_dias_previos?: number;
  alertaDiasPrevios?: number;
  alerta_frecuencia?: 'UNICA' | 'DIARIA';
  alertaFrecuencia?: 'UNICA' | 'DIARIA';
  alerta_al_vencer?: boolean;
  alertaAlVencer?: boolean;
}

const initialProductState: Partial<Producto> = {
  nombre: '',
  imagen_url: '',
  alerta_dias_previos: 7,
  alerta_frecuencia: 'DIARIA',
  alerta_al_vencer: true,
};

type ViewMode = 'grid' | 'table';

// ── Component ──

const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Producto[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<Partial<Producto>>(initialProductState);
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isSaving, setIsSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      const response = await api.get('/productos');
      const mapped = response.data.map((p: any) => ({
        ...p,
        alerta_dias_previos: p.alertaDiasPrevios !== undefined ? p.alertaDiasPrevios : p.alerta_dias_previos,
        alerta_frecuencia: p.alertaFrecuencia !== undefined ? p.alertaFrecuencia : p.alerta_frecuencia,
        alerta_al_vencer: p.alertaAlVencer !== undefined ? p.alertaAlVencer : p.alerta_al_vencer,
      }));
      setProducts(mapped);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // ── Filtered products ──

  const filteredProducts = products.filter(p =>
    p.nombre.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ── Dialog handlers ──

  const handleOpenDialog = (product?: Producto) => {
    setError(null);
    if (product) {
      setCurrentProduct({ ...product });
      setIsEditing(true);
    } else {
      setCurrentProduct({ ...initialProductState });
      setIsEditing(false);
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setCurrentProduct({ ...initialProductState });
    setIsEditing(false);
    setError(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCurrentProduct(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    // Validations
    if (!currentProduct.nombre || currentProduct.nombre.trim().length < 3) {
      setError('El nombre del producto debe tener al menos 3 caracteres.');
      setIsSaving(false);
      return;
    }

    if (currentProduct.imagen_url && currentProduct.imagen_url.trim() !== '') {
      const urlRegex = /^https?:\/\/.+/i;
      if (!urlRegex.test(currentProduct.imagen_url.trim())) {
        setError('La URL de la imagen debe comenzar con http:// o https://.');
        setIsSaving(false);
        return;
      }
    }

    const dias = Number(currentProduct.alerta_dias_previos);
    if (isNaN(dias) || !Number.isInteger(dias) || dias < 1 || dias > 365) {
      setError('Los días de alerta previa deben ser un número entero entre 1 y 365.');
      setIsSaving(false);
      return;
    }

    try {
      const payload = {
        nombre: currentProduct.nombre,
        imagen_url: currentProduct.imagen_url || undefined,
        alerta_dias_previos: Number(currentProduct.alerta_dias_previos),
        alerta_frecuencia: currentProduct.alerta_frecuencia,
        alerta_al_vencer: currentProduct.alerta_al_vencer,
        alertaDiasPrevios: Number(currentProduct.alerta_dias_previos),
        alertaFrecuencia: currentProduct.alerta_frecuencia,
        alertaAlVencer: currentProduct.alerta_al_vencer,
      };

      if (isEditing && currentProduct.id) {
        await api.patch(`/productos/${currentProduct.id}`, payload);
      } else {
        await api.post('/productos', payload);
      }
      handleCloseDialog();
      fetchProducts();
    } catch (error) {
      console.error('Error saving product:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/productos/${id}`);
      setDeleteConfirmId(null);
      fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  // ── Frequency / alert labels ──

  const freqLabel = (f?: string) => f === 'DIARIA' ? 'Diaria' : f === 'UNICA' ? 'Única' : '—';
  const freqColor = (f?: string) => f === 'DIARIA'
    ? 'bg-blue-50 text-blue-700'
    : 'bg-violet-50 text-violet-700';

  // ── Render ──

  return (
    <PageTransition>
    <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-[1400px] mx-auto">

      {/* ─── Header ─── */}
      <div className="prod-animate prod-delay-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Catálogo de Productos
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {products.length} {products.length === 1 ? 'producto registrado' : 'productos registrados'} · Configura alertas de vencimiento por producto.
          </p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="w-full sm:w-auto">
          <PlusCircle className="mr-1.5 h-4 w-4" />
          Nuevo Producto
        </Button>
      </div>

      {/* ─── Toolbar ─── */}
      <div className="prod-animate prod-delay-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-grow sm:flex-initial sm:w-[320px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
          <Input
            placeholder="Buscar producto…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 w-full"
          />
        </div>
        <div className="flex justify-end sm:justify-start">
          <ToggleGroup
            type="single"
            value={viewMode}
            onValueChange={(v: string) => { if (v === 'grid' || v === 'table') setViewMode(v); }}
            size="sm"
            variant="outline"
            className="bg-background"
          >
            <ToggleGroupItem value="grid" className="px-2.5">
              <LayoutGrid className="h-4 w-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="table" className="px-2.5">
              <List className="h-4 w-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {/* ─── Empty state ─── */}
      {filteredProducts.length === 0 && (
          <div className="prod-animate prod-delay-3 flex flex-col items-center justify-center py-20 text-slate-400 dark:text-slate-500">
            <Package className="h-12 w-12 mb-3 prod-empty-icon" />
            {searchQuery ? (
              <>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Sin resultados para "{searchQuery}"</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Intenta con otro término de búsqueda.</p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">No hay productos en el catálogo</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Crea tu primer producto para empezar.</p>
                <Button variant="outline" size="sm" className="mt-4" onClick={() => handleOpenDialog()}>
                  <PlusCircle className="mr-1.5 h-3.5 w-3.5" />
                  Crear primer producto
                </Button>
              </>
            )}
          </div>
        )}

      {/* ─── Grid view ─── */}
      {viewMode === 'grid' && filteredProducts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredProducts.map((product, idx) => (
            <Card
              key={product.id}
              className="prod-animate prod-card flex flex-col border-0 shadow-sm rounded-xl overflow-hidden"
              style={{ animationDelay: `${0.03 * (idx + 3)}s` }}
            >
              {/* Image */}
              <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-800/50 relative overflow-hidden">
                {product.imagen_url ? (
                  <img
                    src={product.imagen_url}
                    alt={product.nombre}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                      (e.target as HTMLImageElement).parentElement!.classList.add('prod-img-placeholder');
                    }}
                  />
                ) : (
                  <div className="prod-img-placeholder h-full w-full flex items-center justify-center">
                    <ImageOff className="h-8 w-8 text-slate-350 dark:text-slate-600" />
                  </div>
                )}
                {/* Menu overlay */}
                <div className="absolute top-2 right-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm hover:bg-white dark:hover:bg-slate-850 shadow-sm border border-slate-200/20">
                        <MoreHorizontal className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleOpenDialog(product)}>
                        <Pencil className="mr-2 h-3.5 w-3.5" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setDeleteConfirmId(product.id)} className="text-red-600">
                        <Trash2 className="mr-2 h-3.5 w-3.5" />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Content */}
              <CardHeader className="pb-2 pt-4">
                <CardTitle className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {product.nombre}
                </CardTitle>
              </CardHeader>

              <CardContent className="flex-grow pt-0 pb-3">
                <div className="space-y-0">
                  {/* Días previos */}
                  <div className="prod-config-row">
                    <div className="prod-config-icon bg-amber-50 dark:bg-amber-950/20">
                      <CalendarClock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-slate-450 dark:text-slate-500 uppercase tracking-wider">Alerta previa</p>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {product.alerta_dias_previos ?? 7} {(product.alerta_dias_previos ?? 7) === 1 ? 'día' : 'días'} antes
                      </p>
                    </div>
                  </div>

                  {/* Frecuencia */}
                  <div className="prod-config-row">
                    <div className="prod-config-icon bg-blue-50 dark:bg-blue-950/20">
                      <Repeat className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-slate-450 dark:text-slate-500 uppercase tracking-wider">Frecuencia</p>
                      <Badge variant="secondary" className={`text-[10px] font-semibold ${freqColor(product.alerta_frecuencia)}`}>
                        {freqLabel(product.alerta_frecuencia)}
                      </Badge>
                    </div>
                  </div>

                  {/* Alerta al vencer */}
                  <div className="prod-config-row">
                    <div className={`prod-config-icon ${product.alerta_al_vencer ? 'bg-green-50 dark:bg-green-950/20' : 'bg-slate-50 dark:bg-slate-800'}`}>
                      {product.alerta_al_vencer ? (
                        <BellRing className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
                      ) : (
                        <Bell className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-slate-450 dark:text-slate-500 uppercase tracking-wider">Al vencer</p>
                      {product.alerta_al_vencer ? (
                        <span className="text-xs font-semibold text-green-700 dark:text-green-400">Sí, notificar</span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">No</span>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ─── Table view ─── */}
      {viewMode === 'table' && filteredProducts.length > 0 && (
        <Card className="prod-animate prod-delay-3 border-0 shadow-sm rounded-xl overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40">
                  <TableHead className="text-[11px] font-semibold text-slate-505 dark:text-slate-400 uppercase tracking-wider pl-5">Producto</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-505 dark:text-slate-400 uppercase tracking-wider">Días de alerta</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-505 dark:text-slate-400 uppercase tracking-wider hidden sm:table-cell">Frecuencia</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-505 dark:text-slate-400 uppercase tracking-wider hidden md:table-cell">Alerta al vencer</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-505 dark:text-slate-400 uppercase tracking-wider text-right pr-5">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow key={product.id} className="border-slate-50 dark:border-slate-800/50 hover:bg-slate-50/40 dark:hover:bg-slate-800/20">
                    <TableCell className="pl-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                          {product.imagen_url ? (
                            <img src={product.imagen_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <Package className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                          )}
                        </div>
                        <span className="font-medium text-sm text-slate-900 dark:text-slate-100">{product.nombre}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300">
                        <Clock className="h-3.5 w-3.5 text-amber-500" />
                        {product.alerta_dias_previos ?? 7} días
                      </div>
                    </TableCell>
                    <TableCell className="py-3 hidden sm:table-cell">
                      <Badge variant="secondary" className={`text-[10px] font-semibold ${freqColor(product.alerta_frecuencia)}`}>
                        {freqLabel(product.alerta_frecuencia)}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3 hidden md:table-cell">
                      {product.alerta_al_vencer ? (
                        <div className="flex items-center gap-1.5 text-green-700 dark:text-green-400 text-sm">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Sí
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 text-sm">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          No
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right pr-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleOpenDialog(product)}>
                          <Pencil className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteConfirmId(product.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-red-500 dark:text-red-450" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* ─── Create / Edit Dialog ─── */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) handleCloseDialog(); }}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-lg">
              {isEditing ? 'Editar Producto' : 'Nuevo Producto'}
            </DialogTitle>
            <DialogDescription>
              {isEditing
                ? 'Modifica la información y la configuración de alertas.'
                : 'Registra un nuevo producto y configura sus reglas de alerta.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm animate-in fade-in slide-in-from-top-1 duration-200">
                <AlertTriangle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-300">Error de validación</p>
                  <p className="text-xs text-red-400/90 mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {/* ── Información básica ── */}
            <div className="space-y-3">
              <p className="prod-section-divider text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Información
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="nombre" className="text-xs font-medium text-gray-600">
                  Nombre del producto <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="nombre"
                  name="nombre"
                  placeholder="Ej: Yogur de Fresa 200g"
                  value={currentProduct.nombre || ''}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="imagen_url" className="text-xs font-medium text-gray-600">
                  URL de imagen
                </Label>
                <Input
                  id="imagen_url"
                  name="imagen_url"
                  placeholder="https://ejemplo.com/imagen.jpg"
                  value={currentProduct.imagen_url || ''}
                  onChange={handleChange}
                />
                <p className="text-[11px] text-gray-400">Opcional. Enlace público a una imagen del producto.</p>
              </div>
            </div>

            {/* ── Configuración de alertas ── */}
            <div className="space-y-3">
              <p className="prod-section-divider text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <Bell className="h-3 w-3 mr-1 inline" />
                Configuración de alertas
              </p>

              {/* Días de alerta previa */}
              <div className="space-y-1.5">
                <Label htmlFor="alerta_dias_previos" className="text-xs font-medium text-gray-600">
                  Días de alerta previa
                </Label>
                <Input
                  id="alerta_dias_previos"
                  name="alerta_dias_previos"
                  type="number"
                  min="1"
                  max="365"
                  placeholder="7"
                  value={currentProduct.alerta_dias_previos ?? ''}
                  onChange={handleChange}
                />
                <p className="text-[11px] text-gray-400">
                  Cuántos días antes del vencimiento se activa la alerta. Por ejemplo, <strong>7</strong> significa que la
                  alerta se emitirá una semana antes de la caducidad.
                </p>
              </div>

              {/* Frecuencia de alerta */}
              <div className="space-y-1.5">
                <Label htmlFor="alerta_frecuencia" className="text-xs font-medium text-gray-600">
                  Frecuencia de notificación
                </Label>
                <Select
                  value={currentProduct.alerta_frecuencia || 'DIARIA'}
                  onValueChange={(value) => setCurrentProduct(prev => ({ ...prev, alerta_frecuencia: value as 'UNICA' | 'DIARIA' }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona frecuencia" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DIARIA">
                      <div className="flex items-center gap-2">
                        <Repeat className="h-3.5 w-3.5 text-blue-500" />
                        <div>
                          <span className="font-medium">Diaria</span>
                          <span className="text-xs text-gray-400 ml-2">— Notifica cada día hasta el vencimiento</span>
                        </div>
                      </div>
                    </SelectItem>
                    <SelectItem value="UNICA">
                      <div className="flex items-center gap-2">
                        <Bell className="h-3.5 w-3.5 text-violet-500" />
                        <div>
                          <span className="font-medium">Única</span>
                          <span className="text-xs text-gray-400 ml-2">— Solo la primera vez que entra en rango</span>
                        </div>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Alerta al vencer */}
              <div className="flex items-start gap-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-3">
                <Checkbox
                  id="alerta_al_vencer"
                  checked={currentProduct.alerta_al_vencer ?? true}
                  onCheckedChange={(checked) =>
                    setCurrentProduct(prev => ({ ...prev, alerta_al_vencer: !!checked }))
                  }
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <Label htmlFor="alerta_al_vencer" className="text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                    Notificar el día exacto de vencimiento
                  </Label>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                    Si se activa, el sistema enviará una alerta obligatoria el día exacto en que el lote
                    vence, sin importar la frecuencia seleccionada arriba.
                  </p>
                </div>
              </div>
            </div>

            {/* ── Footer ── */}
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={handleCloseDialog} disabled={isSaving}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Guardando…' : isEditing ? 'Guardar cambios' : 'Crear producto'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── Delete Confirmation Dialog ─── */}
      <Dialog open={deleteConfirmId !== null} onOpenChange={(open) => { if (!open) setDeleteConfirmId(null); }}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle className="text-lg flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-500" />
              Eliminar producto
            </DialogTitle>
            <DialogDescription>
              Esta acción es permanente. Se eliminará el producto del catálogo y no se podrá recuperar.
              Los lotes asociados podrían quedar sin referencia.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteConfirmId(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirmId !== null && handleDelete(deleteConfirmId)}
            >
              Sí, eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
    </PageTransition>
  );
};

export default ProductsPage;
