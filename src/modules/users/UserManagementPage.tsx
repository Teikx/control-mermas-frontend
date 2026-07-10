import React, { useState, useEffect, useCallback } from 'react';
import { PageTransition } from '../../components/transitions/PageTransition';
import api from '../../api/axiosConfig';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { UserPlus, User, Mail, Trash2, RefreshCw, AlertCircle } from 'lucide-react';

interface Usuario {
  id: number;
  nombre: string;
  email: string;
}

const UserManagementPage: React.FC = () => {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Clear inputs and error on modal close
  useEffect(() => {
    if (!isModalOpen) {
      setNombre('');
      setEmail('');
      setPassword('');
      setError(null);
    }
  }, [isModalOpen]);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/usuarios');
      setUsuarios(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validations
    if (nombre.trim().length < 3) {
      setError('El nombre completo debe tener al menos 3 caracteres.');
      return;
    }

    const nameRegex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
    if (!nameRegex.test(nombre.trim())) {
      setError('El nombre completo solo debe contener letras y espacios.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Por favor, ingresa un correo electrónico válido (ejemplo: usuario@ejemplo.com).');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña provisional debe tener al menos 6 caracteres.');
      return;
    }

    try {
      await api.post('/usuarios', { nombre, email, password });
      setNombre('');
      setEmail('');
      setPassword('');
      setIsModalOpen(false);
      fetchUsers();
    } catch (error) {
      console.error('Error creating user:', error);
      setError('Error al crear el usuario. Es posible que el correo ya esté registrado.');
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este usuario?')) {
      try {
        await api.delete(`/usuarios/${id}`);
        fetchUsers();
      } catch (error) {
        console.error('Error deleting user:', error);
        alert('Error al eliminar el usuario');
      }
    }
  };

  return (
    <PageTransition>
    <div className="p-4 sm:p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Gestión de Usuarios</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Administra el acceso de los encargados al sistema.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button variant="outline" size="sm" onClick={fetchUsers} disabled={isLoading} className="w-full sm:w-auto">
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>

          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-100/10 w-full sm:w-auto">
                <UserPlus className="mr-2 h-4 w-4" />
                Nuevo Usuario
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Añadir Usuario</DialogTitle>
                <p className="text-sm text-slate-500">
                  Ingresa los datos del nuevo encargado para su acceso al sistema.
                </p>
              </DialogHeader>
               <form onSubmit={handleCreateUser} className="space-y-4 py-4">
                {error && (
                  <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm animate-in fade-in slide-in-from-top-1 duration-200">
                    <AlertCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-300">Error de validación</p>
                      <p className="text-xs text-red-400/90 mt-0.5">{error}</p>
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre Completo</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <Input 
                      id="nombre" 
                      placeholder="Ej: Juan Pérez" 
                      className="pl-9"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Correo Electrónico</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="usuario@ejemplo.com" 
                      className="pl-9"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña Provisional</Label>
                  <Input 
                    id="password" 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required 
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">
                    Crear Cuenta
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="border-slate-100 dark:border-slate-800 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-800 dark:text-slate-200">Lista de Encargados</CardTitle>
          <CardDescription>
            Mostrando todos los usuarios con acceso al panel de control de mermas.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 sm:p-6">
          {usuarios.length === 0 ? (
            <div className="text-center py-10 text-slate-500">
              No hay usuarios registrados.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 dark:bg-slate-900/40 hover:bg-transparent border-slate-100 dark:border-slate-800">
                  <TableHead className="w-[100px] hidden sm:table-cell">ID</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usuarios.map((user) => (
                  <TableRow key={user.id} className="border-slate-50 dark:border-slate-800/50 hover:bg-slate-50/20 dark:hover:bg-slate-850/20">
                    <TableCell className="font-mono text-xs text-slate-400 dark:text-slate-500 hidden sm:table-cell">#{user.id}</TableCell>
                    <TableCell className="font-medium text-slate-700 dark:text-slate-200">{user.nombre}</TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm">{user.email}</TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400"
                        onClick={() => handleDeleteUser(user.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
    </PageTransition>
  );
};

export default UserManagementPage;
