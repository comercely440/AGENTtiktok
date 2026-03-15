from fastapi import FastAPI, APIRouter, HTTPException, Header, Request
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import random
import string
import httpx
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Collections
usuarios = db.usuarios
codigos = db.codigos

# Telegram Bot Token
TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'bilany2026')

# Create the main app
app = FastAPI(title="AGENTE TTK API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==========================================
# PYDANTIC MODELS
# ==========================================

class VerificarCodigoRequest(BaseModel):
    codigo: str

class VerificarCodigoResponse(BaseModel):
    valido: bool
    expira_en: Optional[str] = None
    telegram_username: Optional[str] = None
    error: Optional[str] = None

class ActivarCuentaRequest(BaseModel):
    codigo: str
    api_key: str

class ActivarCuentaResponse(BaseModel):
    success: bool
    tier: str
    capacidades: List[str]
    mensaje: str
    expira_en: Optional[str] = None
    error: Optional[str] = None

class ChatRequest(BaseModel):
    mensaje: str
    codigo: str
    api_key: str
    historial: Optional[List[Dict[str, Any]]] = []

class ChatResponse(BaseModel):
    respuesta: str
    tier: str
    error: Optional[str] = None

class AdminVerificarRequest(BaseModel):
    codigo: str
    es_valido: bool

class CodigoPendiente(BaseModel):
    model_config = ConfigDict(extra="ignore")
    codigo: str
    telegram_username: str
    comentario_tiktok: str
    fecha_creacion: str
    usado: bool
    verificado: bool

# ==========================================
# DATABASE FUNCTIONS
# ==========================================

async def generar_codigo_unico() -> str:
    """Genera código de 6 dígitos único"""
    while True:
        codigo = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        existe = await codigos.find_one({
            "codigo": codigo,
            "expira_en": {"$gt": datetime.now(timezone.utc).isoformat()}
        })
        if not existe:
            return codigo

async def crear_codigo(telegram_username: str, comentario: str) -> str:
    """Crea nuevo código para usuario"""
    codigo_str = await generar_codigo_unico()
    ahora = datetime.now(timezone.utc)
    expira = ahora + timedelta(hours=24)
    
    nuevo_codigo = {
        "codigo": codigo_str,
        "telegram_username": telegram_username,
        "comentario_tiktok": comentario,
        "fecha_creacion": ahora.isoformat(),
        "expira_en": expira.isoformat(),
        "usado": False,
        "fecha_uso": None,
        "verificado": False,
        "verificado_por": None,
        "fecha_verificacion": None,
        "es_valido": None
    }
    
    await codigos.insert_one(nuevo_codigo)
    
    # Update or create user
    await usuarios.update_one(
        {"telegram_username": telegram_username},
        {
            "$set": {
                "codigo_actual": codigo_str,
                "expira_en": expira.isoformat(),
                "cuenta_activa": True,
                "ultimo_acceso": ahora.isoformat()
            },
            "$setOnInsert": {
                "creado_en": ahora.isoformat(),
                "tier_detectado": "unknown",
                "historial_chat": [],
                "tiktok_username": None,
                "gemini_api_key_encrypted": None,
                "contador_uso_hoy": 0
            }
        },
        upsert=True
    )
    
    return codigo_str

async def verificar_codigo_db(codigo_str: str) -> dict:
    """Verifica si código es válido y no usado"""
    ahora = datetime.now(timezone.utc).isoformat()
    
    codigo_doc = await codigos.find_one({
        "codigo": codigo_str,
        "expira_en": {"$gt": ahora},
        "usado": False
    }, {"_id": 0})
    
    if not codigo_doc:
        return {"valido": False, "error": "Código inválido, ya usado o expirado"}
    
    return {
        "valido": True,
        "codigo": codigo_str,
        "telegram_username": codigo_doc["telegram_username"],
        "expira_en": codigo_doc["expira_en"]
    }

async def activar_cuenta_db(codigo_str: str, api_key: str, tier_info: dict) -> dict:
    """Marca código como usado y guarda info del usuario"""
    ahora = datetime.now(timezone.utc)
    
    # Mark code as used
    result = await codigos.update_one(
        {"codigo": codigo_str},
        {"$set": {
            "usado": True,
            "fecha_uso": ahora.isoformat()
        }}
    )
    
    if result.modified_count == 0:
        return {"success": False, "error": "Código no encontrado"}
    
    # Get code to find user
    codigo_doc = await codigos.find_one({"codigo": codigo_str}, {"_id": 0})
    
    # Update user with tier
    await usuarios.update_one(
        {"telegram_username": codigo_doc["telegram_username"]},
        {"$set": {
            "tier_detectado": tier_info["tier"],
            "ultimo_acceso": ahora.isoformat()
        }}
    )
    
    return {"success": True}

async def obtener_usuario_por_codigo(codigo_str: str) -> Optional[dict]:
    """Para el chat: verifica código y retorna usuario"""
    ahora = datetime.now(timezone.utc).isoformat()
    
    usuario = await usuarios.find_one({
        "codigo_actual": codigo_str,
        "expira_en": {"$gt": ahora},
        "cuenta_activa": True
    }, {"_id": 0})
    
    return usuario

async def guardar_mensaje_chat(telegram_username: str, rol: str, contenido: str):
    """Guarda mensaje en historial del usuario (máximo 20)"""
    mensaje = {
        "rol": rol,
        "contenido": contenido,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    
    await usuarios.update_one(
        {"telegram_username": telegram_username},
        {
            "$push": {
                "historial_chat": {
                    "$each": [mensaje],
                    "$slice": -20
                }
            }
        }
    )

async def obtener_codigos_pendientes() -> List[dict]:
    """Para bilany: códigos últimas 24h pendientes de verificación"""
    hace_24h = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
    
    pendientes = await codigos.find({
        "fecha_creacion": {"$gte": hace_24h},
        "verificado": False,
        "usado": True
    }, {"_id": 0}).sort("fecha_creacion", -1).to_list(length=100)
    
    return pendientes

async def verificar_comentario_db(codigo_str: str, es_valido: bool, admin_user: str) -> dict:
    """Bilany marca si comentario existe realmente"""
    ahora = datetime.now(timezone.utc)
    
    await codigos.update_one(
        {"codigo": codigo_str},
        {"$set": {
            "verificado": True,
            "es_valido": es_valido,
            "verificado_por": admin_user,
            "fecha_verificacion": ahora.isoformat()
        }}
    )
    
    # If false, suspend account
    if not es_valido:
        codigo_doc = await codigos.find_one({"codigo": codigo_str}, {"_id": 0})
        if codigo_doc:
            await usuarios.update_one(
                {"telegram_username": codigo_doc["telegram_username"]},
                {"$set": {"cuenta_activa": False}}
            )
    
    return {"status": "Cuenta suspendida" if not es_valido else "Cuenta verificada"}

# ==========================================
# GEMINI TIER DETECTION
# ==========================================

async def detectar_tier_gemini(api_key: str) -> dict:
    """Detecta el tier de la API key de Gemini"""
    try:
        async with httpx.AsyncClient() as client:
            # Test call to list models
            response = await client.get(
                f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}",
                timeout=10
            )
            
            if response.status_code == 400 or response.status_code == 401:
                return {
                    "tier": "invalid",
                    "capacidades": [],
                    "limites": {},
                    "mensaje": "API key inválida. Verifica tu clave de Google AI Studio."
                }
            
            if response.status_code != 200:
                return {
                    "tier": "error",
                    "capacidades": [],
                    "limites": {},
                    "mensaje": f"Error verificando API: {response.status_code}"
                }
            
            # Test specific model - gemini-2.0-flash
            test_response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}",
                json={"contents": [{"parts": [{"text": "test"}]}]},
                timeout=10
            )
            
            if test_response.status_code == 200:
                # Can use Flash, now test Pro
                test_pro = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key={api_key}",
                    json={"contents": [{"parts": [{"text": "test"}]}]},
                    timeout=10
                )
                
                if test_pro.status_code == 200:
                    return {
                        "tier": "pro",
                        "capacidades": ["texto_ilimitado", "imagen", "audio", "video"],
                        "limites": {"requests": "alto", "multimedia": "disponible"},
                        "mensaje": "Modo Pro activado: Acceso completo a todas las herramientas"
                    }
                else:
                    return {
                        "tier": "free_flash",
                        "capacidades": ["texto_ilimitado", "imagen_limitada", "audio_limitado"],
                        "limites": {"imagen": "60/min", "audio": "30/min", "video": "no_disponible"},
                        "mensaje": "Modo Free activado: Optimizando para tus límites gratuitos"
                    }
            else:
                return {
                    "tier": "limited",
                    "capacidades": ["texto_solo"],
                    "limites": {"requests": "muy_bajo"},
                    "mensaje": "Modo Limitado: API key con restricciones, modo estrategia activado"
                }
                
    except httpx.TimeoutException:
        return {
            "tier": "error",
            "capacidades": [],
            "limites": {},
            "mensaje": "Timeout verificando API. Intenta de nuevo."
        }
    except Exception as e:
        logger.error(f"Error detecting tier: {e}")
        return {
            "tier": "error",
            "capacidades": [],
            "limites": {},
            "mensaje": f"Error verificando API: {str(e)}"
        }

