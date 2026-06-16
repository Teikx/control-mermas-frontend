
import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/axiosConfig';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PlusCircle, MoreHorizontal } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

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

const LotesPage: React.FC = () => {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [isLoteDialogOpen, setIsLoteDialogOpen] = useState(false);
  const [isMermaDialogOpen, setIsMermaDialogOpen] = useState(false);
  const [currentLote, setCurrentLote] = useState<Partial<Lote>>({ cantidad_inicial: 0, fecha_vencimiento: '' });
  const [selectedLoteId, setSelectedLoteId] = useState<number | null>(null);
  const [cantidadMerma, setCantidadMerma] = useState(0);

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
    try {
      await api.post('/lotes-inventario', currentLote);
      setIsLoteDialogOpen(false);
      setCurrentLote({ cantidad_inicial: 0, fecha_vencimiento: '' });
      fetchLotes();
    } catch (error) {
      console.error('Error creating lote:', error);
    }
  };

  const handleOpenMermaDialog = (loteId: number) => {
    setSelectedLoteId(loteId);
    setIsMermaDialogOpen(true);
  };

  const handleRegistrarMerma = async () => {
    if (!selectedLoteId) return;
    try {
      await api.post(`/lotes-inventario/${selectedLoteId}/registrar-merma`, { cantidad_mermada: cantidadMerma });
      setIsMermaDialogOpen(false);
      setCantidadMerma(0);
      setSelectedLoteId(null);
      fetchLotes();
    } catch (error) {
      console.error('Error registering merma:', error);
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

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-800">Inventario de Lotes</h1>
          <p className="text-sm text-gray-500">Administra los lotes de productos en tu inventario.</p>
        </div>
        <Button onClick={() => setIsLoteDialogOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Nuevo Lote
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lotes Actuales</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Cant. Inicial</TableHead>
                <TableHead>Cant. Actual</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lotes.map((lote) => (
                <TableRow key={lote.id}>
                  <TableCell className="font-medium">{lote.producto.nombre}</TableCell>
                  <TableCell>{lote.cantidad_inicial}</TableCell>
                  <TableCell>{lote.cantidad_actual}</TableCell>
                  <TableCell>{lote.fecha_vencimiento}</TableCell>
                  <TableCell>
                    <Badge variant={lote.estado === 'ACTIVO' ? 'destructive' : 'secondary'}>{lote.estado}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {lote.estado === 'ACTIVO' && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleOpenMermaDialog(lote.id)}>Registrar Merma</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleMarcarRevisado(lote.id)}>Marcar como Revisado</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modal de Crear Lote */}
      <Dialog open={isLoteDialogOpen} onOpenChange={setIsLoteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Registrar Nuevo Lote</DialogTitle>
            <DialogDescription>Añade un nuevo lote de producto al inventario.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateLote} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="producto_id">Producto</Label>
              <Select onValueChange={(value) => setCurrentLote({ ...currentLote, producto_id: Number(value) })} required>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un producto" />
                </SelectTrigger>
                <SelectContent>
                  {productos.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cantidad_inicial">Cantidad Inicial</Label>
              <Input id="cantidad_inicial" type="number" onChange={(e) => setCurrentLote({ ...currentLote, cantidad_inicial: Number(e.target.value) })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fecha_vencimiento">Fecha Vencimiento</Label>
              <Input id="fecha_vencimiento" type="date" onChange={(e) => setCurrentLote({ ...currentLote, fecha_vencimiento: e.target.value })} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsLoteDialogOpen(false)}>Cancelar</Button>
              <Button type="submit">Registrar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Merma */}
      <Dialog open={isMermaDialogOpen} onOpenChange={setIsMermaDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Registrar Merma</DialogTitle>
            <DialogDescription>Registra la cantidad de producto perdido.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cantidad_merma">Cantidad Mermada</Label>
              <Input id="cantidad_merma" type="number" value={cantidadMerma} onChange={(e) => setCantidadMerma(Number(e.target.value))} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsMermaDialogOpen(false)}>Cancelar</Button>
            <Button type="button" onClick={handleRegistrarMerma}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LotesPage;
