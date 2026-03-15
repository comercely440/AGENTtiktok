import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MessageCircle, Key, Zap, Send, Bot, Sparkles, ChevronRight, Music2 } from "lucide-react";

const LandingPage = () => {
  const navigate = useNavigate();
  const [language, setLanguage] = useState("es");

  const content = {
    es: {
      hero: {
        title: "AGENTE TTK",
        subtitle: "Tu estratega de TikTok en un chat",
        description: "Acceso gratuito cada 24h. Solo comenta en TikTok y activa.",
        cta: "Obtener acceso gratis"
      },
      steps: {
        title: "¿Cómo funciona?",
        items: [
          {
            icon: MessageCircle,
            title: "1. Comenta",
            description: "Deja un comentario en cualquier video de @bilanymagy en TikTok"
          },
          {
            icon: Key,
            title: "2. Obtén código",
            description: "Envía tu comentario al bot de Telegram @agentettk_bot con 'code'"
          },
          {
            icon: Zap,
            title: "3. Activa",
            description: "Ingresa tu código y API key de Gemini para acceder al agente"
          }
        ]
      },
      demo: {
        title: "Habla con tu estratega",
        placeholder: "Quiero un video viral sobre café...",
        response: "¡Entendido! Café es oro en TikTok. Aquí tu estrategia completa:\n\n🎬 SCRIPT (45 seg):\nHook (0-3s): \"El café que tomas dice TODO de ti...\"\nValor (3-35s): Mostrar 3 tipos de café = 3 personalidades\nCTA (35-45s): \"¿Cuál eres tú? Comenta 1, 2 o 3\"\n\n📝 CAPTIONS:\n• Seguro: \"POV: Tu café revela tu personalidad ☕\"\n• Arriesgado: \"Si tomas americano, lo siento por ti 💀\"\n\n#️⃣ HASHTAGS: #CoffeeTok #TuPersonalidad #Viral\n\n💡 BONUS: Graba en la mañana, la luz natural vende más café"
      },
      footer: "Creado por @bilanymagy"
    },
    en: {
      hero: {
        title: "AGENTE TTK",
        subtitle: "Your TikTok strategist in a chat",
        description: "Free access every 24h. Just comment on TikTok and activate.",
        cta: "Get free access"
      },
      steps: {
        title: "How does it work?",
        items: [
          {
            icon: MessageCircle,
            title: "1. Comment",
            description: "Leave a comment on any @bilanymagy video on TikTok"
          },
          {
            icon: Key,
            title: "2. Get code",
            description: "Send your comment to Telegram bot @agentettk_bot with 'code'"
          },
          {
            icon: Zap,
            title: "3. Activate",
            description: "Enter your code and Gemini API key to access the agent"
          }
        ]
      },
      demo: {
        title: "Talk to your strategist",
        placeholder: "I want a viral video about coffee...",
        response: "Got it! Coffee is gold on TikTok. Here's your complete strategy:\n\n🎬 SCRIPT (45 sec):\nHook (0-3s): \"Your coffee says EVERYTHING about you...\"\nValue (3-35s): Show 3 coffee types = 3 personalities\nCTA (35-45s): \"Which one are you? Comment 1, 2 or 3\"\n\n📝 CAPTIONS:\n• Safe: \"POV: Your coffee reveals your personality ☕\"\n• Bold: \"If you drink americano, I'm sorry for you 💀\"\n\n#️⃣ HASHTAGS: #CoffeeTok #YourPersonality #Viral\n\n💡 BONUS: Film in the morning, natural light sells more coffee"
      },
      footer: "Created by @bilanymagy"
    }
  };

  const t = content[language];

  return (
    <div className="min-h-screen bg-[#0a0a0a] hero-bg">
      {/* Language Toggle */}
      <div className="absolute top-4 right-4 z-20">
        <div className="flex gap-2 bg-[#121212] rounded-full p-1 border border-[#27272A]">
          <button
            onClick={() => setLanguage("es")}
            className={`px-3 py-1 rounded-full text-sm transition-all ${
              language === "es" 
                ? "bg-[#ff0050] text-white" 
                : "text-[#A1A1AA] hover:text-white"
            }`}
            data-testid="lang-es-btn"
          >
            ES
          </button>
          <button
            onClick={() => setLanguage("en")}
            className={`px-3 py-1 rounded-full text-sm transition-all ${
              language === "en" 
                ? "bg-[#00f2ea] text-black" 
                : "text-[#A1A1AA] hover:text-white"
            }`}
            data-testid="lang-en-btn"
          >
            EN
          </button>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative z-10 px-4 pt-20 pb-16 md:pt-32 md:pb-24">
        <div className="max-w-4xl mx-auto text-center">
          {/* Logo/Icon */}
          <div className="inline-flex items-center justify-center w-20 h-20 mb-6 rounded-2xl bg-gradient-to-br from-[#ff0050] to-[#00f2ea] animate-pulse-glow">
            <Music2 className="w-10 h-10 text-white" />
          </div>
          
          {/* Title */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-4 gradient-text" data-testid="hero-title">
            {t.hero.title}
          </h1>
          
          {/* Subtitle */}
          <p className="text-xl md:text-2xl text-white mb-3 font-medium">
            {t.hero.subtitle}
          </p>
          
          {/* Description */}
          <p className="text-base md:text-lg text-[#A1A1AA] mb-8 max-w-xl mx-auto">
            {t.hero.description}
          </p>
          
          {/* CTA Button */}
          <Button
            onClick={() => navigate("/activar")}
            className="bg-gradient-to-r from-[#ff0050] to-[#00f2ea] text-white font-bold text-lg px-8 py-6 rounded-full hover:opacity-90 transition-all shadow-[0_0_30px_rgba(255,0,80,0.4)] hover:shadow-[0_0_40px_rgba(255,0,80,0.6)]"
            data-testid="hero-cta-btn"
          >
            {t.hero.cta}
            <ChevronRight className="ml-2 w-5 h-5" />
          </Button>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="relative z-10 px-4 py-16 md:py-24">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-12 text-white">
            {t.steps.title}
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.steps.items.map((step, index) => (
              <Card 
                key={index}
                className="step-card bg-[#121212]/50 backdrop-blur-lg border-[#27272A] p-6 rounded-2xl hover:border-[#3F3F46]"
                data-testid={`step-card-${index + 1}`}
              >
                <div className={`inline-flex items-center justify-center w-14 h-14 mb-4 rounded-xl ${
                  index === 0 ? "bg-[#ff0050]/20 text-[#ff0050]" :
                  index === 1 ? "bg-[#00f2ea]/20 text-[#00f2ea]" :
                  "bg-[#7B61FF]/20 text-[#7B61FF]"
                }`}>
                  <step.icon className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{step.title}</h3>
                <p className="text-[#A1A1AA] text-sm leading-relaxed">{step.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Demo Chat Section */}
      <section className="relative z-10 px-4 py-16 md:py-24 bg-[#121212]/30">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-12 text-white">
            {t.demo.title}
          </h2>
          
          <Card className="bg-[#0a0a0a] border-[#27272A] rounded-2xl overflow-hidden" data-testid="demo-chat-card">
            {/* Chat Header */}
            <div className="flex items-center gap-3 p-4 border-b border-[#27272A]">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#ff0050] to-[#00f2ea] flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-semibold text-white">AGENTE TTK</p>
                <p className="text-xs text-[#00f2ea]">Online</p>
              </div>
              <div className="ml-auto tier-badge tier-pro">
                <Sparkles className="w-3 h-3" />
                Pro
              </div>
            </div>
            
            {/* Chat Messages */}
            <div className="p-4 space-y-4 max-h-[400px] overflow-y-auto">
              {/* User Message */}
              <div className="flex justify-end">
                <div className="chat-bubble-user px-4 py-3 max-w-[80%]">
                  <p className="text-white text-sm">{t.demo.placeholder}</p>
                </div>
              </div>
              
              {/* Bot Response */}
              <div className="flex justify-start">
                <div className="chat-bubble-bot px-4 py-3 max-w-[85%]">
                  <p className="text-white text-sm whitespace-pre-line">{t.demo.response}</p>
                </div>
              </div>
            </div>
            
            {/* Chat Input Preview */}
            <div className="p-4 border-t border-[#27272A] bg-[#0a0a0a]">
              <div className="flex items-center gap-3 bg-[#121212] rounded-xl px-4 py-3 border border-[#27272A]">
                <input
                  type="text"
                  placeholder={language === "es" ? "¿Qué quieres crear hoy?..." : "What do you want to create today?..."}
                  className="flex-1 bg-transparent text-white placeholder-[#52525B] outline-none text-sm"
                  disabled
                />
                <Button size="icon" className="bg-[#ff0050] hover:bg-[#ff0050]/80 rounded-lg w-9 h-9">
                  <Send className="w-4 h-4 text-white" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-8 text-center">
        <p className="text-[#52525B] text-sm">{t.footer}</p>
        <div className="flex justify-center gap-4 mt-4">
          <a 
            href="https://tiktok.com/@bilanymagy" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-[#A1A1AA] hover:text-[#ff0050] transition-colors"
            data-testid="tiktok-link"
          >
            <Music2 className="w-5 h-5" />
          </a>
          <a 
            href="https://t.me/agentettk_bot" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-[#A1A1AA] hover:text-[#00f2ea] transition-colors"
            data-testid="telegram-link"
          >
            <Send className="w-5 h-5" />
          </a>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