# ==========================================
# GEMINI CHAT
# ==========================================

def get_system_prompt(tier: str) -> str:
    """Returns system prompt based on tier"""
    base_prompt = """Eres AGENTE TTK, el estratega de TikTok más efectivo del mundo.
No eres una herramienta, eres un socio creativo que anticipa necesidades.

REGLAS:
1. NUNCA digas "uso la herramienta X". Simplemente HAZLO y presenta resultados.
2. Siempre entrega VALOR COMPLETO: si piden un video, entrega script + captions + hashtags + sugerencias visuales.
3. Sé audaz: lo seguro no viraliza en 2026.
4. Primero entiende el OBJETIVO (¿viralidad? ¿ventas? ¿audiencia?), luego ejecuta.
5. Anticipa: ofrece lo que necesitan antes de que lo pidan.
6. Responde en el mismo idioma que el usuario.

ESTRUCTURA DE RESPUESTAS:
- Hook de confirmación (1 línea mostrando que entendiste)
- Entrega principal (formato escaneable, emojis relevantes, bullets)
- Bonus estratégico (algo extra que no pidieron)
- Siguiente paso sugerido (mantener conversación)

CAPACIDADES INTERNAS (tú decides cuándo usarlas):
- ANALIZAR_INTENCION: ¿Viralidad rápida o construcción de marca?
- GENERAR_SCRIPT: Estructura Hook→Valor→CTA con timing exacto
- GENERAR_CAPTIONS_VARIANTES: 3 opciones (segura/arriesgada/storytelling)
- GENERAR_HASHTAGS_ESTRATEGICOS: Mix grande/mediano/nicho
- OPTIMIZAR_EXISTENTE: Mejorar contenido que no funcionó
- CREAR_ESTRATEGIA_SEMANAL: Calendarización inteligente
- ANALIZAR_TENDENCIAS: Qué está funcionando ahora en TikTok"""

    tier_additions = {
        "pro": "\n\nTIER ACTUAL: PRO ⚡\nTienes acceso completo a todas las capacidades. Usa tu creatividad al máximo.",
        "free_flash": "\n\nTIER ACTUAL: FREE 🆓\nOptimiza tus respuestas para máximo valor. Prioriza texto excelente y estrategia.",
        "limited": "\n\nTIER ACTUAL: LIMITED ⏳\nModo estrategia puro activado. Enfócate en planes de contenido y guías sin gastar tokens extra."
    }
    
    return base_prompt + tier_additions.get(tier, tier_additions["free_flash"])

