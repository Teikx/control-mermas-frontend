
import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/axiosConfig';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { PlusCircle, MoreHorizontal } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface Producto {
  id: number;
  nombre: string;
  imagen_url?: string;
  alerta_dias_previos?: number;
  alerta_frecuencia?: 'UNICA' | 'DIARIA';
  alerta_al_vencer?: boolean;
}

const initialProductState: Partial<Producto> = {
  nombre: '',
  imagen_url: '',
  alerta_dias_previos: 7,
  alerta_frecuencia: 'DIARIA',
  alerta_al_vencer: true,
};

const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Producto[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<Partial<Producto>>(initialProductState);
  const [isEditing, setIsEditing] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      const response = await api.get('/productos');
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleOpenDialog = (product?: Producto) => {
    if (product) {
      setCurrentProduct(product);
      setIsEditing(true);
    } else {
      setCurrentProduct(initialProductState);
      setIsEditing(false);
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setCurrentProduct(initialProductState);
    setIsEditing(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setCurrentProduct(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSelectChange = (name: keyof Producto, value: string) => {
    setCurrentProduct(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...currentProduct,
        alerta_dias_previos: Number(currentProduct.alerta_dias_previos)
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
      alert('Error al guardar el producto');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este producto?')) {
      try {
        await api.delete(`/productos/${id}`);
        fetchProducts();
      } catch (error) {
        console.error('Error deleting product:', error);
        alert('Error al eliminar el producto');
      }
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-800">Catálogo de Productos</h1>
          <p className="text-sm text-gray-500">Administra los productos de tu inventario.</p>
        </div>
        <Button onClick={() => handleOpenDialog()}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Nuevo Producto
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {products.map((product) => (
          <Card key={product.id} className="flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="truncate">{product.nombre}</span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleOpenDialog(product)}>Editar</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleDelete(product.id)} className="text-red-600">Eliminar</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-grow">
              <div className="aspect-video bg-gray-100 rounded-md mb-4 flex items-center justify-center">
                {product.imagen_url ? (
                  <img src={product.imagen_url} alt={product.nombre} className="h-full w-full object-cover rounded-md" />
                ) : (
                  <span className="text-gray-400 text-sm">Sin imagen</span>
                )}
              </div>
              <div className="space-y-2 text-sm text-gray-600">
                <p>Alerta: <Badge variant="secondary">{product.alerta_dias_previos} días antes</Badge></p>
                <p>Frecuencia: <Badge variant="secondary">{product.alerta_frecuencia}</Badge></p>
              </div>
            </CardContent>
            <CardFooter>
              {product.alerta_al_vencer && <Badge variant="destructive">Alerta al vencer</Badge>}
            </CardFooter>
          </Card>
        ))}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar Producto' : 'Crear Producto'}</DialogTitle>
            <DialogDescription>
              {isEditing ? 'Actualiza los detalles del producto.' : 'Añade un nuevo producto al catálogo.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nombre">Nombre</Label>
              <Input id="nombre" name="nombre" value={currentProduct.nombre || ''} onChange={handleChange} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="imagen_url">URL Imagen</Label>
              <Input id="imagen_url" name="imagen_url" value={currentProduct.imagen_url || ''} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="alerta_dias_previos">Días de Alerta</Label>
              <Input id="alerta_dias_previos" name="alerta_dias_previos" type="number" value={currentProduct.alerta_dias_previos || 0} onChange={handleChange} min="1" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="alerta_frecuencia">Frecuencia</Label>
              <Select onValueChange={(value) => handleSelectChange('alerta_frecuencia', value)} value={currentProduct.alerta_frecuencia}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona una frecuencia" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DIARIA">Diaria</SelectItem>
                  <SelectItem value="UNICA">Única</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="alerta_al_vencer" name="alerta_al_vencer" checked={currentProduct.alerta_al_vencer || false} onCheckedChange={(checked) => setCurrentProduct(prev => ({ ...prev, alerta_al_vencer: !!checked }))} />
              <Label htmlFor="alerta_al_vencer">Notificar al vencer</Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseDialog}>Cancelar</Button>
              <Button type="submit">{isEditing ? 'Guardar Cambios' : 'Crear Producto'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductsPage;
