import React, { useState, startTransition } from 'react';
import { useNavigate } from 'react-router-dom';
import { addTransitionType } from 'react';
import api from '../../api/axiosConfig';
import { useAuth } from '../../context/AuthContext';
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Lock, Mail, Loader2, Eye, EyeOff, AlertCircle, Brain, Sparkles } from 'lucide-react';
import { PageTransition } from '../../components/transitions/PageTransition';

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // Client-side validations
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Por favor, ingresa un correo electrónico válido (ejemplo: usuario@empresa.com).');
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      setIsLoading(false);
      return;
    }

    try {
      const response = await api.post('/auth/login', { email, password });
      login(response.data.accessToken);
      startTransition(() => {
        addTransitionType('login-transition');
        navigate('/dashboard');
      });
    } catch (err: any) {
      console.error('Error logging in:', err);
      setError(
        err.response?.data?.message || 
        'Credenciales incorrectas o error de conexión. Por favor intente de nuevo.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PageTransition>
    <div className="min-h-screen w-full flex bg-slate-950 overflow-hidden font-sans">
      
      {/* ─── Left Panel: Decorative & Brand Presentation (Desktop only) ─── */}
      <div className="hidden md:flex md:w-1/2 lg:w-3/5 bg-slate-950 relative flex-col justify-between p-12 overflow-hidden border-r border-slate-900">
        
        {/* Animated Mesh Gradients (Blue/Sky Theme) */}
        <div 
          className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-blue-600 rounded-full blur-[140px] opacity-25 animate-pulse" 
          style={{ animationDuration: '8s' }} 
        />
        <div 
          className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-sky-600 rounded-full blur-[140px] opacity-15 animate-pulse" 
          style={{ animationDuration: '12s' }} 
        />

        {/* Logo / Brand Header */}
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-sky-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Brain className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight text-white bg-gradient-to-r from-blue-200 to-sky-200 bg-clip-text text-transparent">
            Teikx Control
          </span>
        </div>

        {/* Brand Core Message */}
        <div className="relative z-10 my-auto max-w-lg space-y-8">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-blue-300 bg-blue-500/10 border border-blue-500/20 rounded-full">
              <Sparkles className="h-3 w-3" />
              Módulo de IA Activo
            </span>
            <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Toma el control inteligente de tus <span className="bg-gradient-to-r from-blue-400 via-sky-400 to-cyan-400 bg-clip-text text-transparent">mermas</span>.
            </h1>
            <p className="text-base text-slate-400 leading-relaxed">
              Analiza el vencimiento de lotes, gestiona mermas operativas y recibe recomendaciones de inventario automatizadas e inteligentes.
            </p>
          </div>

          {/* Interactive Metric Showcase Card */}
          <div className="bg-slate-900/40 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
              <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">Estado del Sistema</span>
              <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Operativo
              </span>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-1">
                <span className="text-xs text-slate-500 block">Salud de Inventario</span>
                <span className="text-xl font-bold text-slate-200 block">94%</span>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-slate-500 block">Análisis de IA</span>
                <span className="text-xl font-bold text-slate-200 block">Optimizado</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="relative z-10 text-xs text-slate-500">
          &copy; 2026 Teikx Control. Todos los derechos reservados.
        </div>
      </div>

      {/* ─── Right Panel: Login Form ─── */}
      <div className="w-full md:w-1/2 lg:w-2/5 flex items-center justify-center p-8 md:p-12 lg:p-16 bg-slate-950 relative overflow-hidden">
        
        {/* Glow effects for mobile */}
        <div className="md:hidden absolute top-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-600 rounded-full blur-[100px] opacity-20" />
        <div className="md:hidden absolute bottom-[-10%] left-[-10%] w-[60%] h-[60%] bg-sky-600 rounded-full blur-[100px] opacity-10" />

        <div className="w-full max-w-md space-y-8 relative z-10">
          
          {/* Logo header (centered on mobile, left on desktop) */}
          <div className="text-center md:text-left space-y-3">
            <div className="md:hidden mx-auto w-12 h-12 bg-gradient-to-tr from-blue-500 to-sky-500 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-500/30">
              <Brain className="text-white w-6 h-6" />
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white">
              Ingresar al portal
            </h2>
            <p className="text-sm text-slate-400">
              Ingresa tus credenciales para acceder al sistema
            </p>
          </div>

          {/* Styled Error Alert */}
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm animate-in fade-in slide-in-from-top-1 duration-200">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
              <div>
                <p className="font-semibold text-red-300">Error de autenticación</p>
                <p className="text-xs text-red-400/90 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-5">
              
              {/* Email field */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Correo Electrónico
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500" />
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="correo@empresa.com" 
                    className="pl-11 h-11 bg-slate-900/50 border-slate-800 text-white placeholder-slate-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all rounded-xl"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required 
                    disabled={isLoading}
                  />
                </div>
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Contraseña
                  </Label>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500" />
                  <Input 
                    id="password" 
                    type={showPassword ? "text" : "password"} 
                    placeholder="••••••••"
                    className="pl-11 pr-11 h-11 bg-slate-900/50 border-slate-800 text-white placeholder-slate-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all rounded-xl"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required 
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4.5 w-4.5" />
                    ) : (
                      <Eye className="h-4.5 w-4.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Login button */}
            <Button 
              className="w-full bg-gradient-to-r from-blue-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 h-11 text-white font-semibold rounded-xl shadow-lg shadow-blue-950/50 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99]" 
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Iniciando sesión...
                </>
              ) : (
                'Entrar al sistema'
              )}
            </Button>
          </form>

          {/* Footer copy (mobile only) */}
          <div className="md:hidden text-center text-xs text-slate-600 pt-6">
            &copy; 2026 Teikx Control. Todos los derechos reservados.
          </div>

        </div>
      </div>

    </div>
    </PageTransition>
  );
};

export default LoginPage;
