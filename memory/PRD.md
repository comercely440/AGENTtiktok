# AGENTE TTK - PRD (Product Requirements Document)

## Problema Original
Crear AGENTE TTK: Un agente conversacional para TikTok con sistema de acceso diario vía TikTok + Telegram. SaaS gratuito con modelo de "pago" mediante engagement.

## Arquitectura

### Stack Técnico
- **Frontend**: React + Tailwind CSS + Shadcn/UI
- **Backend**: FastAPI (Python)
- **Base de datos**: MongoDB
- **Bot**: Telegram Bot API (Webhook)
- **IA**: Google Gemini API (BYOK - Bring Your Own Key)

### Flujo de Usuario
1. Usuario comenta en TikTok de @bilany
2. Envía mensaje a bot Telegram con "comentario code"
3. Bot genera código de 6 dígitos (válido 24h)
4. Usuario activa en web con código + su API key de Gemini
5. Sistema detecta tier automáticamente (Pro/Free/Limited)
6. Acceso al chat con AGENTE TTK por 24h
7. Admin verifica comentarios en panel

### Endpoints API
- `POST /api/telegram-webhook` - Webhook del bot
- `POST /api/verificar-codigo` - Verificar código
- `POST /api/activar-cuenta` - Activar con API key
- `POST /api/chat` - Chat con el agente
- `GET /api/admin/pendientes` - Códigos pendientes
- `POST /api/admin/verificar` - Verificar comentarios
- `GET /api/admin/stats` - Estadísticas

## User Personas
1. **Creador de contenido TikTok**: Quiere mejorar su estrategia
2. **@bilany (Admin)**: Verifica comentarios, gestiona accesos

## Implementado (2026-03-15)
- [x] Landing page bilingüe (ES/EN)
- [x] Página de activación con detección de tier
- [x] Chat conversacional con Gemini
- [x] Panel admin para verificación
- [x] Bot de Telegram configurado
- [x] Sistema de códigos 6 dígitos con expiración 24h
- [x] Detección automática de tier Gemini (Pro/Free/Limited)
- [x] Contador regresivo en chat
- [x] Badges de tier

## Backlog

### P0 (Crítico)
- [ ] Probar bot en producción con usuarios reales
- [ ] Verificar webhook de Telegram en producción

### P1 (Importante)
- [ ] Historial de conversaciones persistente
- [ ] Mejorar mensajes de error de Gemini
- [ ] Añadir "modo offline" con respuestas cacheadas

### P2 (Nice to have)
- [ ] Estadísticas de uso por usuario
- [ ] Exportar conversaciones
- [ ] Temas visuales (modo claro)
- [ ] Notificaciones cuando expira el acceso

## Credenciales
- **Telegram Bot Token**: En backend/.env
- **Gemini API Key (pruebas)**: En backend/.env
- **Admin Password**: bilany2026

## URLs
- **Frontend**: https://ttk-chat.preview.emergentagent.com
- **Backend API**: https://ttk-chat.preview.emergentagent.com/api
- **Telegram Bot**: @agentettk_bot (configurar webhook)
