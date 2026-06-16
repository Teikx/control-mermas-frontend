
import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/axiosConfig';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw, TrendingUp, Package, AlertTriangle, BarChart, LineChart } from 'lucide-react';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart as RechartsBarChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, LineChart as RechartsLineChart } from 'recharts';
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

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

type Range = "3m" | "6m" | "1y" | "all";

const DashboardPage: React.FC = () => {
  const [lotesEnRiesgo, setLotesEnRiesgo] = useState<LoteEnRiesgo[]>([]);
  const [totalMermas, setTotalMermas] = useState(0);
  const [topProductos, setTopProductos] = useState<ProductoMerma[]>([]);
  const [evolucionMermas, setEvolucionMermas] = useState<EvolucionMerma[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [range, setRange] = useState<Range>("6m");

  const fetchDashboardData = useCallback(async (currentRange: Range) => {
    setIsLoading(true);
    try {
      const [riesgoRes, mermasRes, topRes, evolucionRes] = await Promise.all([
        api.get('/dashboard/lotes-en-riesgo'),
        api.get('/dashboard/mermas-del-mes'),
        api.get('/dashboard/top-productos-merma'),
        api.get(`/dashboard/evolucion-mermas?rango=${currentRange}`)
      ]);
      setLotesEnRiesgo(riesgoRes.data);
      setTotalMermas(mermasRes.data.total_mermas_mes_actual);
      setTopProductos(topRes.data);
      setEvolucionMermas(evolucionRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData(range);
  }, [fetchDashboardData, range]);

  const topProductosData = topProductos.map(p => ({
    name: p.nombre,
    total: parseInt(p.total_mermado, 10)
  }));

  const evolucionMermasData = evolucionMermas.map(e => ({
    month: e.mes.substring(0, 3),
    mermas: e.cantidad,
  }));
  
  const handleRangeChange = (newRange: Range | null) => {
    if (newRange) {
      setRange(newRange);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-28" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 bg-gray-50/50 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-2">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-gray-800">Dashboard de Control</h1>
          <p className="text-sm text-gray-500">Resumen de la operación y estado de inventario.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => fetchDashboardData(range)} className="self-start md:self-center">
          <RefreshCw className="mr-2 h-4 w-4" />
          Actualizar
        </Button>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Mermas este mes</CardTitle>
            <TrendingUp className="h-5 w-5 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-800">{totalMermas}</div>
            <p className="text-xs text-gray-500">unidades perdidas</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Lotes Próximos a Vencer</CardTitle>
            <Package className="h-5 w-5 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-800">{lotesEnRiesgo.length}</div>
            <p className="text-xs text-gray-500">lotes con fecha cercana</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm hover:shadow-md transition-shadow">
           <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Lotes en Riesgo</CardTitle>
            <AlertTriangle className="h-5 w-5 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-800">{lotesEnRiesgo.length}</div>
             <p className="text-xs text-gray-500">lotes en los próximos 7 días</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-3 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5 text-blue-500"/>
              Top 5 Productos con Más Merma
            </CardTitle>
            <CardDescription>Productos con la mayor cantidad de unidades mermadas este mes.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{}} >
              <ResponsiveContainer width="100%" height={300}>
                <RechartsBarChart data={topProductosData} margin={{ top: 20, right: 20, bottom: 5, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} angle={-10} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <ChartTooltip
                    cursor={{ fill: 'rgba(239, 246, 255, 0.5)' }}
                    content={<ChartTooltipContent />}
                  />
                  <Bar dataKey="total" fill="hsl(221.2 83.2% 53.3%)" radius={[4, 4, 0, 0]} />
                </RechartsBarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <LineChart className="h-5 w-5 text-green-500"/>
                Evolución de Mermas
              </CardTitle>
              <CardDescription>Cantidad de mermas en el tiempo.</CardDescription>
            </div>
            <ToggleGroup type="single" value={range} onValueChange={handleRangeChange} size="sm" variant="outline">
              <ToggleGroupItem value="3m">3m</ToggleGroupItem>
              <ToggleGroupItem value="6m">6m</ToggleGroupItem>
              <ToggleGroupItem value="1y">1a</ToggleGroupItem>
              <ToggleGroupItem value="all">Todo</ToggleGroupItem>
            </ToggleGroup>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{}} >
              <ResponsiveContainer width="100%" height={300}>
                <RechartsLineChart data={evolucionMermasData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false}/>
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent hideLabel />}
                  />
                  <Line type="monotone" dataKey="mermas" stroke="hsl(142.1 76.2% 36.3%)" strokeWidth={2} dot={{ r: 4, fill: "hsl(142.1 76.2% 36.3%)" }} activeDot={{ r: 6 }}/>
                </RechartsLineChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Lotes en Riesgo (Próximos 7 días)</CardTitle>
           <CardDescription>Estos lotes están a punto de vencer y requieren atención inmediata.</CardDescription>
        </CardHeader>
        <CardContent>
          {lotesEnRiesgo.length === 0 ? <p className="text-sm text-slate-500">¡Buen trabajo! No hay lotes en riesgo.</p> : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent bg-gray-50">
                  <TableHead>Producto</TableHead>
                  <TableHead>Vencimiento</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lotesEnRiesgo.map(lote => (
                  <TableRow key={lote.id} className="hover:bg-gray-50/50">
                    <TableCell className="font-medium text-gray-800">{lote.producto.nombre}</TableCell>
                    <TableCell className="text-gray-600">{lote.fecha_vencimiento}</TableCell>
                    <TableCell className="text-right font-mono text-gray-800">{lote.cantidad_actual}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
        <CardFooter className="text-xs text-gray-500 pt-4">
            Se consideran en riesgo los lotes que vencen en 7 días o menos.
        </CardFooter>
      </Card>
    </div>
  );
};

export default DashboardPage;