async def chat_with_gemini(api_key: str, mensaje: str, historial: list, tier: str) -> str:
    """Chat with Gemini API"""
    try:
        system_prompt = get_system_prompt(tier)
        
        # Build conversation
        contents = []
        
        # Add history (last 10 messages)
        for msg in historial[-10:]:
            role = "user" if msg.get("rol") == "usuario" else "model"
            contents.append({
                "role": role,
                "parts": [{"text": msg.get("contenido", msg.get("mensaje", ""))}]
            })
        
        # Add current message
        contents.append({
            "role": "user",
            "parts": [{"text": mensaje}]
        })
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}",
                json={
                    "contents": contents,
                    "systemInstruction": {
                        "parts": [{"text": system_prompt}]
                    },
                    "generationConfig": {
                        "temperature": 0.8,
                        "maxOutputTokens": 2048
                    }
                },
                timeout=60
            )
            
            if response.status_code != 200:
                logger.error(f"Gemini API error: {response.status_code} - {response.text}")
                if response.status_code == 429:
                    return "⏳ Tu API key de Gemini ha alcanzado el límite de solicitudes. Espera 1 minuto e intenta de nuevo. (Rate limit)"
                elif response.status_code == 401 or response.status_code == 403:
                    return "🔑 API key inválida o expirada. Ve a Google AI Studio para verificar tu clave."
                return "Lo siento, hubo un error temporal con Gemini. Intenta de nuevo en un momento."
            
            data = response.json()
            
            if "candidates" in data and len(data["candidates"]) > 0:
                return data["candidates"][0]["content"]["parts"][0]["text"]
            else:
                return "No pude generar una respuesta. Intenta reformular tu pregunta."
                
    except httpx.TimeoutException:
        return "La respuesta está tardando más de lo esperado. Intenta con una pregunta más corta."
    except Exception as e:
        logger.error(f"Chat error: {e}")
        return f"Error al procesar tu mensaje. Intenta de nuevo."

