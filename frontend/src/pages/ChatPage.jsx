import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import axios from "axios";
import { 
  Send, 
  Bot, 
  User, 
  Loader2, 
  Clock, 
  Zap, 
  Sparkles, 
  LogOut,
  Music2,
  AlertCircle
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ChatPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const messagesEndRef = useRef(null);
  
  const [codigo, setCodigo] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [tier, setTier] = useState("free_flash");
  const [expiraEn, setExpiraEn] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState("");
  
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [language, setLanguage] = useState("es");

  const content = {
    es: {
      placeholder: "¿Qué quieres crear hoy?...",
      expired: "Tu sesión ha expirado",
      expiredDesc: "Comenta en TikTok y solicita nuevo código en Telegram",
      newCode: "Obtener nuevo código",
      welcome: "¡Hola! Soy tu estratega de TikTok. Dime qué quieres crear y te ayudaré a viralizarlo.",
      logout: "Salir",
      validUntil: "Válido hasta"
    },
    en: {
      placeholder: "What do you want to create today?...",
      expired: "Your session has expired",
      expiredDesc: "Comment on TikTok and request a new code on Telegram",
      newCode: "Get new code",
      welcome: "Hi! I'm your TikTok strategist. Tell me what you want to create and I'll help you go viral.",
      logout: "Logout",
      validUntil: "Valid until"
    }
  };

  const t = content[language];

  // Initialize from localStorage or URL
  useEffect(() => {
    const urlCodigo = searchParams.get("c");
    const storedCodigo = localStorage.getItem("ttk_codigo");
    const storedApiKey = localStorage.getItem("ttk_api_key");
    const storedTier = localStorage.getItem("ttk_tier");
    const storedExpira = localStorage.getItem("ttk_expira");

    const finalCodigo = urlCodigo || storedCodigo;
    
    if (!finalCodigo || !storedApiKey) {
      navigate("/activar");
      return;
    }

    setCodigo(finalCodigo);
    setApiKey(storedApiKey);
    setTier(storedTier || "free_flash");
    setExpiraEn(storedExpira);

    // Add welcome message
    setMessages([
      {
        rol: "agente",
        contenido: t.welcome,
        timestamp: new Date().toISOString()
      }
    ]);
  }, [navigate, searchParams]);

  // Update countdown timer
  useEffect(() => {
    if (!expiraEn) return;

    const updateTimer = () => {
      const now = new Date();
      const expires = new Date(expiraEn);
      const diff = expires - now;

      if (diff <= 0) {
        setIsExpired(true);
        setTimeRemaining("00:00:00");
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      
      setTimeRemaining(
        `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
      );
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [expiraEn]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading || isExpired) return;

    const userMessage = {
      rol: "usuario",
      contenido: inputValue.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);

    try {
      const response = await axios.post(`${API}/chat`, {
        mensaje: userMessage.contenido,
        codigo: codigo,
        api_key: apiKey,
        historial: messages.slice(-10)
      });

      if (response.data.error) {
        if (response.data.tier === "expired") {
          setIsExpired(true);
          toast.error(t.expired);
        } else {
          toast.error(response.data.error);
        }
        return;
      }

      const botMessage = {
        rol: "agente",
        contenido: response.data.respuesta,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, botMessage]);
      setTier(response.data.tier);
    } catch (error) {
      console.error("Chat error:", error);
      toast.error(language === "es" ? "Error al enviar mensaje" : "Error sending message");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("ttk_api_key");
    localStorage.removeItem("ttk_codigo");
    localStorage.removeItem("ttk_tier");
    localStorage.removeItem("ttk_expira");
    navigate("/");
  };

  const getTierBadge = () => {
    switch (tier) {
      case "pro":
        return (
          <div className="tier-badge tier-pro">
            <Zap className="w-3 h-3" />
            Pro
          </div>
        );
      case "free_flash":
        return (
          <div className="tier-badge tier-free">
            <Sparkles className="w-3 h-3" />
            Free
          </div>
        );
      case "limited":
        return (
          <div className="tier-badge tier-limited">
            <Clock className="w-3 h-3" />
            Limited
          </div>
        );
      default:
        return null;
    }
  };

  // Expired state
  if (isExpired) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="inline-flex items-center justify-center w-20 h-20 mb-6 rounded-full bg-[#ff0050]/20 border border-[#ff0050]/30">
            <AlertCircle className="w-10 h-10 text-[#ff0050]" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">{t.expired}</h1>
          <p className="text-[#A1A1AA] mb-6">{t.expiredDesc}</p>
          <Button
            onClick={() => navigate("/activar")}
            className="bg-gradient-to-r from-[#ff0050] to-[#00f2ea] text-white font-bold px-8 py-6 rounded-full"
            data-testid="new-code-btn"
          >
            {t.newCode}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col" data-testid="chat-page">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-heavy px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#ff0050] to-[#00f2ea] flex items-center justify-center">
            <Music2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-white text-lg">AGENTE TTK</h1>
            <div className="flex items-center gap-2">
              {getTierBadge()}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Language toggle */}
          <div className="hidden sm:flex gap-1 bg-[#1A1A1A] rounded-full p-0.5 border border-[#27272A]">
            <button
              onClick={() => setLanguage("es")}
              className={`px-2 py-0.5 rounded-full text-xs transition-all ${
                language === "es" ? "bg-[#ff0050] text-white" : "text-[#A1A1AA]"
              }`}
            >
              ES
            </button>
            <button
              onClick={() => setLanguage("en")}
              className={`px-2 py-0.5 rounded-full text-xs transition-all ${
                language === "en" ? "bg-[#00f2ea] text-black" : "text-[#A1A1AA]"
              }`}
            >
              EN
            </button>
          </div>
          
          {/* Countdown */}
          <div className="countdown flex items-center gap-1.5 bg-[#1A1A1A] px-3 py-1.5 rounded-full border border-[#27272A]">
            <Clock className="w-3.5 h-3.5 text-[#A1A1AA]" />
            <span className="font-mono text-sm">{timeRemaining}</span>
          </div>
          
          {/* Logout */}
          <button
            onClick={handleLogout}
            className="text-[#A1A1AA] hover:text-white transition-colors p-2"
            title={t.logout}
            data-testid="logout-btn"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4" data-testid="chat-messages">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex ${msg.rol === "usuario" ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-2 duration-300`}
          >
            <div className={`flex items-start gap-3 max-w-[85%] ${msg.rol === "usuario" ? "flex-row-reverse" : ""}`}>
              {/* Avatar */}
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                msg.rol === "usuario" 
                  ? "bg-[#ff0050]" 
                  : "bg-gradient-to-br from-[#ff0050] to-[#00f2ea]"
              }`}>
                {msg.rol === "usuario" ? (
                  <User className="w-4 h-4 text-white" />
                ) : (
                  <Bot className="w-4 h-4 text-white" />
                )}
              </div>
              
              {/* Message */}
              <div className={`${
                msg.rol === "usuario" 
                  ? "chat-bubble-user" 
                  : "chat-bubble-bot"
              } px-4 py-3`}>
                <p className="text-white text-sm whitespace-pre-wrap">{msg.contenido}</p>
              </div>
            </div>
          </div>
        ))}
        
        {/* Typing indicator */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-[#ff0050] to-[#00f2ea] flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="chat-bubble-bot px-4 py-3">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="chat-input-area">
        <div className="max-w-4xl mx-auto flex items-end gap-3">
          <div className="flex-1 bg-[#121212] rounded-2xl border border-[#27272A] focus-within:border-[#ff0050] transition-colors">
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder={t.placeholder}
              className="w-full bg-transparent text-white placeholder-[#52525B] px-4 py-3 outline-none resize-none text-sm min-h-[48px] max-h-[150px]"
              rows={1}
              disabled={isLoading}
              data-testid="chat-input"
            />
          </div>
          <Button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isLoading}
            className="bg-[#ff0050] hover:bg-[#ff0050]/80 text-white rounded-xl h-12 w-12 flex-shrink-0 disabled:opacity-50"
            data-testid="send-btn"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
