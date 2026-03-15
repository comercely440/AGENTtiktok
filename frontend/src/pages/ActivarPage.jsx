import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { toast } from "sonner";
import axios from "axios";
import { 
  Key, 
  Zap, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  HelpCircle, 
  ExternalLink,
  Sparkles,
  ArrowLeft,
  Clock
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ActivarPage = () => {
  const navigate = useNavigate();
  const { codigo: urlCodigo } = useParams();
  
  const [language, setLanguage] = useState("es");
  const [step, setStep] = useState(1); // 1: code, 2: api key, 3: success
  const [codigo, setCodigo] = useState(urlCodigo || "");
  const [apiKey, setApiKey] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [codigoValido, setCodigoValido] = useState(null);
  const [tierInfo, setTierInfo] = useState(null);
  const [expiraEn, setExpiraEn] = useState(null);

  const content = {
    es: {
      title: "Activar acceso",
      subtitle: "Ingresa tu código de 6 dígitos",
      codeLabel: "Código de acceso",
      codePlaceholder: "X7K9M2",
      verifyBtn: "Verificar código",
      apiKeyTitle: "Conecta tu Gemini API",
      apiKeyLabel: "API Key de Google Gemini",
      apiKeyPlaceholder: "AIzaSy...",
      detectBtn: "Detectar tier y activar",
      helpTitle: "¿Cómo obtener tu API Key?",
      helpSteps: [
        "Ve a Google AI Studio",
        "Inicia sesión con tu cuenta de Google",
        "Click en 'Get API Key' o 'Crear API Key'",
        "Copia la clave generada",
        "Pégala aquí"
      ],
      helpLink: "Ir a Google AI Studio",
      successTitle: "¡Cuenta activada!",
      enterChat: "Entrar al Agente",
      tiers: {
        pro: { name: "Pro", desc: "Acceso completo a todas las herramientas" },
        free_flash: { name: "Free", desc: "Optimizado para límites gratuitos" },
        limited: { name: "Limitado", desc: "Modo estrategia activado" }
      },
      errors: {
        invalid: "Código inválido o expirado",
        apiError: "Error al verificar API key"
      },
      validFor: "Válido por",
      back: "Volver"
    },
    en: {
      title: "Activate access",
      subtitle: "Enter your 6-digit code",
      codeLabel: "Access code",
      codePlaceholder: "X7K9M2",
      verifyBtn: "Verify code",
      apiKeyTitle: "Connect your Gemini API",
      apiKeyLabel: "Google Gemini API Key",
      apiKeyPlaceholder: "AIzaSy...",
      detectBtn: "Detect tier and activate",
      helpTitle: "How to get your API Key?",
      helpSteps: [
        "Go to Google AI Studio",
        "Sign in with your Google account",
        "Click 'Get API Key' or 'Create API Key'",
        "Copy the generated key",
        "Paste it here"
      ],
      helpLink: "Go to Google AI Studio",
      successTitle: "Account activated!",
      enterChat: "Enter Agent",
      tiers: {
        pro: { name: "Pro", desc: "Full access to all tools" },
        free_flash: { name: "Free", desc: "Optimized for free limits" },
        limited: { name: "Limited", desc: "Strategy mode activated" }
      },
      errors: {
        invalid: "Invalid or expired code",
        apiError: "Error verifying API key"
      },
      validFor: "Valid for",
      back: "Back"
    }
  };

  const t = content[language];

  // Auto-verify if code comes from URL
  useEffect(() => {
    if (urlCodigo && urlCodigo.length === 6) {
      handleVerifyCode(urlCodigo);
    }
  }, [urlCodigo]);

  const handleVerifyCode = async (codeToVerify = codigo) => {
    if (codeToVerify.length !== 6) {
      toast.error(language === "es" ? "El código debe tener 6 caracteres" : "Code must be 6 characters");
      return;
    }

    setIsVerifying(true);
    try {
      const response = await axios.post(`${API}/verificar-codigo`, {
        codigo: codeToVerify.toUpperCase()
      });

      if (response.data.valido) {
        setCodigoValido(true);
        setExpiraEn(response.data.expira_en);
        setStep(2);
        toast.success(language === "es" ? "Código válido" : "Valid code");
      } else {
        setCodigoValido(false);
        toast.error(response.data.error || t.errors.invalid);
      }
    } catch (error) {
      console.error("Error verifying code:", error);
      setCodigoValido(false);
      toast.error(t.errors.invalid);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleActivate = async () => {
    if (!apiKey.startsWith("AIza")) {
      toast.error(language === "es" ? "API key inválida. Debe empezar con 'AIza'" : "Invalid API key. Must start with 'AIza'");
      return;
    }

    setIsActivating(true);
    try {
      const response = await axios.post(`${API}/activar-cuenta`, {
        codigo: codigo.toUpperCase(),
        api_key: apiKey
      });

      if (response.data.success) {
        setTierInfo(response.data);
        setStep(3);
        // Save to localStorage
        localStorage.setItem("ttk_api_key", apiKey);
        localStorage.setItem("ttk_codigo", codigo.toUpperCase());
        localStorage.setItem("ttk_tier", response.data.tier);
        localStorage.setItem("ttk_expira", response.data.expira_en);
        toast.success(response.data.mensaje);
      } else {
        toast.error(response.data.error || t.errors.apiError);
      }
    } catch (error) {
      console.error("Error activating:", error);
      toast.error(t.errors.apiError);
    } finally {
      setIsActivating(false);
    }
  };

  const getTierBadgeClass = (tier) => {
    switch (tier) {
      case "pro": return "tier-pro";
      case "free_flash": return "tier-free";
      case "limited": return "tier-limited";
      default: return "tier-free";
    }
  };

  const getTierIcon = (tier) => {
    switch (tier) {
      case "pro": return <Zap className="w-4 h-4" />;
      case "free_flash": return <Sparkles className="w-4 h-4" />;
      case "limited": return <Clock className="w-4 h-4" />;
      default: return <Sparkles className="w-4 h-4" />;
    }
  };

  const formatTimeRemaining = (expiresAt) => {
    if (!expiresAt) return "24h";
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires - now;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      {/* Language Toggle */}
      <div className="absolute top-4 right-4 z-20">
        <div className="flex gap-2 bg-[#121212] rounded-full p-1 border border-[#27272A]">
          <button
            onClick={() => setLanguage("es")}
            className={`px-3 py-1 rounded-full text-sm transition-all ${
              language === "es" ? "bg-[#ff0050] text-white" : "text-[#A1A1AA] hover:text-white"
            }`}
            data-testid="lang-es-btn"
          >
            ES
          </button>
          <button
            onClick={() => setLanguage("en")}
            className={`px-3 py-1 rounded-full text-sm transition-all ${
              language === "en" ? "bg-[#00f2ea] text-black" : "text-[#A1A1AA] hover:text-white"
            }`}
            data-testid="lang-en-btn"
          >
            EN
          </button>
        </div>
      </div>

      {/* Back button */}
      <button
        onClick={() => navigate("/")}
        className="absolute top-4 left-4 flex items-center gap-2 text-[#A1A1AA] hover:text-white transition-colors"
        data-testid="back-btn"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="text-sm">{t.back}</span>
      </button>

      <Card className="w-full max-w-md bg-[#121212]/80 backdrop-blur-xl border-[#27272A] rounded-2xl p-8">
        {/* Step 1: Code Input */}
        {step === 1 && (
          <div className="space-y-6" data-testid="step-1-code">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 mb-4 rounded-2xl bg-gradient-to-br from-[#ff0050]/20 to-[#00f2ea]/20 border border-[#27272A]">
                <Key className="w-8 h-8 text-[#00f2ea]" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">{t.title}</h1>
              <p className="text-[#A1A1AA]">{t.subtitle}</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="codigo" className="text-white">{t.codeLabel}</Label>
                <Input
                  id="codigo"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.toUpperCase().slice(0, 6))}
                  placeholder={t.codePlaceholder}
                  className="code-input bg-[#0a0a0a] border-[#27272A] text-white h-14 focus:border-[#00f2ea] focus:ring-1 focus:ring-[#00f2ea]"
                  maxLength={6}
                  data-testid="code-input"
                />
              </div>

              <Button
                onClick={() => handleVerifyCode()}
                disabled={codigo.length !== 6 || isVerifying}
                className="w-full bg-gradient-to-r from-[#ff0050] to-[#00f2ea] text-white font-bold py-6 rounded-xl hover:opacity-90 transition-all disabled:opacity-50"
                data-testid="verify-btn"
              >
                {isVerifying ? (
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                ) : codigoValido === false ? (
                  <XCircle className="w-5 h-5 mr-2" />
                ) : codigoValido === true ? (
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                ) : null}
                {t.verifyBtn}
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: API Key Input */}
        {step === 2 && (
          <div className="space-y-6" data-testid="step-2-apikey">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 mb-4 rounded-2xl bg-gradient-to-br from-[#ff0050]/20 to-[#00f2ea]/20 border border-[#27272A]">
                <Zap className="w-8 h-8 text-[#ff0050]" />
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">{t.apiKeyTitle}</h1>
              <div className="flex items-center justify-center gap-2 text-[#A1A1AA] text-sm">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <span>{language === "es" ? "Código verificado" : "Code verified"}: <span className="font-mono text-[#00f2ea]">{codigo}</span></span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="apikey" className="text-white">{t.apiKeyLabel}</Label>
                  <Dialog>
                    <DialogTrigger asChild>
                      <button className="text-[#A1A1AA] hover:text-[#00f2ea] transition-colors" data-testid="help-btn">
                        <HelpCircle className="w-4 h-4" />
                      </button>
                    </DialogTrigger>
                    <DialogContent className="bg-[#121212] border-[#27272A] text-white">
                      <DialogHeader>
                        <DialogTitle>{t.helpTitle}</DialogTitle>
                      </DialogHeader>
                      <ol className="space-y-3 mt-4">
                        {t.helpSteps.map((step, i) => (
                          <li key={i} className="flex gap-3 text-sm">
                            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#ff0050]/20 text-[#ff0050] flex items-center justify-center text-xs font-bold">
                              {i + 1}
                            </span>
                            <span className="text-[#A1A1AA]">{step}</span>
                          </li>
                        ))}
                      </ol>
                      <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 flex items-center justify-center gap-2 text-[#00f2ea] hover:underline"
                      >
                        {t.helpLink}
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </DialogContent>
                  </Dialog>
                </div>
                <Input
                  id="apikey"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={t.apiKeyPlaceholder}
                  className="bg-[#0a0a0a] border-[#27272A] text-white h-12 focus:border-[#ff0050] focus:ring-1 focus:ring-[#ff0050]"
                  data-testid="apikey-input"
                />
              </div>

              <Button
                onClick={handleActivate}
                disabled={!apiKey.startsWith("AIza") || isActivating}
                className="w-full bg-gradient-to-r from-[#ff0050] to-[#00f2ea] text-white font-bold py-6 rounded-xl hover:opacity-90 transition-all disabled:opacity-50"
                data-testid="activate-btn"
              >
                {isActivating ? (
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                ) : (
                  <Zap className="w-5 h-5 mr-2" />
                )}
                {t.detectBtn}
              </Button>

              <button
                onClick={() => setStep(1)}
                className="w-full text-[#A1A1AA] hover:text-white text-sm transition-colors"
              >
                {t.back}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Success */}
        {step === 3 && tierInfo && (
          <div className="space-y-6 text-center" data-testid="step-3-success">
            <div className="inline-flex items-center justify-center w-20 h-20 mb-4 rounded-full bg-gradient-to-br from-[#ff0050] to-[#00f2ea] animate-pulse-glow">
              <CheckCircle2 className="w-10 h-10 text-white" />
            </div>
            
            <h1 className="text-2xl font-bold text-white">{t.successTitle}</h1>
            
            <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${getTierBadgeClass(tierInfo.tier)}`}>
              {getTierIcon(tierInfo.tier)}
              <span className="font-bold">{t.tiers[tierInfo.tier]?.name || tierInfo.tier}</span>
            </div>
            
            <p className="text-[#A1A1AA]">{t.tiers[tierInfo.tier]?.desc || tierInfo.mensaje}</p>

            <div className="flex items-center justify-center gap-2 text-sm text-[#52525B]">
              <Clock className="w-4 h-4" />
              <span>{t.validFor}: {formatTimeRemaining(expiraEn)}</span>
            </div>

            <Button
              onClick={() => navigate(`/chat?c=${codigo}`)}
              className="w-full bg-gradient-to-r from-[#ff0050] to-[#00f2ea] text-white font-bold py-6 rounded-xl hover:opacity-90 transition-all shadow-[0_0_30px_rgba(255,0,80,0.4)]"
              data-testid="enter-chat-btn"
            >
              {t.enterChat}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

export default ActivarPage;