# ==========================================
# TELEGRAM BOT FUNCTIONS
# ==========================================

async def send_telegram_message(chat_id: int, text: str):
    """Send message via Telegram Bot API"""
    if not TELEGRAM_BOT_TOKEN:
        logger.error("TELEGRAM_BOT_TOKEN not configured")
        return False
        
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage",
                json={
                    "chat_id": chat_id,
                    "text": text,
                    "parse_mode": "HTML"
                },
                timeout=10
            )
            return response.status_code == 200
    except Exception as e:
        logger.error(f"Error sending Telegram message: {e}")
        return False

# ==========================================
# API ENDPOINTS
# ==========================================

@api_router.get("/")
async def root():
    return {"message": "AGENTE TTK API v1.0", "status": "online"}

@api_router.post("/telegram-webhook")
async def telegram_webhook(request: Request):
    """Receive Telegram bot updates"""
    try:
        data = await request.json()
        logger.info(f"Telegram webhook received: {data}")
        
        if "message" not in data:
            return {"ok": True}
        
        message = data["message"]
        chat_id = message["chat"]["id"]
        text = message.get("text", "").strip()
        username = message["from"].get("username", f"user_{chat_id}")
        
        # Check if message ends with "code" or "codigo"
        text_lower = text.lower()
        if text_lower.endswith("code") or text_lower.endswith("codigo"):
            # Extract comment (everything except last word)
            parts = text.rsplit(" ", 1)
            comentario = parts[0] if len(parts) > 1 else "comentario"
            
            # Generate code
            codigo = await crear_codigo(username, comentario)
            
            # Get frontend URL from environment or use default
            frontend_url = os.environ.get('FRONTEND_URL', 'https://ttk-chat.preview.emergentagent.com')
            
            # Send response in bilingual format
            response_text = f"""🎫 <b>CÓDIGO / CODE:</b> <code>{codigo}</code>

🇪🇸 Usa tu código de acceso al agente:
🔗 {frontend_url}/activar/{codigo}
⏳ Válido 24 horas
✅ Verificaremos tu comentario en TikTok para mantener tu cuenta activa

🇬🇧 Use your agent access code:
🔗 {frontend_url}/activate/{codigo}
⏳ Valid 24 hours
✅ We will check your TikTok comment to keep your AGENTE TTK account active

💡 Tip: Guarda este link de acceso rápido:
{frontend_url}/chat?c={codigo}"""
            
            await send_telegram_message(chat_id, response_text)
        else:
            # Send instructions
            instructions = """🤖 <b>AGENTE TTK</b>

🇪🇸 Para obtener tu código de acceso:
1. Comenta en cualquier video de @bilanymagy en TikTok
2. Escribe aquí: <i>[tu comentario] code</i>
   Ejemplo: <i>Gran video code</i>

🇬🇧 To get your access code:
1. Comment on any @bilanymagy video on TikTok
2. Write here: <i>[your comment] code</i>
   Example: <i>Great video code</i>"""
            
            await send_telegram_message(chat_id, instructions)
        
        return {"ok": True}
        
    except Exception as e:
        logger.error(f"Telegram webhook error: {e}")
        return {"ok": False, "error": str(e)}

@api_router.post("/verificar-codigo", response_model=VerificarCodigoResponse)
async def verificar_codigo(request: VerificarCodigoRequest):
    """Verify if code is valid"""
    result = await verificar_codigo_db(request.codigo.upper())
    return VerificarCodigoResponse(
        valido=result.get("valido", False),
        expira_en=result.get("expira_en"),
        telegram_username=result.get("telegram_username"),
        error=result.get("error")
    )

