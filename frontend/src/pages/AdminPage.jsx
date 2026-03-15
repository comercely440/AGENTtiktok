import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { toast } from "sonner";
import axios from "axios";
import { 
  Lock, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  RefreshCw,
  Users,
  Key,
  Shield,
  Music2,
  LogOut
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminPage = () => {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pendientes, setPendientes] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState("pendientes"); // pendientes, verificados, falsos
  const [verifyingCode, setVerifyingCode] = useState(null);

  const storedPassword = localStorage.getItem("ttk_admin_password");

  useEffect(() => {
    if (storedPassword) {
      setPassword(storedPassword);
      setIsAuthenticated(true);
      fetchData(storedPassword);
    }
  }, []);

  const fetchData = async (pwd) => {
    setIsLoading(true);
    try {
      const [pendientesRes, statsRes] = await Promise.all([
        axios.get(`${API}/admin/pendientes`, {
          headers: { Authorization: `Bearer ${pwd}` }
        }),
        axios.get(`${API}/admin/stats`, {
          headers: { Authorization: `Bearer ${pwd}` }
        })
      ]);
      
      setPendientes(pendientesRes.data.pendientes || []);
      setStats(statsRes.data);
    } catch (error) {
      if (error.response?.status === 401) {
        setIsAuthenticated(false);
        localStorage.removeItem("ttk_admin_password");
        toast.error("Sesión expirada");
      } else {
        toast.error("Error al cargar datos");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!password) return;
    
    setIsLoading(true);
    try {
      await axios.get(`${API}/admin/pendientes`, {
        headers: { Authorization: `Bearer ${password}` }
      });
      
      localStorage.setItem("ttk_admin_password", password);
      setIsAuthenticated(true);
      fetchData(password);
      toast.success("Acceso autorizado");
    } catch (error) {
      toast.error("Contraseña incorrecta");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async (codigo, esValido) => {
    setVerifyingCode(codigo);
    try {
      await axios.post(
        `${API}/admin/verificar`,
        { codigo, es_valido: esValido },
        { headers: { Authorization: `Bearer ${password}` } }
      );
      
      toast.success(esValido ? "Comentario verificado" : "Cuenta suspendida");
      fetchData(password);
    } catch (error) {
      toast.error("Error al verificar");
    } finally {
      setVerifyingCode(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("ttk_admin_password");
    setIsAuthenticated(false);
    setPassword("");
    setPendientes([]);
    setStats(null);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const filteredPendientes = pendientes.filter(p => {
    if (filter === "pendientes") return !p.verificado;
    if (filter === "verificados") return p.verificado && p.es_valido;
    if (filter === "falsos") return p.verificado && !p.es_valido;
    return true;
  });

  // Login screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <Card className="w-full max-w-sm bg-[#121212]/80 backdrop-blur-xl border-[#27272A] rounded-2xl p-8">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 mb-4 rounded-2xl bg-gradient-to-br from-[#ff0050]/20 to-[#00f2ea]/20 border border-[#27272A]">
              <Lock className="w-8 h-8 text-[#ff0050]" />
            </div>
            <h1 className="text-2xl font-bold text-white">Panel Admin</h1>
            <p className="text-[#A1A1AA] text-sm mt-2">AGENTE TTK</p>
          </div>

          <div className="space-y-4">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              placeholder="Contraseña"
              className="bg-[#0a0a0a] border-[#27272A] text-white h-12"
              data-testid="admin-password-input"
            />
            <Button
              onClick={handleLogin}
              disabled={!password || isLoading}
              className="w-full bg-gradient-to-r from-[#ff0050] to-[#00f2ea] text-white font-bold py-6 rounded-xl"
              data-testid="admin-login-btn"
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Acceder"}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Admin dashboard
  return (
    <div className="min-h-screen bg-[#0a0a0a]" data-testid="admin-dashboard">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-heavy px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#ff0050] to-[#00f2ea] flex items-center justify-center">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-white text-lg">Panel Admin</h1>
            <p className="text-xs text-[#A1A1AA]">AGENTE TTK</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Button
            onClick={() => fetchData(password)}
            variant="outline"
            size="sm"
            className="border-[#27272A] text-white hover:bg-[#1A1A1A]"
            data-testid="refresh-btn"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Actualizar
          </Button>
          <button
            onClick={handleLogout}
            className="text-[#A1A1AA] hover:text-white transition-colors p-2"
            data-testid="admin-logout-btn"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="p-4 md:p-6 max-w-6xl mx-auto">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <Card className="bg-[#121212] border-[#27272A] p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#ff0050]/20 flex items-center justify-center">
                  <Users className="w-5 h-5 text-[#ff0050]" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats.total_usuarios}</p>
                  <p className="text-xs text-[#A1A1AA]">Usuarios totales</p>
                </div>
              </div>
            </Card>
            
            <Card className="bg-[#121212] border-[#27272A] p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#00f2ea]/20 flex items-center justify-center">
                  <Key className="w-5 h-5 text-[#00f2ea]" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats.codigos_hoy}</p>
                  <p className="text-xs text-[#A1A1AA]">Códigos hoy</p>
                </div>
              </div>
            </Card>
            
            <Card className="bg-[#121212] border-[#27272A] p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats.verificados}</p>
                  <p className="text-xs text-[#A1A1AA]">Verificados</p>
                </div>
              </div>
            </Card>
            
            <Card className="bg-[#121212] border-[#27272A] p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{stats.falsos}</p>
                  <p className="text-xs text-[#A1A1AA]">Falsos</p>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
          {[
            { id: "pendientes", label: "Pendientes", color: "#FACC15" },
            { id: "verificados", label: "Verificados", color: "#22C55E" },
            { id: "falsos", label: "Falsos", color: "#EF4444" }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                filter === tab.id
                  ? "text-black"
                  : "bg-[#1A1A1A] text-[#A1A1AA] hover:text-white border border-[#27272A]"
              }`}
              style={filter === tab.id ? { backgroundColor: tab.color } : {}}
              data-testid={`filter-${tab.id}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Table */}
        <Card className="bg-[#121212] border-[#27272A] rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-[#27272A] hover:bg-transparent">
                <TableHead className="text-[#A1A1AA]">Código</TableHead>
                <TableHead className="text-[#A1A1AA]">Usuario</TableHead>
                <TableHead className="text-[#A1A1AA] hidden md:table-cell">Comentario TikTok</TableHead>
                <TableHead className="text-[#A1A1AA]">Fecha</TableHead>
                <TableHead className="text-[#A1A1AA] text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPendientes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-[#52525B] py-8">
                    No hay códigos {filter}
                  </TableCell>
                </TableRow>
              ) : (
                filteredPendientes.map((item) => (
                  <TableRow key={item.codigo} className="border-[#27272A]">
                    <TableCell className="font-mono text-[#00f2ea]">{item.codigo}</TableCell>
                    <TableCell className="text-white">@{item.telegram_username}</TableCell>
                    <TableCell className="text-[#A1A1AA] max-w-[200px] truncate hidden md:table-cell">
                      {item.comentario_tiktok}
                    </TableCell>
                    <TableCell className="text-[#52525B] text-sm">
                      {formatDate(item.fecha_creacion)}
                    </TableCell>
                    <TableCell className="text-right">
                      {!item.verificado ? (
                        <div className="flex gap-2 justify-end">
                          <Button
                            onClick={() => handleVerify(item.codigo, true)}
                            disabled={verifyingCode === item.codigo}
                            size="sm"
                            className="bg-green-500/20 text-green-500 hover:bg-green-500/30 border-0"
                            data-testid={`verify-btn-${item.codigo}`}
                          >
                            {verifyingCode === item.codigo ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4" />
                            )}
                          </Button>
                          <Button
                            onClick={() => handleVerify(item.codigo, false)}
                            disabled={verifyingCode === item.codigo}
                            size="sm"
                            className="bg-red-500/20 text-red-500 hover:bg-red-500/30 border-0"
                            data-testid={`reject-btn-${item.codigo}`}
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <span className={`text-xs px-3 py-1 rounded-full ${
                          item.es_valido 
                            ? "bg-green-500/20 text-green-500" 
                            : "bg-red-500/20 text-red-500"
                        }`}>
                          {item.es_valido ? "Verificado" : "Falso"}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </div>
  );
};

export default AdminPage;