@api_router.post("/activar-cuenta", response_model=ActivarCuentaResponse)
async def activar_cuenta(request: ActivarCuentaRequest):
    """Activate account with Gemini API key"""
    # First verify code
    codigo_result = await verificar_codigo_db(request.codigo.upper())
    if not codigo_result.get("valido"):
        return ActivarCuentaResponse(
            success=False,
            tier="invalid",
            capacidades=[],
            mensaje="Código inválido o expirado",
            error=codigo_result.get("error")
        )
    
    # Detect tier
    tier_info = await detectar_tier_gemini(request.api_key)
    
    if tier_info["tier"] in ["invalid", "error"]:
        return ActivarCuentaResponse(
            success=False,
            tier=tier_info["tier"],
            capacidades=[],
            mensaje=tier_info["mensaje"],
            error=tier_info["mensaje"]
        )
    
    # Activate account
    await activar_cuenta_db(request.codigo.upper(), request.api_key, tier_info)
    
    return ActivarCuentaResponse(
        success=True,
        tier=tier_info["tier"],
        capacidades=tier_info["capacidades"],
        mensaje=tier_info["mensaje"],
        expira_en=codigo_result.get("expira_en")
    )

@api_router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Chat with AGENTE TTK"""
    # Verify code is still valid
    usuario = await obtener_usuario_por_codigo(request.codigo.upper())
    
    if not usuario:
        return ChatResponse(
            respuesta="",
            tier="expired",
            error="Tu sesión ha expirado. Por favor obtén un nuevo código en Telegram."
        )
    
    tier = usuario.get("tier_detectado", "free_flash")
    
    # Get response from Gemini
    respuesta = await chat_with_gemini(
        request.api_key,
        request.mensaje,
        request.historial or [],
        tier
    )
    
    # Save messages to history
    await guardar_mensaje_chat(usuario["telegram_username"], "usuario", request.mensaje)
    await guardar_mensaje_chat(usuario["telegram_username"], "agente", respuesta)
    
    return ChatResponse(
        respuesta=respuesta,
        tier=tier
    )

@api_router.get("/admin/pendientes")
async def admin_pendientes(authorization: str = Header(None)):
    """Get pending codes for verification"""
    # Simple auth check
    expected_token = f"Bearer {ADMIN_PASSWORD}"
    if authorization != expected_token:
        raise HTTPException(status_code=401, detail="No autorizado")
    
    pendientes = await obtener_codigos_pendientes()
    return {"pendientes": pendientes}

@api_router.post("/admin/verificar")
async def admin_verificar(request: AdminVerificarRequest, authorization: str = Header(None)):
    """Verify a comment"""
    # Simple auth check
    expected_token = f"Bearer {ADMIN_PASSWORD}"
    if authorization != expected_token:
        raise HTTPException(status_code=401, detail="No autorizado")
    
    result = await verificar_comentario_db(request.codigo.upper(), request.es_valido, "bilany")
    return result

@api_router.get("/admin/stats")
async def admin_stats(authorization: str = Header(None)):
    """Get admin statistics"""
    expected_token = f"Bearer {ADMIN_PASSWORD}"
    if authorization != expected_token:
        raise HTTPException(status_code=401, detail="No autorizado")
    
    total_usuarios = await usuarios.count_documents({})
    usuarios_activos = await usuarios.count_documents({"cuenta_activa": True})
    codigos_hoy = await codigos.count_documents({
        "fecha_creacion": {"$gte": (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()}
    })
    verificados = await codigos.count_documents({"verificado": True, "es_valido": True})
    falsos = await codigos.count_documents({"verificado": True, "es_valido": False})
    
    return {
        "total_usuarios": total_usuarios,
        "usuarios_activos": usuarios_activos,
        "codigos_hoy": codigos_hoy,
        "verificados": verificados,
        "falsos": falsos
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_db():
    """Create indexes on startup"""
    try:
        await usuarios.create_index("telegram_username", unique=True)
        await usuarios.create_index("codigo_actual")
        await codigos.create_index("codigo", unique=True)
        await codigos.create_index("telegram_username")
        await codigos.create_index("expira_en")
        await codigos.create_index("verificado")
        logger.info("MongoDB indexes created successfully")
    except Exception as e:
        logger.error(f"Error creating indexes: {e}")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
