# Jack AI Coach — PRD Completo de Migración a Lovable

**Versión:** 1.0
**Fecha:** 2026-07-07
**Propósito:** Este documento describe de forma exhaustiva la aplicación "Jack AI Coach" tal como existe hoy (React Native + Expo + Supabase + OpenAI + ElevenLabs + RevenueCat) para que pueda ser reconstruida desde cero como aplicación web en Lovable (React + Vite + Tailwind + shadcn/ui + Supabase), preservando arquitectura, funcionalidades, reglas de negocio y diseño visual.

> **Nota de plataforma:** La app original es una app móvil nativa (iOS/Android) construida con Expo Router y componentes React Native. Lovable construye aplicaciones **web** (React + React Router/Vite + Tailwind + shadcn/ui). Este PRD traduce cada concepto nativo a su equivalente web más fiel (p. ej. `Pressable` → `<button>`, `expo-audio` → Web Audio API/`MediaRecorder`, tab bar inferior → puede mantenerse como bottom nav en mobile web o convertirse en sidebar en desktop). Todas las reglas de negocio, el esquema de base de datos y las Edge Functions son 100% reutilizables sin cambios porque ya viven en Supabase.

---

## 1. Objetivo de la Aplicación

Jack AI Coach es una aplicación de fitness con un **entrenador de IA personal ("Jack")** que combina:

1. **Generación determinista de planes** (sin IA) de entrenamiento y nutrición, basados en el perfil, objetivo, experiencia y equipo disponible del usuario.
2. **Un coach conversacional por texto y voz** (con IA — OpenAI GPT-4o + Whisper + ElevenLabs) que recuerda datos del usuario (memoria semántica vectorial), da consejos contextualizados y se adapta con el tiempo.
3. **Un motor de personalización nocturno** que analiza adherencia, tendencias de peso/rendimiento y ajusta automáticamente el volumen de entrenamiento, los objetivos nutricionales y el tono del coach.
4. **Gamificación y crecimiento viral**: logros, rachas de hábitos, referidos, y retos entre usuarios.
5. **Modelo de negocio freemium**: funcionalidades básicas gratuitas (registro de entrenamientos, nutrición, hábitos, progreso); el Coach IA (texto y voz) está detrás de un muro de pago (RevenueCat).

### Principio arquitectónico central: "Arquitectura híbrida"

**Regla de negocio no negociable:** la aplicación **no depende de OpenAI para funcionar**. La generación de planes de entrenamiento y nutrición es 100% determinista (fórmulas y algoritmos en código, sin llamadas a IA). OpenAI **solo** se invoca cuando el usuario interactúa explícitamente con el Coach IA (chat de texto o voz). El proceso de onboarding (registro inicial) **nunca** llama a OpenAI — los embeddings de las notas de onboarding se generan de forma perezosa ("lazy backfill") la primera vez que el usuario conversa con Jack.

---

## 2. Arquitectura Completa

### 2.1 Stack tecnológico (original — móvil)

| Capa | Tecnología |
|---|---|
| Framework | Expo SDK 57, React Native 0.86.0, React 19.2.3 |
| Enrutamiento | Expo Router (file-based routing) |
| Estilos | NativeWind v4 (Tailwind para React Native) |
| Estado global | Zustand |
| Datos remotos / caché | TanStack React Query v5 + persistencia offline (AsyncStorage) |
| Formularios | React Hook Form + Zod |
| Animaciones | React Native Reanimated 4 |
| Backend | Supabase (Postgres + Auth + Edge Functions + Storage + Realtime no usado) |
| IA conversacional | OpenAI GPT-4o (chat), `text-embedding-3-small` (embeddings), Whisper-1 (STT) |
| Voz | ElevenLabs (TTS, modelo `eleven_turbo_v2_5`) |
| Pagos / suscripciones | RevenueCat (`react-native-purchases`) |
| Notificaciones push | Expo Push Notifications |
| Otros nativos | expo-audio, expo-file-system, expo-sharing, expo-clipboard, react-native-view-shot, react-native-svg |

### 2.2 Stack tecnológico equivalente (destino — web / Lovable)

| Capa | Tecnología recomendada |
|---|---|
| Framework | React + Vite |
| Enrutamiento | React Router (equivalente a Expo Router pero sin file-based routing; replicar el mismo árbol de rutas) |
| Estilos | Tailwind CSS + shadcn/ui (mapear tokens de color 1:1, ver sección 6) |
| Estado global | Zustand (idéntico, funciona igual en web) |
| Datos remotos / caché | TanStack React Query v5 (idéntico) |
| Formularios | React Hook Form + Zod (idéntico) |
| Animaciones | Framer Motion (equivalente web de Reanimated) |
| Backend | **Mismo proyecto Supabase** — no cambia. Mismo esquema SQL, mismas Edge Functions, mismas políticas RLS |
| IA conversacional | Mismas Edge Functions de Supabase (`coach-chat`, `voice-chat`) — no cambia |
| Voz (grabación) | Web Audio API / `MediaRecorder` en vez de `expo-audio` |
| Pagos / suscripciones | RevenueCat Web Billing SDK, o Stripe Checkout si se prefiere un modelo puramente web (ver sección 18) |
| Notificaciones push | Web Push API (Service Worker) en vez de Expo Push, o se omite en la versión web inicial |
| Compartir | Web Share API (`navigator.share`) en vez de `expo-sharing` |
| Captura de tarjetas para compartir | `html-to-image` o `dom-to-image` en vez de `react-native-view-shot` |

### 2.3 Arquitectura de capas (cliente)

```
app/ (rutas)
  └─ pantallas (screens) — solo composición visual + hooks
src/
  ├─ features/{dominio}/
  │    ├─ hooks/           — React Query hooks (queries + mutations)
  │    ├─ components/      — componentes específicos del dominio
  │    └─ *.schemas.ts     — validación Zod + enums/labels
  ├─ components/ui/        — design system reutilizable (Button, Card, Sheet, etc.)
  ├─ services/              — llamadas directas a Supabase / Edge Functions
  ├─ store/                 — Zustand stores (sesión, onboarding)
  └─ lib/                   — queryClient, schemas compartidos, utilidades
supabase/
  ├─ migrations/            — esquema SQL versionado (19 archivos)
  └─ functions/              — Edge Functions Deno (8 funciones + helpers compartidos)
```

**Patrón de datos:** todo hook de features sigue el patrón React Query: `useQuery` con `queryKey` predecible (`['recurso', userId, ...params]`), `enabled: !!userId`, y mutaciones que invalidan las queries relacionadas en `onSuccess`. No hay estado de servidor duplicado en Zustand — Zustand solo almacena estado de sesión y datos efímeros de onboarding.

**Patrón de arquitectura híbrida en Edge Functions:** las funciones que generan planes (`complete-onboarding`) nunca llaman a OpenAI. Las que conversan con el usuario (`coach-chat`, `voice-chat`) sí. Las funciones de fondo (`personalization-engine`, `achievement-check`, `notification-scheduler`, `notification-dispatch`) tampoco llaman a OpenAI — son cálculos deterministas sobre datos ya existentes.

### 2.4 Diagrama de flujo de datos de alto nivel

```
Cliente (React) 
  ├─ Lee/escribe directamente en Postgres vía Supabase JS SDK (protegido por RLS)
  │    (perfiles, entrenamientos, nutrición, hábitos, progreso, logros, referidos...)
  │
  ├─ Invoca Edge Functions (fetch con JWT) para:
  │    ├─ complete-onboarding   (una vez, al final del cuestionario)
  │    ├─ coach-chat            (cada mensaje de texto al coach)
  │    ├─ voice-chat            (cada turno de voz)
  │
  └─ RevenueCat SDK / Webhook → Supabase (subscriptions, entitlement_events)

Supabase (Postgres)
  ├─ pg_cron dispara nightly:
  │    ├─ 03:00 UTC → personalization-engine   (recalcula señales, adapta plan)
  │    ├─ 03:30 UTC → achievement-check         (desbloquea logros)
  │    ├─ 04:00 UTC → notification-scheduler    (agenda notificaciones)
  │    └─ cada 10 min → notification-dispatch   (envía push pendientes)
  │
  └─ Edge Functions llaman a APIs externas:
       ├─ OpenAI (chat, embeddings, whisper)      — solo coach-chat/voice-chat
       ├─ ElevenLabs (texto a voz)                — solo voice-chat
       └─ Expo Push API                            — solo notification-dispatch
```

---

## 3. Flujo Completo de Usuarios

### 3.1 Flujo de registro y onboarding (primera vez)

1. Usuario abre la app → pantalla `Meet Jack` (sign-up) o `Welcome back` (sign-in).
2. **Registro:** nombre completo, email, contraseña → `POST /auth/v1/signup`. Si llega con un código de referido (`?ref=CODE`), se guarda en el store de onboarding para adjuntarlo más tarde.
3. Tras confirmar sesión, el *auth gate* determina `status = 'onboarding'` (porque `profiles.onboarding_completed = false`) y redirige al wizard de 4 pasos:
   - **Paso 1 — About You:** nombre, fecha de nacimiento, sexo, unidades (métrico/imperial), altura.
   - **Paso 2 — Goals:** tipo de objetivo, peso objetivo (opcional), nivel de actividad, entrenamientos por semana.
   - **Paso 3 — Experience:** nivel de experiencia, equipo disponible (multi-select), horario preferido, tono del coach.
   - **Paso 4 — About Jack:** notas opcionales (lesiones, notas generales) → botón "Meet Jack" dispara `complete-onboarding`.
4. `complete-onboarding` (Edge Function, **sin IA**): actualiza `profiles`, inserta `user_goals`, actualiza `user_preferences`, siembra `ai_memory` (sin embeddings todavía), genera código de referido propio, atribuye el referido entrante si corresponde.
5. Redirección automática al Dashboard (`status = 'ready'`).

### 3.2 Flujo diario típico

1. **Dashboard:** saludo según hora del día, resumen semanal de entrenamientos, insights de IA (adherencia, tendencia, riesgo de abandono) — solo si ya hay `coaching_signals` calculados (requiere al menos una noche de actividad).
2. **Workouts:** si no hay programa activo → botón "Generate my plan" (determinista, sin IA). Si hay programa → lista de días de entrenamiento con botón "Start workout" → reproductor de sesión (series, repeticiones, temporizador de descanso) → pantalla de esfuerzo percibido al finalizar.
3. **Nutrition:** si no hay objetivos → prompt de peso actual → cálculo determinista de calorías/macros (Mifflin-St Jeor). Si hay objetivos → barras de progreso por macro + registro de comidas por sección (desayuno/comida/cena/snack) con buscador de alimentos o creación de alimento personalizado.
4. **Coach (Premium):** chat de texto con Jack; si no es premium, se muestra un paywall. Accesos rápidos a modo voz y a "What Jack Knows About You" (memorias).
5. **Progress:** check-in diario (ánimo, energía, motivación, sueño), registro de peso con gráfico histórico, hábitos con rachas, botón de compartir logros/rachas como tarjeta de imagen.
6. **Profile:** datos de cuenta, tarjeta de membresía (upgrade/gestionar), accesos a Growth (referidos, logros, retos), preferencias editables, cerrar sesión.

### 3.3 Flujo de personalización automática (segundo plano, invisible para el usuario)

Cada noche, sin intervención del usuario:
1. Se calculan `coaching_signals` (adherencia, tendencia de rendimiento, tendencia de peso, adherencia calórica, racha de saltos, riesgo de abandono, recomendación de descarga).
2. Se aplican hasta 4 tipos de adaptaciones automáticas (con cooldown de 14 días cada una): reducción de volumen (deload), incremento de volumen, ajuste de objetivos nutricionales, ajuste de tono del coach si el riesgo de abandono es alto.
3. Se evalúan logros pendientes y se desbloquean los que correspondan.
4. Se agenda una notificación relevante (recordatorio de entrenamiento, coaching diario, racha en riesgo, o reenganche si el riesgo es alto).
5. Cada 10 minutos, un job separado envía las notificaciones pendientes que ya llegaron a su hora.

### 3.4 Flujo de suscripción Premium

1. Usuario toca "Unlock Jack" (paywall) desde Coach, Voice, o Profile.
2. Se listan los paquetes disponibles (RevenueCat `Offerings`).
3. Usuario selecciona paquete → compra → polling de hasta 4 intentos (2s de intervalo) esperando que el webhook de RevenueCat actualice `subscriptions.status = 'active'` en Supabase.
4. Si el usuario fue referido y aún no se le había recompensado, el webhook marca el referido como `rewarded` y desbloquea el logro `first-referral` para el referente.

### 3.5 Flujo de referidos y retos

1. Cada usuario tiene un código de referido único (8 caracteres) generado automáticamente en el onboarding.
2. Comparte el código o el enlace; el nuevo usuario lo introduce en el registro (`?ref=CODE`).
3. Cuando el referido se suscribe a Premium por primera vez, el referido pasa a `completed` → `rewarded`, y se desbloquea el logro de referido para quien invitó.
4. Los retos (challenges) son públicos o privados; cualquier usuario puede crear uno, unirse, y el progreso se calcula en vivo (no se persiste) según el tipo: conteo de entrenamientos, racha de hábitos, pérdida de peso, o manual ("custom" → el propio usuario se marca como completado).

---

## 4. Todas las Pantallas Existentes (34 rutas)

### Árbol de rutas completo

```
/                                          — gate de redirección (sin UI)
/(auth)/sign-in
/(auth)/sign-up
/(auth)/forgot-password
/(onboarding)/about-you
/(onboarding)/goals
/(onboarding)/experience
/(onboarding)/about-jack
/(app)/(tabs)/dashboard
/(app)/(tabs)/workouts
/(app)/(tabs)/nutrition
/(app)/(tabs)/coach
/(app)/(tabs)/progress
/(app)/(tabs)/profile
/(app)/coach/voice
/(app)/coach/memories
/(app)/growth/referrals
/(app)/growth/achievements
/(app)/growth/challenges                  (lista)
/(app)/growth/challenges/new
/(app)/growth/challenges/[id]
/(app)/nutrition/add-food?mealType=...
/(app)/nutrition/new-food
/(app)/premium/paywall
/(app)/progress/measurements
/(app)/progress/new-habit
/(app)/workout/history
/(app)/workout/[logId]
```

### 4.1 Auth

**Sign In** (`/sign-in`)
- Campos: email, password.
- Estados: idle, pending, error (mensaje de la API).
- Acciones: "Sign in" → `signIn.mutate()`; enlace "Forgot password?"; enlace "Create an account".
- Validación: email válido requerido, password requerido.

**Sign Up** (`/sign-up`)
- Campos: nombre completo, email, password.
- Query param `ref` (código de referido) → se guarda en el store de onboarding al montar.
- Estados: formulario, éxito con verificación de email pendiente (si `signUp.data.session` es null), pending, error.
- Validación: nombre requerido; email válido; password ≥8 caracteres, ≥1 mayúscula, ≥1 dígito.

**Forgot Password** (`/forgot-password`)
- Campo: email.
- Estados: formulario, éxito (mensaje de confirmación), pending, error.

### 4.2 Onboarding (wizard de 4 pasos, con `ProgressDots`)

**About You** (`/about-you`) — paso 1/4
- Campos: nombre completo, fecha de nacimiento (máx. hoy), sexo (choice group), unidades (choice group, afecta la etiqueta de altura), altura (numérico, convertido a cm si es imperial).
- Guarda en `onboarding.store` y navega a `/goals`.

**Goals** (`/goals`) — paso 2/4
- Campos: tipo de objetivo, peso objetivo (opcional), nivel de actividad, entrenamientos/semana (1-7).
- Navega a `/experience`.

**Experience** (`/experience`) — paso 3/4
- Campos: nivel de experiencia, equipo disponible (multi-select), horario preferido, tono del coach.
- Navega a `/about-jack`.

**About Jack** (`/about-jack`) — paso 4/4
- Guard: si falta cualquier dato de los pasos anteriores en el store → redirige a `/about-you`.
- Campos: notas de lesiones (opcional, máx. 500), notas generales (opcional, máx. 500).
- Botón "Meet Jack" → `completeOnboarding.mutate()` con el payload completo → en éxito, resetea el store y redirige (vía auth gate) al Dashboard.
- Estados: pending, error.

### 4.3 Tabs principales (barra inferior de 6 pestañas)

**Dashboard** (`/dashboard`)
- Saludo dinámico según hora + nombre.
- Tarjeta "This week": conteo de entrenamientos completados esta semana.
- Tarjeta de insights (condicional a que existan `coaching_signals`):
  - Con señales: adherencia %, tendencia de rendimiento (texto legible), estado (riesgo de abandono legible), última adaptación (si existe).
  - Sin señales: mensaje "Jack is learning your patterns".

**Workouts** (`/workouts`)
- Sin programa: `EmptyState` "Let's build your plan" + botón "Generate my plan" (deshabilitado si falta perfil/objetivo/preferencias o está generando).
- Con programa: nombre del programa, botón "History" → `/workout/history`, lista de días con nombre, conteo de ejercicios, grupos musculares, botón "Start workout" → crea `workout_logs` y navega a `/workout/[logId]`.

**Nutrition** (`/nutrition`)
- Sin objetivos: `EmptyState` "Set up your nutrition" + botón "Set up my targets" → despliega un sheet inline pidiendo peso actual (Stepper 30-300, paso 0.5) → "Continue" registra el peso y genera los objetivos.
- Con objetivos: `MacroBar` × 4 (calorías, proteína, carbos, grasa) + 4 secciones de comidas (desayuno/comida/cena/snack) cada una con botón "Add" → `/nutrition/add-food?mealType=X`, lista de alimentos registrados con cantidad, calorías, y botón de eliminar.

**Coach** (`/coach`) — **Premium**
- No premium: `PaywallPrompt` "Unlock Jack".
- Premium: cabecera con iconos de micrófono (→ `/coach/voice`) y destellos (→ `/coach/memories`); lista de mensajes (`MessageBubble`) con `TypingIndicator` mientras se espera respuesta; input inferior multilinea + botón de enviar (circular, deshabilitado si vacío o pendiente).
- Auto-crea conversación si no existe una activa al montar.

**Progress** (`/progress`)
- Icono de compartir en la cabecera.
- Tarjeta de check-in diario: "Edit"/"Check in" → abre `CheckInSheet` (mood, energy, motivation escalas 1-5; sleep hours stepper; sleep quality escala 1-5).
- Tarjeta de peso: botón "Log weight" → sheet; último peso; `LineChart` histórico; enlace "Log body measurements" → `/progress/measurements`.
- Tarjeta de hábitos: botón "Add" → `/progress/new-habit`; lista de `HabitRow` con checkbox de completado hoy, racha, menú de archivar.
- Sheet de compartir: `ShareCard` con pérdida de peso o mejor racha de hábito, botón "Share" → captura imagen y comparte.

**Profile** (`/profile`)
- Avatar + nombre + email + miembro desde.
- `MembershipCard` (estado de suscripción, botón upgrade/gestionar, restaurar compras).
- Sección Growth: "Invite friends" → `/growth/referrals`; "Achievements" → `/growth/achievements`; "Challenges" → `/growth/challenges`.
- Tarjeta de objetivo (tipo, peso objetivo, actividad, entrenamientos/semana).
- Tarjeta de preferencias (experiencia, unidades, equipo, horario, tono, switch de notificaciones).
- Botón "Sign out" → sheet de confirmación → `signOut.mutate()`.

### 4.4 Coach — subpantallas

**Voice** (`/coach/voice`) — **Premium**
- No premium: `PaywallPrompt` + botón atrás.
- Premium: `VoiceOrb` central animado (estados: idle/listening/thinking/speaking) + texto de estado + último mensaje de usuario/Jack.
- Tap en el orbe: idle → inicia grabación; listening → detiene grabación, envía audio, pasa a thinking → al recibir respuesta reproduce audio (speaking) → vuelve a idle.

**Memories** (`/coach/memories`)
- Lista de memorias de IA agrupadas por tipo (injury, preference, favorite_exercise, disliked_exercise, motivation, achievement, recurring_question, general).
- Cada memoria tiene icono de papelera → sheet de confirmación "Forget this?" → elimina.
- Estado vacío: `EmptyState`.

### 4.5 Growth — subpantallas

**Referrals** (`/growth/referrals`)
- Código propio en texto grande; botones "Copy code" (feedback "Copied!" 2s) y "Share".
- Lista de referidos: conteo pendientes y recompensados.

**Achievements** (`/growth/achievements`)
- Grid 2 columnas de `AchievementBadge` (bloqueado/desbloqueado visualmente distinto).
- Tap en logro desbloqueado → sheet con `ShareCard` + botón "Share this achievement".

**Challenges — lista** (`/growth/challenges`)
- Sección "Your challenges" (creados/unidos) + sección "Discover" (públicos no unidos).
- Botón "+" → `/growth/challenges/new`. Tap en tarjeta → `/growth/challenges/[id]`.

**Challenges — crear** (`/growth/challenges/new`)
- Campos: nombre, descripción (opcional), tipo de reto, fecha inicio, fecha fin, visibilidad (público/privado).
- Al crear, el creador se une automáticamente como participante activo.

**Challenges — detalle** (`/growth/challenges/[id]`)
- Info: tipo, fechas, número de participantes.
- Si el usuario ya participa: progreso en vivo (calculado, no persistido) según el tipo de reto; si es tipo "custom" y no está completado, botón "Mark as complete".
- Si no participa: botón "Join challenge".
- Botón de compartir (`navigator.share` / Share API).

### 4.6 Nutrition — subpantallas

**Add Food** (`/nutrition/add-food?mealType=X`)
- Buscador con debounce (mínimo 2 caracteres) contra `food_items` (búsqueda `ILIKE`).
- Resultados en lista; tap abre sheet con stepper de porciones (0.5-20, paso 0.5) mostrando calorías/proteína recalculadas → "Add to meal".
- Enlace "Can't find it? Create a custom food" → `/nutrition/new-food`.

**New Food** (`/nutrition/new-food`)
- Campos: nombre, cantidad y unidad de porción, calorías, proteína, carbos, grasa (todos requeridos, numéricos ≥0 salvo nombre).

### 4.7 Premium

**Paywall** (`/premium/paywall`)
- Botón cerrar (arriba izquierda).
- Copy: "Unlock Jack" + 3 beneficios con checkmarks.
- Lista de `PackageCard` (paquetes de RevenueCat) seleccionables.
- Botón "Continue" (deshabilitado sin selección; texto "Finishing up…" durante polling) y "Restore purchases".

### 4.8 Progress — subpantallas

**Measurements** (`/progress/measurements`)
- Campos opcionales: pecho, cintura, cadera, brazo, muslo (todos numéricos, se puede dejar en blanco).
- Precarga con la última medición existente.

**New Habit** (`/progress/new-habit`)
- Campos: nombre, categoría/icono (choice group con iconos), frecuencia (diaria/semanal), y si es semanal, stepper de veces por semana (1-7).

### 4.9 Workout — subpantallas

**History** (`/workout/history`)
- Lista de sesiones pasadas: nombre, badge de estado (Completed/Skipped), fecha, esfuerzo percibido si existe.
- Vacío: `EmptyState`.

**Player** (`/workout/[logId]`)
- Si ya completado/saltado: mensaje + botón "Back to workouts".
- Estado de descanso: `RestTimer` con cuenta regresiva y botón "Skip".
- Estado de ejercicio activo: "Exercise X of Y", botón "End" (abre sheet de confirmación), nombre del ejercicio, "Set X of Y · target MIN-MAX reps", steppers de repeticiones y peso, botón "Log set".
- Estado de finalización: selector de esfuerzo percibido (5 opciones: Easy 2, Moderate 4, Challenging 6, Hard 8, Max effort 10) → "Finish workout".

---

## 5. Navegación Entre Pantallas

### 5.1 Guards por layout

| Layout | Condición de acceso | Redirección si no cumple |
|---|---|---|
| `/(auth)` | Solo `status === 'unauthenticated'` | `ready` → `/dashboard`; `onboarding` → `/about-you` |
| `/(onboarding)` | Solo `status === 'onboarding'` | `unauthenticated` → `/sign-in`; `ready` → `/dashboard` |
| `/(app)` | Solo `status === 'ready'` | `unauthenticated` → `/sign-in`; `onboarding` → `/about-you` |

`status` proviene de `useAuthGate()`: `'loading' | 'unauthenticated' | 'onboarding' | 'ready'`, derivado de `session` (Zustand) + `profiles.onboarding_completed` (React Query).

### 5.2 Barra de navegación inferior (6 tabs)

Orden: **Home** (Dashboard) → **Workouts** → **Nutrition** → **Coach** → **Progress** → **Profile**. Iconos Ionicons con variante outline (inactivo) y filled (activo).

### 5.3 Rutas fuera de tabs (push modal-like desde cualquier tab)

- Desde Profile: `/growth/referrals`, `/growth/achievements`, `/growth/challenges`.
- Desde Coach: `/coach/voice`, `/coach/memories`.
- Desde Nutrition: `/nutrition/add-food`, `/nutrition/new-food`.
- Desde Progress: `/progress/measurements`, `/progress/new-habit`.
- Desde Workouts: `/workout/history`, `/workout/[logId]`.
- Desde cualquier pantalla premium-gated: `/premium/paywall`.

### 5.4 Deep links / notificaciones

Tabla de enrutamiento por tipo de notificación push:

| `notification_type` | Ruta destino |
|---|---|
| `daily_coaching` | `/coach` |
| `workout_reminder` | `/workouts` |
| `habit_reminder` | `/progress` |
| `streak_risk` | `/progress` |
| `achievement_unlocked` | `/growth/achievements` |
| `re_engagement` | `/coach` |

---

## 6. Diseño Visual

### 6.1 Paleta de colores completa (tokens Tailwind)

```js
// Brand (indigo) — color primario de acción
brand: {
  50: '#EEF2FF', 100: '#E0E7FF', 200: '#C7D2FE', 300: '#A5B4FC',
  400: '#818CF8', 500: '#6366F1', 600: '#4F46E5', // ← primario
  700: '#4338CA', 800: '#3730A3', 900: '#312E81',
}

// Accent (naranja) — usado en marca secundaria
accent: { 400: '#FF8A65', 500: '#FF6B4A', 600: '#F4511E' }

// Semánticos
success: { 400: '#34D399', 500: '#10B981', 600: '#059669' }
warning: { 500: '#F59E0B' }
danger:  { 500: '#EF4444' }

// Fondo
background: { DEFAULT: '#FFFFFF', dark: '#0B0E14' }

// Superficies (tarjetas)
surface: { DEFAULT: '#F7F8FA', dark: '#161A23' }

// Bordes
border: { DEFAULT: '#E5E7EB', dark: '#262B36' }

// Texto
ink: {
  DEFAULT: '#11131A', dark: '#F4F5F7',
  muted: '#6B7280', 'muted-dark': '#9CA3AF',
}
```

**Modo oscuro:** basado en clase (`darkMode: 'class'`), sigue la preferencia del sistema (`prefers-color-scheme`). Cada color tiene su par `dark:` correspondiente.

### 6.2 Tipografía

- Familia: **Inter** (Google Fonts), pesos 400 (Regular), 500 (Medium), 600 (SemiBold), 700 (Bold).
- Tamaños usados: `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`, `text-5xl` (para valores destacados como temporizador, peso).

### 6.3 Iconografía

**Ionicons** (vía `@expo/vector-icons` en móvil; en web usar `react-icons/io5` o el paquete web de Ionicons) — variantes outline/filled según estado activo.

### 6.4 Espaciado y radios

- Padding de pantalla estándar: `px-6 py-4` (24px horizontal, 16px vertical).
- Radios: `rounded-2xl` (16px) para botones/inputs/tarjetas estándar; `rounded-3xl` (24px) para tarjetas grandes y el sheet (`rounded-t-3xl` solo arriba); `rounded-full` para círculos/pills.
- Alturas de controles: inputs/botones `h-12` (48px), botones grandes `h-14` (56px), botones stepper `h-10` (40px).

### 6.5 Iconografía de estado / animación

- **Botones:** escala de presión 0.97 en 100ms (Reanimated `withTiming` → en web: Framer Motion `whileTap={{ scale: 0.97 }}`).
- **Sheet (bottom sheet):** entrada con spring (damping 22, stiffness 220), umbral de descarte por arrastre 120px o velocidad 800px/s (en web: usar un componente de drawer/sheet de shadcn con animación equivalente, o Framer Motion `drag="y"`).
- **TypingIndicator:** 3 puntos con opacidad 0.3→1.0→0.3 en 400ms, desfasados 150ms entre sí.
- **VoiceOrb:** círculo interior/exterior con escala y opacidad animadas según estado (idle/listening/thinking/speaking), colores: idle/speaking = brand-600, listening = success-500, thinking = warning-500.
- **MacroBar / RestTimer:** relleno de barra de progreso animado (400ms para macros; duración = segundos×1000 lineal para el temporizador de descanso).

### 6.6 Configuración de marca / app shell

- Nombre: "Jack-AI-Coach", esquema de deep link `jackaicoach://`.
- Bundle ID iOS: `com.jackaicoach.app`; paquete Android: `com.jackaicoach.app`.
- Color de fondo del icono adaptativo Android: `#E6F4FE` (tinte claro de marca).
- `userInterfaceStyle: "automatic"` — sigue el tema del sistema.

---

## 7. Componentes Reutilizables (Design System)

### 7.1 Primitivos UI (`src/components/ui/`)

| Componente | Props clave | Comportamiento |
|---|---|---|
| **Screen** | `scroll?` | Wrapper de pantalla con safe-area, padding `px-6 py-4`, `KeyboardAvoidingView` en iOS |
| **Button** | `label`, `variant: 'primary'\|'secondary'\|'ghost'`, `size: 'md'\|'lg'`, `disabled?` | 3 variantes de color, 2 tamaños, animación de presión, `opacity-40` si deshabilitado |
| **Card** | `className?` | Contenedor `rounded-3xl border p-5` con fondo `surface` |
| **Avatar** | `name`, `size?` | Círculo con iniciales (máx. 2 letras), fondo `brand-600` |
| **Sheet** | `visible`, `onClose` | Modal inferior con backdrop, gesto de arrastre para descartar, `rounded-t-3xl` |
| **Stepper** | `value`, `onChange`, `min?`, `max?`, `step?`, `label?` | Botones −/valor/+ circulares |
| **TextField** | `control`, `name`, `label`, ...TextInputProps | Input integrado con React Hook Form, borde rojo en error |
| **DateField** | `control`, `name`, `label`, `maximumDate?` | Selector de fecha nativo (en web: `<input type="date">` o date-picker de shadcn) |
| **ScaleSelector** | `label`, `value`, `onChange`, `max?` | Fila de botones numéricos 1..max (rating tipo Likert) |
| **ChoiceGroup** | `control`, `name`, `label`, `options`, `multiple?` | Lista de opciones seleccionables (radio o checkbox), con descripción opcional |
| **EmptyState** | `icon`, `title`, `description`, `actionLabel?`, `onAction?` | Estado vacío estándar con icono circular, título, descripción, CTA opcional |
| **LineChart** | `data: {date, value}[]`, `height?`, `color?` | Gráfico de línea SVG simple con etiquetas min/max; requiere ≥2 puntos |
| **ProgressDots** | `total`, `currentIndex` | Indicador de progreso de wizard (barras horizontales) |

### 7.2 Componentes de dominio (`src/features/*/components/`)

| Componente | Dominio | Descripción |
|---|---|---|
| **MessageBubble** | coach | Burbuja de chat user/assistant, alineación y color según rol |
| **TypingIndicator** | coach | 3 puntos animados mientras Jack "escribe" |
| **VoiceOrb** | voice | Orbe animado con 4 estados visuales |
| **PaywallPrompt** | premium | Wrapper de `EmptyState` que enlaza al paywall |
| **PackageCard** | premium | Tarjeta seleccionable de paquete de suscripción |
| **MembershipCard** | premium | Tarjeta de estado de suscripción en Profile |
| **ShareCard** | growth | Tarjeta visual para capturar y compartir (logros, rachas, peso) |
| **ChallengeCard** | growth | Tarjeta de lista de retos |
| **AchievementBadge** | growth | Insignia en grid de logros, bloqueada/desbloqueada |
| **HabitRow** | habits | Fila de hábito con checkbox, racha, menú de archivar |
| **MacroBar** | nutrition | Barra de progreso de macro con animación de relleno |
| **RestTimer** | workouts | Temporizador de descanso con barra de progreso y skip |
| **CheckInSheet** | progress | Formulario de check-in diario dentro de un `Sheet` |

### 7.3 Componentes compartidos (no-UI)

- **ErrorBoundary**: captura errores de React, muestra `EmptyState` de recuperación.
- **OfflineBanner**: banner persistente superior cuando no hay conexión (`bg-warning-500`).

---

## 8. Base de Datos Supabase — Esquema Completo

> El esquema completo se reutiliza tal cual en la migración a Lovable, ya que Lovable se conecta al mismo proyecto Supabase (o a una copia con las mismas migraciones). A continuación el inventario completo por tabla.

### 8.1 Extensiones habilitadas

| Extensión | Schema | Propósito |
|---|---|---|
| `pgcrypto` | extensions | Generación de UUID, hashing |
| `vector` (pgvector) | extensions | Embeddings y búsqueda semántica (índice HNSW) |
| `pg_trgm` | extensions | Búsqueda de texto por trigramas (índice GIN) en `food_items.name` |
| `pg_cron` | extensions | Programación de jobs periódicos |
| `pg_net` | extensions | Cliente HTTP desde Postgres (para invocar Edge Functions desde cron) |

### 8.2 Funciones Postgres

**`set_updated_at()`** — trigger genérico que actualiza `updated_at = now()` en cada UPDATE. Usado en 20+ tablas.

**`handle_new_user()`** (`SECURITY DEFINER`) — trigger `AFTER INSERT ON auth.users`: crea automáticamente una fila en `profiles` (con `full_name` desde `raw_user_meta_data`) y una fila en `user_preferences` con valores por defecto.

**`match_ai_memory(p_user_id uuid, p_query_embedding vector(1536), p_match_count int default 5)`** — función SQL `STABLE` que retorna las memorias más similares (coseno) del usuario, activas y con embedding no nulo, ordenadas por distancia. Usada por `coach-chat`/`voice-chat` para recuperar contexto relevante.

### 8.3 Tablas (37 tablas)

#### Identidad

**`profiles`** (PK `id` = `auth.users.id`)
- `full_name text`, `display_name text`, `avatar_url text`, `date_of_birth date`, `sex text CHECK IN ('male','female','other','prefer_not_to_say')`, `height_cm numeric(5,1)`, `experience_level text CHECK IN ('beginner','intermediate','advanced') DEFAULT 'beginner'`, `onboarding_completed boolean NOT NULL DEFAULT false`, `timezone text NOT NULL DEFAULT 'UTC'`, `created_at`, `updated_at`.
- RLS: `select`/`update`/`insert` solo `auth.uid() = id`.

**`user_goals`** (PK `id`, FK `user_id → profiles`)
- `goal_type text CHECK IN ('lose_weight','gain_muscle','maintain','improve_endurance','general_health')`, `target_weight_kg numeric(5,1)`, `target_date date`, `activity_level text CHECK IN ('sedentary','light','moderate','active','very_active') DEFAULT 'moderate'`, `workouts_per_week smallint CHECK BETWEEN 1 AND 7 DEFAULT 3`, `is_active boolean DEFAULT true`.
- Índice único parcial: un solo goal activo por usuario.
- RLS: ALL `auth.uid() = user_id`.

**`user_preferences`** (PK `user_id → profiles`)
- `preferred_workout_time text CHECK IN ('morning','afternoon','evening','flexible') DEFAULT 'flexible'`, `equipment_access text[] DEFAULT '{bodyweight}'`, `units text CHECK IN ('metric','imperial') DEFAULT 'imperial'`, `coach_voice_enabled boolean DEFAULT true`, `coach_tone text CHECK IN ('encouraging','direct','playful') DEFAULT 'encouraging'`, `notification_opt_in boolean DEFAULT true`.
- RLS: ALL `auth.uid() = user_id`.

#### Entrenamientos

**`exercises`** (catálogo compartido, solo lectura autenticada)
- `name`, `slug UNIQUE`, `category CHECK IN ('strength','cardio','mobility','core','balance')`, `primary_muscle_group CHECK IN ('chest','back','legs','shoulders','arms','core','full_body','cardio')`, `equipment text[] DEFAULT '{bodyweight}'`, `difficulty CHECK IN ('beginner','intermediate','advanced') DEFAULT 'beginner'`, `instructions text`, `video_url`, `thumbnail_url`.
- Sembrado con 33 ejercicios (bodyweight, dumbbell, banda, barra, máquina).

**`workout_programs`** (FK `user_id`)
- `name`, `goal_type`, `status CHECK IN ('active','completed','archived') DEFAULT 'active'`, `source CHECK IN ('template','ai_generated','coach_adjusted') DEFAULT 'template'`, `start_date DEFAULT current_date`, `end_date`.

**`workout_days`** (FK `program_id`)
- `day_index smallint`, `name`, `day_of_week smallint CHECK 0..6`. Único `(program_id, day_index)`.

**`workout_day_exercises`** (FK `workout_day_id`, `exercise_id`)
- `order_index`, `target_sets DEFAULT 3`, `target_reps_min`, `target_reps_max`, `target_weight_kg`, `rest_seconds DEFAULT 60`.

**`workout_logs`** (FK `user_id`, `workout_day_id` nullable)
- `started_at DEFAULT now()`, `completed_at`, `status CHECK IN ('in_progress','completed','skipped') DEFAULT 'in_progress'`, `perceived_effort smallint CHECK 1..10`, `notes`.

**`workout_log_sets`** (FK `workout_log_id`, `exercise_id`)
- `set_index`, `reps_completed`, `weight_kg`, `duration_seconds`.

#### Nutrición

**`food_items`** (compartido + personalizado por usuario)
- `name`, `brand`, `serving_size_qty numeric DEFAULT 1`, `serving_size_unit DEFAULT 'g'`, `calories`, `protein_g`, `carbs_g`, `fat_g`, `fiber_g`, `is_custom boolean DEFAULT false`, `created_by → profiles`.
- Índice GIN trigram en `name` para búsqueda rápida.
- RLS: SELECT si `not is_custom OR created_by = auth.uid()`; INSERT/UPDATE/DELETE solo sobre los propios `is_custom = true`.
- Sembrado con 45 alimentos (proteínas, carbos, grasas, verduras, lácteos, frutas/varios).

**`meal_logs`** (FK `user_id`)
- `logged_at DEFAULT now()`, `meal_type CHECK IN ('breakfast','lunch','dinner','snack')`, `notes`.

**`meal_log_items`** (FK `meal_log_id`, `food_item_id`)
- `quantity numeric DEFAULT 1` (multiplicador de la porción).

**`nutrition_targets`** (FK `user_id`)
- `calories_target int`, `protein_target_g int`, `carbs_target_g int`, `fat_target_g int`, `effective_date DEFAULT current_date`, `source CHECK IN ('manual','ai_calculated') DEFAULT 'ai_calculated'`. Único `(user_id, effective_date)`.

#### Progreso

**`weight_logs`** (FK `user_id`) — `weight_kg numeric(5,1)`, `logged_at`.

**`body_measurements`** (FK `user_id`) — `chest_cm`, `waist_cm`, `hips_cm`, `arm_cm`, `thigh_cm`, `measured_at`.

**`progress_photos`** (FK `user_id`) — `storage_path`, `pose CHECK IN ('front','side','back')`, `taken_at`.

#### Hábitos

**`habits`** (FK `user_id`) — `name`, `icon`, `frequency CHECK IN ('daily','weekly') DEFAULT 'daily'`, `target_per_period smallint DEFAULT 1`, `is_active boolean DEFAULT true`.

**`habit_logs`** (FK `habit_id`) — `logged_date DEFAULT current_date`, `completed_at`. Único `(habit_id, logged_date)`.

#### Check-ins

**`daily_check_ins`** (FK `user_id`) — `check_in_date DEFAULT current_date`, `mood smallint CHECK 1..5`, `energy smallint CHECK 1..5`, `motivation smallint CHECK 1..5`, `sleep_hours numeric(3,1) CHECK 0..24`, `sleep_quality smallint CHECK 1..5`. Único `(user_id, check_in_date)`.

#### Memoria de IA / conversaciones

**`chat_conversations`** (FK `user_id`) — `channel CHECK IN ('text','voice') DEFAULT 'text'`, `started_at`, `ended_at`, `summary`.

**`chat_messages`** (FK `conversation_id`) — `role CHECK IN ('user','assistant','system')`, `content text NOT NULL`, `audio_url`.

**`voice_sessions`** (FK `conversation_id`, `user_id`) — `stt_provider DEFAULT 'openai_whisper'`, `tts_provider DEFAULT 'elevenlabs'`, `tts_voice_id`, `duration_seconds`, `started_at`, `ended_at`.

**`ai_memory`** (FK `user_id`, `superseded_by → ai_memory`, `source_conversation_id`)
- `memory_type CHECK IN ('injury','preference','favorite_exercise','disliked_exercise','motivation','achievement','recurring_question','general')`, `content text NOT NULL`, `embedding vector(1536)`, `confidence numeric(3,2) CHECK 0..1 DEFAULT 0.8`, `status CHECK IN ('active','superseded') DEFAULT 'active'`.
- Índice HNSW en `embedding` (`vector_cosine_ops`).

**`memory_summaries`** (FK `user_id`) — `period_start`, `period_end`, `summary text`.

#### Motor de personalización

**`coaching_signals`** (FK `user_id`)
- `computed_at`, `adherence_pct numeric CHECK 0..100`, `performance_trend CHECK IN ('improving','plateau','regressing')`, `weight_trend_delta_kg`, `calorie_adherence_pct CHECK 0..100`, `skipped_workouts_streak smallint DEFAULT 0`, `churn_risk CHECK IN ('low','medium','high') DEFAULT 'low'`, `deload_recommended boolean DEFAULT false`.
- RLS: solo SELECT del propio usuario (nunca INSERT/UPDATE por el cliente).

**`adaptation_events`** (FK `user_id`, `coaching_signal_id`)
- `event_type CHECK IN ('workout_volume_adjusted','nutrition_target_adjusted','deload_triggered','program_regenerated','tone_adjusted')`, `description text`, `payload jsonb DEFAULT '{}'`.
- RLS: solo SELECT del propio usuario.

#### Comercio

**`subscriptions`** (PK `user_id`)
- `revenuecat_app_user_id UNIQUE`, `product_id`, `entitlement_id`, `status CHECK IN ('active','trialing','expired','cancelled','billing_issue') DEFAULT 'expired'`, `store CHECK IN ('app_store','play_store')`, `current_period_start`, `current_period_end`, `will_renew boolean DEFAULT true`.
- RLS: solo SELECT del propio usuario (solo el webhook con service role escribe).

**`entitlement_events`** (FK `user_id` nullable) — `revenuecat_event_id UNIQUE` (idempotencia), `event_type`, `raw_payload jsonb`, `received_at`. Sin RLS de cliente (solo service role).

#### Crecimiento

**`referral_codes`** (FK `owner_id` UNIQUE) — `code text UNIQUE`.

**`referrals`** (FK `referral_code_id`, `referrer_id`, `referred_id` UNIQUE)
- `status CHECK IN ('pending','completed','rewarded') DEFAULT 'pending'`, `completed_at`, `reward_granted_at`.

**`achievements`** (catálogo global, lectura autenticada)
- `slug UNIQUE`, `name`, `description`, `icon`, `category CHECK IN ('workout','nutrition','streak','social','milestone')`, `criteria jsonb` (`{metric, threshold, [status]}`).
- Sembrado con 12 logros (ver tabla en sección 17).

**`user_achievements`** (FK `user_id`, `achievement_id`) — `unlocked_at`. Único `(user_id, achievement_id)`.

**`challenges`** (FK `created_by` nullable)
- `name`, `description`, `challenge_type CHECK IN ('workout_count','streak','weight_loss','custom')`, `start_date`, `end_date`, `is_public boolean DEFAULT true`.

**`challenge_participants`** (FK `challenge_id`, `user_id`, `invited_by` nullable)
- `status CHECK IN ('invited','active','completed') DEFAULT 'active'`, `progress jsonb DEFAULT '{}'`, `joined_at`. Único `(challenge_id, user_id)`.

**`share_events`** (FK `user_id`) — `share_type CHECK IN ('workout_complete','streak','weight_milestone','achievement','challenge_invite')`, `reference_id uuid`, `platform`, `shared_at`.

#### Engagement

**`push_tokens`** (FK `user_id`) — `expo_push_token text`, `device_type CHECK IN ('ios','android')`. Único `(user_id, expo_push_token)`.

**`notification_schedule`** (FK `user_id`)
- `notification_type CHECK IN ('daily_coaching','workout_reminder','habit_reminder','streak_risk','achievement_unlocked','re_engagement')`, `scheduled_for timestamptz`, `status CHECK IN ('pending','sent','cancelled') DEFAULT 'pending'`, `payload jsonb DEFAULT '{}'`.
- RLS: solo SELECT del propio usuario.

### 8.4 Cron jobs (pg_cron + pg_net)

| Job | Horario (UTC) | Endpoint |
|---|---|---|
| `personalization-engine-nightly` | `0 3 * * *` | `/functions/v1/personalization-engine` |
| `achievement-check-nightly` | `30 3 * * *` | `/functions/v1/achievement-check` |
| `notification-scheduler-nightly` | `0 4 * * *` | `/functions/v1/notification-scheduler` |
| `notification-dispatch-frequent` | `*/10 * * * *` | `/functions/v1/notification-dispatch` |

Todos autentican con el `service_role_key` almacenado en Supabase Vault y envían body `{}`.

---

## 9. Esquema SQL — Notas de Reproducción

El esquema completo vive en `supabase/migrations/0001` a `0019` y debe migrarse **tal cual** (no reescribir), incluyendo:
- Orden estricto de migraciones (dependencias entre extensiones → tablas → seeds → funciones RPC → cron).
- Todas las políticas RLS exactas (ver sección 8.3) — son la única capa de autorización a nivel de fila; el cliente Lovable **debe** usar la `anon key` + JWT de sesión para todas las operaciones directas a Postgres, nunca la `service_role_key` en el navegador.
- Los triggers `set_updated_at` en cada tabla con columna `updated_at`.
- El trigger `handle_new_user` en `auth.users` (aprovisiona `profiles` + `user_preferences` automáticamente al registrarse — **crítico**, sin esto el resto de la app falla).
- Los índices especiales: GIN trigram (`food_items.name`), HNSW vector (`ai_memory.embedding`).
- La función RPC `match_ai_memory`.
- Los 4 cron jobs con sus URLs desde Vault.

---

## 10. Autenticación

- Proveedor: **Supabase Auth**, email + password (sin OAuth social en la versión actual).
- Sesión persistida (en móvil: AsyncStorage; en web/Lovable: `localStorage` vía el propio Supabase JS SDK, comportamiento por defecto).
- Auto-refresh de token habilitado.
- `emailRedirectTo`: en móvil apunta al esquema `jackaicoach://`; en la versión web debe apuntar a la URL de la app (p. ej. `https://tuapp.lovable.app/`).
- Confirmación de email: actualmente en el entorno de desarrollo se usa `mailer_autoconfirm: true` como medida temporal (sin SMTP configurado); **para producción se debe configurar SMTP real y desactivar el autoconfirm**.
- Flujo de recuperación de contraseña: `resetPasswordForEmail(email)`.
- Cierre de sesión: `signOut()` (revoca sesión global).
- El *auth gate* (`useAuthGate`) es el único punto de verdad para decidir a qué grupo de rutas redirigir; se basa en: `session` (Zustand, poblado por el listener de `onAuthStateChange`) + `profiles.onboarding_completed` (React Query).

### Aprovisionamiento automático de usuario

Al registrarse, el trigger `handle_new_user()` crea automáticamente:
1. Una fila en `profiles` con `full_name` tomado de `raw_user_meta_data.full_name`.
2. Una fila en `user_preferences` con los valores por defecto.

No hay ningún paso manual de "crear perfil" en el cliente — sucede a nivel de base de datos, garantizado por el trigger.

---

## 11. Edge Functions (8 funciones + módulos compartidos)

Todas viven en `supabase/functions/`, runtime Deno, desplegadas vía `supabase functions deploy`. CORS habilitado (`Access-Control-Allow-Origin: *`, headers `authorization, x-client-info, apikey, content-type`, métodos `POST, OPTIONS`).

### 11.1 Módulos compartidos (`_shared/`)

- **`cors.ts`** — cabeceras CORS reutilizadas.
- **`supabaseClients.ts`** — `createAdminClient()` (service role, bypass RLS) y `createUserClient(authHeader)` (anon key + JWT del llamante, respeta RLS).
- **`openai.ts`** — wrapper de OpenAI: `chatCompletion()` (modelo `gpt-4o`, soporta `tools`/`tool_choice`), `embedText()` (`text-embedding-3-small`), `transcribeAudio()` (`whisper-1`, multipart/form-data).
- **`elevenlabs.ts`** — `synthesizeSpeech(text)`: POST a `https://api.elevenlabs.io/v1/text-to-speech/{voiceId}`, modelo `eleven_turbo_v2_5`, voz por defecto `pNInz6obpgDQGcFmaJgB` ("Adam"), `voice_settings: { stability: 0.5, similarity_boost: 0.75 }`.
- **`expoPush.ts`** — `sendExpoPushNotifications()`, batches de 100 hacia `https://exp.host/--/api/v2/push/send`. *(En la versión web, sustituir por Web Push API o mantener solo como servicio para clientes móviles si existieran en paralelo)*.
- **`jackAssistant.ts`** — el corazón del Coach IA (ver sección 13).
- **`nutritionCalculator.ts`** — versión Deno idéntica a la del cliente (ver sección 15).
- **`streaks.ts`** — versión Deno idéntica a la del cliente (ver sección 16).

### 11.2 `complete-onboarding`

- **Auth:** JWT de usuario.
- **Payload:** perfil, objetivo, preferencias, notas, código de referido opcional (ver Zod schema completo en sección 12.1 del bloque de onboarding, reproducido abajo).
- **Nunca llama a OpenAI.**
- **Flujo:** UPDATE `profiles` (marca `onboarding_completed=true`) → INSERT `user_goals` → UPDATE `user_preferences` → best-effort INSERT `ai_memory` (con `embedding = null`, tipo `injury`/`general` según las notas) → best-effort generación de código de referido propio (reintenta hasta 3 veces) → best-effort atribución de referido entrante si `referralCode` fue provisto.
- **Respuesta:** `{ success: true }` (200) o `{ error }` (400/401).

```typescript
const payloadSchema = z.object({
  profile: z.object({
    fullName: z.string().trim().min(1),
    dateOfBirth: z.string(),
    sex: z.enum(['male', 'female', 'other', 'prefer_not_to_say']),
    heightCm: z.number().positive(),
    experienceLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  }),
  goal: z.object({
    goalType: z.enum(['lose_weight', 'gain_muscle', 'maintain', 'improve_endurance', 'general_health']),
    targetWeightKg: z.number().positive().optional(),
    activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active', 'very_active']),
    workoutsPerWeek: z.number().int().min(1).max(7),
  }),
  preferences: z.object({
    units: z.enum(['metric', 'imperial']),
    equipmentAccess: z.array(z.string()).min(1),
    preferredWorkoutTime: z.enum(['morning', 'afternoon', 'evening', 'flexible']),
    coachTone: z.enum(['encouraging', 'direct', 'playful']),
  }),
  notes: z.object({
    injuries: z.string().trim().max(500).optional(),
    general: z.string().trim().max(500).optional(),
  }),
  referralCode: z.string().trim().optional(),
});
```

### 11.3 `coach-chat`

- **Auth:** JWT de usuario.
- **Payload:** `{ conversationId: uuid, message: string(1-2000) }`.
- **Flujo:** verifica que la conversación pertenece al usuario → delega en `generateJackReply()` (módulo compartido) → responde `{ conversationId, assistantMessage }`.
- **Errores:** 401 (sin/JWT inválido), 404 (conversación no encontrada/no propia), 400 (validación u otro error).

### 11.4 `voice-chat`

- **Auth:** JWT de usuario.
- **Payload:** `multipart/form-data` con `conversationId` (uuid) y `audio` (archivo, típicamente `.m4a`/`.webm`).
- **Flujo:** transcribe con Whisper (`transcribeAudio`) → si transcript vacío, 422 "Didn't catch that — try again." → `generateJackReply()` con el texto transcrito → sintetiza voz con ElevenLabs (`synthesizeSpeech`) → convierte a base64 → responde `{ conversationId, transcript, assistantMessage, audioBase64 }`.
- **Errores:** 401, 404, 422 (sin transcripción), 400 (otros).

### 11.5 `personalization-engine`

- **Auth:** `Bearer {SUPABASE_SERVICE_ROLE_KEY}` — solo invocable por cron/servidor.
- **Payload opcional:** `{ userId? }` (si se omite, corre para todos los usuarios con onboarding completo).
- **Lógica completa en sección 20.**

### 11.6 `achievement-check`

- **Auth:** service role.
- **Payload opcional:** `{ userId? }`.
- **Lógica completa en sección 17.**

### 11.7 `notification-scheduler`

- **Auth:** service role.
- **Lógica completa en sección 21.1.**

### 11.8 `notification-dispatch`

- **Auth:** service role.
- **Sin payload.**
- **Lógica completa en sección 21.2.**

### 11.9 `revenuecat-webhook`

- **Auth:** verificación de firma HMAC-SHA256 (`X-RevenueCat-Webhook-Signature: t={timestamp},v1={hex}`), tolerancia ±300s, sobre `REVENUECAT_WEBHOOK_SECRET`. `verify_jwt=false` en `supabase/config.toml`.
- **Lógica completa en sección 18.2.**

---

## 12. Integración con OpenAI

### 12.1 Modelos utilizados

| Uso | Modelo | Endpoint |
|---|---|---|
| Chat conversacional (Coach) | `gpt-4o` | `https://api.openai.com/v1/chat/completions` |
| Embeddings (memoria semántica) | `text-embedding-3-small` | `https://api.openai.com/v1/embeddings` |
| Transcripción de voz | `whisper-1` | `https://api.openai.com/v1/audio/transcriptions` |

### 12.2 Dónde se llama a OpenAI (y dónde explícitamente NO)

| Función | ¿Llama a OpenAI? |
|---|---|
| `complete-onboarding` | **No** — 100% determinista |
| `coach-chat` | **Sí** — chat completions + embeddings |
| `voice-chat` | **Sí** — whisper + chat completions + embeddings |
| `personalization-engine` | **No** — cálculos deterministas |
| `achievement-check` | **No** — cálculos deterministas |
| `notification-scheduler` | **No** — mensajes de plantilla fijos |
| `notification-dispatch` | **No** |
| `revenuecat-webhook` | **No** |
| Generador de plan de entrenamiento (cliente) | **No** — algoritmo determinista |
| Calculadora de objetivos nutricionales (cliente) | **No** — fórmula Mifflin-St Jeor |

**Esta separación es la regla de negocio más importante del producto y debe preservarse exactamente en la migración: la app debe ser 100% funcional (entrenamientos, nutrición, hábitos, progreso, logros, retos) sin que `OPENAI_API_KEY` esté siquiera configurada. Solo el Coach IA (texto/voz) deja de funcionar sin esa key.**

### 12.3 Backfill perezoso de embeddings

Las notas de onboarding se guardan en `ai_memory` con `embedding = null`. La primera vez que el usuario habla con Jack (`generateJackReply`), antes de la búsqueda semántica se ejecuta `backfillMemoryEmbeddings()`: toma hasta 10 memorias sin embedding del usuario y las embebe una a una. Esto asegura que el costo de embeddings solo se paga cuando el usuario realmente usa el Coach IA.

---

## 13. Flujo del Coach IA (`generateJackReply`, en `_shared/jackAssistant.ts`)

Compartido entre `coach-chat` y `voice-chat` para evitar divergencia de lógica.

**Constantes:**
```typescript
MEMORY_TYPES = ['injury','preference','favorite_exercise','disliked_exercise','motivation','achievement','recurring_question','general']
SUPERSEDE_SIMILARITY_THRESHOLD = 0.92
HISTORY_LIMIT = 20
MEMORY_MATCH_COUNT = 5
EMBEDDING_BACKFILL_LIMIT = 10
```

**Pasos (`generateJackReply(admin, userId, conversationId, userMessage)`):**

1. **Insertar mensaje del usuario** en `chat_messages` (`role='user'`).
2. **Ensamblar contexto en paralelo:**
   - Perfil (`full_name`, `experience_level`).
   - Objetivo activo (`goal_type`, `activity_level`, `workouts_per_week`).
   - Últimos 20 mensajes de la conversación (orden cronológico).
   - Última fila de `coaching_signals` (adherencia, tendencia, delta de peso, adherencia calórica, riesgo de abandono).
   - Últimos 3 `adaptation_events`.
   - Embedding del mensaje del usuario (`text-embedding-3-small`).
3. **Backfill de embeddings** pendientes del usuario (hasta 10, ver 12.3).
4. **Búsqueda vectorial:** RPC `match_ai_memory` con el embedding del mensaje → hasta 5 memorias similares.
5. **Construcción del system prompt** (`buildSystemPrompt`):
   - Personalidad fija: amigable, calmada, motivadora.
   - Detalles del perfil (nombre, objetivo, experiencia, frecuencia).
   - Líneas de memoria (`- (tipo) contenido`).
   - Sección de señales de coaching (adherencia %, tendencia, delta de peso, adherencia nutricional, riesgo) o texto placeholder si el usuario es nuevo.
   - Adaptaciones recientes (o "(none recently)").
   - Instrucción de usar la tool `remember_fact` para hechos dignos de recordar.
   - Instrucción de responder de forma conversacional y breve (apta para voz).
6. **Primera llamada a OpenAI** (`gpt-4o`):
   - `messages`: `[system, ...historial]`.
   - `tools`: definición de `remember_fact(memory_type, content)`.
7. **Procesar tool calls** si existen: para cada `remember_fact`, `saveMemoryFact()`:
   - Embebe el contenido.
   - INSERT en `ai_memory` (`confidence=0.85`, `source_conversation_id`).
   - Búsqueda de memorias similares (umbral >0.92) y las marca `superseded`.
8. **Segunda llamada a OpenAI** si hubo tool calls (con los resultados de las tools añadidos al historial).
9. **Insertar mensaje del asistente** en `chat_messages` (`role='assistant'`).
10. **Retorna** la fila del mensaje del asistente.

**Tablas leídas:** `profiles`, `user_goals`, `chat_messages`, `coaching_signals`, `adaptation_events`, `ai_memory` (vía RPC).
**Tablas escritas:** `chat_messages` (usuario y asistente), `ai_memory` (nuevos hechos).

---

## 14. Generación del Plan de Entrenamiento (determinista, sin IA)

**Ubicación:** `src/services/workouts/programGenerator.ts` (cliente) — no hay versión server-side; se ejecuta enteramente en el navegador/app y luego se persiste vía inserts directos a Supabase.

### Input / Output

```typescript
interface GenerateProgramInput {
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  workoutsPerWeek: number;              // 1-7
  equipmentAccess: string[];
  goalType: GoalType;
  exercises: Exercise[];                // catálogo completo cargado antes
}
interface GeneratedProgram { name: string; days: GeneratedDay[] }
interface GeneratedDay { name: string; dayIndex: number; exercises: GeneratedExercisePrescription[] }
interface GeneratedExercisePrescription {
  exerciseId: string; orderIndex: number; targetSets: number;
  targetRepsMin: number; targetRepsMax: number; restSeconds: number;
}
```

### Algoritmo exacto

1. **Filtro de dificultad permitida por nivel:**
```typescript
DIFFICULTY_ALLOWLIST = {
  beginner: ['beginner'],
  intermediate: ['beginner', 'intermediate'],
  advanced: ['beginner', 'intermediate', 'advanced'],
}
```

2. **Prescripción de series/repeticiones/descanso por objetivo:**
```typescript
PRESCRIPTIONS = {
  lose_weight:        { sets: 3, repsMin: 12, repsMax: 15, restSeconds: 45 },
  general_health:      { sets: 3, repsMin: 12, repsMax: 15, restSeconds: 45 },
  gain_muscle:         { sets: 4, repsMin: 8,  repsMax: 10, restSeconds: 90 },
  improve_endurance:   { sets: 3, repsMin: 15, repsMax: 20, restSeconds: 30 },
  maintain:            { sets: 3, repsMin: 10, repsMax: 12, restSeconds: 60 },
}
```

3. **Selección de split según frecuencia semanal:**

| Días/semana | Split |
|---|---|
| 1-2 | Full Body (repetido) |
| 3 | Full Body × 3 |
| 4 | Upper / Lower / Upper / Lower |
| 5 | Push / Pull / Legs / Upper / Lower |
| 6 | Push / Pull / Legs × 2 |
| 7+ | Push / Pull / Legs × 2 + Core & Cardio |

4. **Arquetipos de día (grupos musculares y cantidad de ejercicios):**

| Arquetipo | Grupos musculares | # ejercicios |
|---|---|---|
| Full Body | chest, back, legs, shoulders, core | 5 |
| Upper | chest, back, shoulders, arms | 5 |
| Lower | legs, core | 4 |
| Push | chest, shoulders, arms | 4 |
| Pull | back, arms | 4 |
| Legs | legs, core | 4 |
| Core & Cardio | core, cardio | 4 |

5. **Selección de ejercicios:** para cada grupo muscular del día, se prefiere un ejercicio no usado aún en **todo el programa**, luego uno no usado en el **día actual**; debe cumplir con el equipo disponible o ser de peso corporal (`bodyweight`). Hay un tope de intentos (`exerciseCount × muscleGroups.length × 2`) para evitar bucles infinitos si el catálogo es insuficiente. Días repetidos del mismo arquetipo se nombran "Full Body A", "Full Body B", etc.

6. **Persistencia:** al confirmar, el cliente inserta: 1 fila en `workout_programs` (`source='template'`) → N filas en `workout_days` → M filas en `workout_day_exercises` (una por ejercicio prescrito).

---

## 15. Generación del Plan Nutricional (determinista, sin IA)

**Ubicación:** `src/services/nutrition/targetsCalculator.ts` (cliente) — y una copia idéntica en `supabase/functions/_shared/nutritionCalculator.ts` (Deno, usada por `personalization-engine` para reajustes automáticos).

### Fórmula exacta (Mifflin-St Jeor)

```typescript
interface CalculateTargetsInput {
  sex: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  dateOfBirth: string;
  heightCm: number;
  weightKg: number;
  activityLevel: 'sedentary'|'light'|'moderate'|'active'|'very_active';
  goalType: 'lose_weight'|'gain_muscle'|'maintain'|'improve_endurance'|'general_health';
}
interface CalculatedTargets {
  caloriesTarget: number; proteinTargetG: number; carbsTargetG: number; fatTargetG: number;
}
```

1. **Edad:** calculada desde `dateOfBirth` hasta hoy (con ajuste de cumpleaños).
2. **BMR (Mifflin-St Jeor):**
   - Hombre: `10×peso + 6.25×altura − 5×edad + 5`
   - Mujer: `10×peso + 6.25×altura − 5×edad − 161`
   - Otro / prefiere no decir: promedio de ambas fórmulas.
3. **TDEE:** `BMR × multiplicador de actividad`
   - `{ sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 }`
4. **Calorías objetivo:** `max(1200, round(TDEE + ajuste_por_objetivo))`
   - `{ lose_weight: -500, gain_muscle: +300, maintain: 0, general_health: 0, improve_endurance: 0 }`
5. **Proteína:** `round(peso_kg × gramos_por_kg_según_objetivo)`
   - `{ lose_weight: 2.0, gain_muscle: 2.0, maintain: 1.6, general_health: 1.6, improve_endurance: 1.6 }`
6. **Grasa:** `round((calorías × 0.25) / 9)` — 25% de las calorías, 9 kcal/g.
7. **Carbohidratos:** `max(0, round((calorías − proteína_kcal − grasa_kcal) / 4))` — el resto, 4 kcal/g.

**Persistencia:** UPSERT en `nutrition_targets` con `onConflict: (user_id, effective_date)`, `source='ai_calculated'` (el nombre del campo dice "ai" por legado, pero **no involucra IA** — es puramente la fórmula anterior).

---

## 16. Historial

### 16.1 Historial de entrenamientos (`/workout/history`)

Lista todos los `workout_logs` con `status IN ('completed','skipped')`, ordenados por `started_at DESC`, mostrando nombre del día (join con `workout_days`), badge de estado, fecha larga, y esfuerzo percibido si existe.

### 16.2 Historial de peso

`useWeightHistory(days=90)` — todos los `weight_logs` de los últimos 90 días, orden ascendente, graficados con `LineChart`.

### 16.3 Historial de conversación

`useConversationMessages(conversationId)` — hasta 200 mensajes por conversación, orden cronológico ascendente.

### 16.4 Historial de hábitos

`useHabitsWithStreaks` usa una ventana de 90 días de `habit_logs` para calcular rachas (ver sección 19).

---

## 17. Dashboard

**Fuente de datos:**
- `useProfile()` → nombre para el saludo.
- `useWeeklyWorkoutCount()` → `COUNT(workout_logs) WHERE status='completed' AND started_at >= inicio_de_semana`.
- `useLatestCoachingSignals()` → última fila de `coaching_signals` (puede no existir aún para usuarios nuevos).
- `useRecentAdaptations(1)` → última fila de `adaptation_events`.

**Reglas de presentación:**
- Saludo dinámico: "Good morning/afternoon/evening, {firstName}" según la hora local.
- "This week": singular/plural correcto ("1 workout completed" vs "N workouts completed").
- Tarjeta de insights: si no hay `coaching_signals` (usuario aún no ha pasado una noche de cálculo), se muestra el placeholder "Jack is learning your patterns". Si existen, se traducen los valores crudos a texto legible:
  - `performance_trend`: `improving` → "Trending up"; `plateau` → "Holding steady"; `regressing` → "Trending down"; ausente → "Not enough data yet".
  - `churn_risk`: `low` → "On track"; `medium` → "Slipping a bit"; `high` → "Needs attention".
  - Adaptación reciente: si existe, se muestra su `description` (texto ya generado por `personalization-engine`, ver sección 20.2).

---

## 18. Premium

### 18.1 Definición de "premium"

`isPremium = subscriptions.status === 'active' || subscriptions.status === 'trialing'`. Se lee **de la tabla Postgres**, no directamente del SDK de RevenueCat (la tabla se mantiene sincronizada por el webhook — ver 18.2). Esto permite que el estado premium sea correcto incluso si el usuario cambia de dispositivo.

### 18.2 Sincronización de identidad RevenueCat

`usePurchasesSync`: en el primer login del usuario en la sesión de la app, llama `Purchases.configure({ apiKey, appUserID: userId })`; en logins subsecuentes usa `Purchases.logIn(userId)`; al cerrar sesión, `Purchases.logOut()`.

### 18.3 Pantallas gated

`Coach` (tab), `Voice` (`/coach/voice`) — ambas muestran `PaywallPrompt` si `!isPremium`, que enlaza a `/premium/paywall`.

### 18.4 Flujo de compra

1. `useOfferings()` obtiene `Offerings.current.availablePackages` (caché 5 min).
2. Usuario selecciona un `PackageCard`.
3. `usePurchasePackage().mutate(pkg)` → tras éxito, se invalida `['subscription', userId]` y se hace *polling* de hasta 4 intentos / 2s de intervalo esperando a que el webhook actualice el estado a `active` en Postgres, antes de cerrar el paywall.
4. `useRestorePurchases().mutate()` sigue el mismo patrón de polling.

**Nota para Lovable/web:** RevenueCat no tiene SDK nativo para navegador tradicional del mismo modo que en móvil; para la versión web se recomienda usar **RevenueCat Web Billing** (si el proyecto ya está configurado en RevenueCat) o migrar el checkout a **Stripe** manteniendo la misma tabla `subscriptions` como la fuente de verdad, adaptando el webhook (`revenuecat-webhook` → o un nuevo `stripe-webhook` con lógica equivalente de mapeo de eventos a `status`).

---

## 19. Reglas de Negocio Completas

### 19.1 Rachas de hábitos (`src/features/habits/streaks.ts`, duplicado en Deno)

**`calculateDailyStreak(loggedDates, today?)`:** cuenta días consecutivos terminando hoy. Si hoy aún no está registrado, no rompe la racha (el día no ha terminado) — cuenta desde ayer hacia atrás. Se detiene en el primer día sin registro.

**`calculateWeeklyStreak(loggedDates, today?)`:** cuenta semanas consecutivas con ≥1 registro, terminando en la semana actual. Si la semana actual está vacía, cuenta desde la semana anterior.

**`countLogsThisWeek(loggedDates, today?)`:** cuenta registros desde el inicio de la semana actual.

### 19.2 Progreso de retos (`useChallengeProgress`, calculado en vivo, no persistido)

| `challenge_type` | Cálculo | Etiqueta |
|---|---|---|
| `workout_count` | `COUNT(workout_logs) WHERE status='completed' AND started_at BETWEEN start_date AND end_date` | "Workouts completed" |
| `streak` | Racha diaria máxima actual entre todos los hábitos del usuario | "Longest current habit streak (days)" |
| `weight_loss` | `peso_más_antiguo − peso_más_reciente` en el rango de fechas, redondeado a 0.1 kg | "Weight lost so far (kg)" |
| `custom` | Sin valor numérico; el usuario se marca manualmente como completado | "Mark yourself complete when you've met the goal." |

### 19.3 Catálogo de logros (12 logros sembrados)

| Slug | Nombre | Categoría | Métrica / Umbral |
|---|---|---|---|
| `first-workout` | First Rep | workout | `workout_count ≥ 1` |
| `workout-5` | Getting Started | workout | `workout_count ≥ 5` |
| `workout-25` | Committed | workout | `workout_count ≥ 25` |
| `workout-100` | Iron Will | workout | `workout_count ≥ 100` |
| `streak-7` | One Week Strong | streak | `habit_streak_days ≥ 7` |
| `streak-30` | Habit Master | streak | `habit_streak_days ≥ 30` |
| `nutrition-streak-7` | Fueled Up | nutrition | `nutrition_streak_days ≥ 7` |
| `nutrition-streak-30` | Nutrition Pro | nutrition | `nutrition_streak_days ≥ 30` |
| `first-referral` | Bring a Friend | social | `referral_count ≥ 1` con `status='rewarded'` |
| `referral-3` | Community Builder | social | `referral_count ≥ 3` con `status='rewarded'` |
| `weight-loss-2` | Momentum | milestone | `weight_loss_kg ≥ 2` |
| `weight-loss-5` | Transformation | milestone | `weight_loss_kg ≥ 5` |

`first-referral` se desbloquea inmediatamente desde `revenuecat-webhook` en el momento en que se recompensa el primer referido; los demás (incluyendo `referral-3`) se evalúan nocturnamente por `achievement-check`.

### 19.4 Mapeo de eventos de RevenueCat a estado de suscripción

```typescript
ACTIVE_EVENT_TYPES = new Set([
  'INITIAL_PURCHASE','RENEWAL','UNCANCELLATION','PRODUCT_CHANGE',
  'SUBSCRIPTION_EXTENDED','NON_RENEWING_PURCHASE','TEMPORARY_ENTITLEMENT_GRANT'
]) // → status = 'active'
'CANCELLATION'    // → status = 'cancelled'
'EXPIRATION'      // → status = 'expired'
'BILLING_ISSUE'   // → status = 'billing_issue'
// otros tipos → no se actualiza el estado
```

Store: `APP_STORE → 'app_store'`, `PLAY_STORE → 'play_store'`, otro → `null`.

### 19.5 Referidos

- Un usuario referido solo puede tener **un** referente (`referred_id UNIQUE`).
- El estado avanza `pending → rewarded` cuando el webhook detecta que el referido activó una suscripción por primera vez (`status='active'` recién puesto).
- El código propio se genera una sola vez en `complete-onboarding` (reintenta hasta 3 veces ante colisión).

---

## 20. Estados de Cada Pantalla y Errores Manejados

> Ver también la sección 4 (todas las pantallas) donde cada estado visual está descrito por pantalla. Resumen consolidado de patrones de estado y error:

### 20.1 Patrón estándar de estados por pantalla con datos remotos

1. **Loading** — `ActivityIndicator` centrado (o skeleton) mientras `isLoading` de React Query es `true`.
2. **Empty** — `EmptyState` con icono, título, descripción, y CTA opcional cuando la query resuelve pero sin datos (p. ej. sin programa de entrenamiento, sin objetivos nutricionales, sin hábitos, sin logros desbloqueados, sin historial).
3. **Loaded** — contenido normal.
4. **Error (queries):** en general no hay una UI de error dedicada por pantalla — React Query reintenta 2 veces automáticamente; los errores de red se cubren con el `OfflineBanner` global.
5. **Error (mutations):** patrón consistente: `mutation.isError` → se muestra el mensaje de error debajo del formulario/acción (texto rojo, `text-danger-500`). Ejemplos: sign-in, sign-up, forgot-password, complete-onboarding, create-challenge, purchase, restore purchases, membership card.
6. **Pending (mutations):** botones deshabilitados y/o texto cambia (p. ej. "Building your plan…", "Calculating…", "Finishing up…", "Sharing…").

### 20.2 Errores explícitos de Edge Functions (HTTP)

| Código | Cuándo | Funciones afectadas |
|---|---|---|
| 401 | Falta `Authorization` o JWT inválido/expirado | Todas las de usuario (`coach-chat`, `voice-chat`, `complete-onboarding`) |
| 401 | `Authorization` no coincide con `service_role_key` | Funciones de servidor (`personalization-engine`, `achievement-check`, `notification-scheduler`, `notification-dispatch`) |
| 401 | Firma HMAC inválida | `revenuecat-webhook` |
| 404 | Conversación no existe o no pertenece al usuario | `coach-chat`, `voice-chat` |
| 422 | Transcripción de audio vacía ("Didn't catch that — try again.") | `voice-chat` |
| 400 | Validación Zod fallida u otro error no controlado | Todas |
| 200 con `duplicate: true` | Evento de RevenueCat ya procesado (idempotencia) | `revenuecat-webhook` |

### 20.3 Errores de UI específicos por pantalla

- **Sign In / Sign Up / Forgot Password:** mensaje de error de Supabase Auth mostrado tal cual bajo el formulario.
- **About Jack (onboarding):** si `completeOnboarding` falla, se muestra el error y el usuario permanece en la pantalla (no se resetea el store, para no perder los datos ingresados).
- **Nutrition (add-food / new-food):** validación de campos numéricos antes de habilitar el submit.
- **Paywall:** `purchase.isError` muestra mensaje bajo los paquetes; el botón "Continue" permanece deshabilitado sin selección.
- **Workout Player:** si el workout ya estaba `completed`/`skipped` al entrar (navegación directa a una URL vieja), se muestra un mensaje y botón para volver, en vez de reabrir la sesión.
- **ErrorBoundary global:** cualquier error de renderizado no capturado localmente cae aquí — `EmptyState` con "Something went wrong" + botón "Try again" que resetea el boundary.
- **OfflineBanner:** banner persistente (no descartable) cuando `NetInfo`/`navigator.onLine` reporta desconexión; mensaje: "You're offline — showing saved data, some features are limited."

---

## 21. Motor de Personalización — Lógica Completa

### 21.1 `personalization-engine` (nightly, 03:00 UTC)

Constantes: `RECENT_WINDOW_DAYS = 7`, `TREND_WINDOW_DAYS = 28`.

**Parte A — Cálculo de señales (`coaching_signals`):**

- **Adherencia %:** `min(100, round(entrenamientos_completados_últimos_7_días / workouts_per_week × 100))`.
- **Racha de saltos:** de los últimos 10 `workout_logs`, cuenta consecutivos `skipped` desde el más reciente hasta el primer `completed`.
- **Tendencia de peso (28 días):** `round((peso_más_reciente − peso_más_antiguo) × 10) / 10`.
- **Adherencia calórica % (7 días):** para cada día con objetivo definido, `score = actual==0 ? 0 : max(0, 100 − (|actual−objetivo|/objetivo)×100)`; resultado = promedio redondeado.
- **Tendencia de rendimiento (28 días):** de los 6 `workout_logs` completados más recientes (mínimo 4 requeridos, si no `null`): volumen por sesión = `Σ(reps_completadas × peso_kg)`; compara promedio de las 2 más recientes vs promedio de las sesiones 2-4. `> ×1.05` → `improving`; `< ×0.9` → `regressing`; si no, `plateau`.
- **Riesgo de abandono:** basado en días desde la última actividad (máximo entre workout/comida/check-in/hábito más reciente) y adherencia: `>10 días` o `<25%` → `high`; `>5 días` o `<50%` → `medium`; si no, `low`.
- **Recomendación de descarga (deload):** `performance_trend == 'regressing'` Y (`energía_promedio_5_check-ins < 2.5` O `esfuerzo_promedio_7_días ≥ 8`).

Se inserta una nueva fila en `coaching_signals` con todo lo anterior.

**Parte B — Adaptaciones automáticas (cada una con cooldown de 14 días desde el último evento del mismo tipo):**

1. **Deload:** si `deload_recommended` y no hay deload en los últimos 14 días → reduce `target_sets` de todos los ejercicios del programa activo en 20% (`max(1, round(sets × 0.8))`) → registra `adaptation_events` tipo `deload_triggered`.
2. **Incremento de volumen:** si `performance_trend == 'improving'` y sin señales de lesión (memoria tipo `injury`) y sin ajuste en 14 días → `+1 set` por ejercicio, tope 6 → `workout_volume_adjusted`.
3. **Ajuste nutricional:** si el perfil está completo y hay tendencia de peso: `lose_weight` sin perder ritmo (`delta ≥ -0.2`) → dirección `-1`; `gain_muscle` sin ganar (`delta ≤ 0.2`) → dirección `+1`. Si aplica y sin ajuste en 14 días: recalcula objetivos con la fórmula de la sección 15 usando el último peso registrado, ajusta calorías `± 150` según dirección, UPSERT `nutrition_targets` → `nutrition_target_adjusted`.
4. **Ajuste de tono:** si `churn_risk == 'high'` y `coach_tone != 'encouraging'` → cambia `user_preferences.coach_tone = 'encouraging'` → `tone_adjusted`.

### 21.2 `notification-scheduler` (nightly, 04:00 UTC) y `notification-dispatch` (cada 10 min)

**Scheduler — constantes:**
```
STREAK_RISK_THRESHOLD_DAYS = 3
WORKOUT_REMINDER_ADHERENCE_THRESHOLD = 70
RE_ENGAGEMENT_DEDUPE_DAYS = 3
Horas preferidas (UTC): morning=8, afternoon=13, evening=18, flexible=10
HABIT_HOUR_UTC = 20, RE_ENGAGEMENT_HOUR_UTC = 15
```

**Prioridad de notificaciones (por usuario, solo si `notification_opt_in = true`):**

1. **Re-engagement** (si `churn_risk == 'high'` y no se envió una en los últimos 3 días): "Jack misses you" — y se detiene aquí (no se agenda ninguna otra ese día).
2. **Workout reminder** (si hay programa activo y adherencia < 70%): "Workout time" a la hora preferida del usuario.
3. **Daily coaching** (si no se agendó recordatorio de entrenamiento): mensaje rotativo de `DAILY_COACHING_MESSAGES[coach_tone]` (3 mensajes por tono), seleccionado por `día_del_mes % 3`.
4. **Habit reminders** (si hay hábitos activos): si la racha máxima ≥3 → "Streak at risk" con el conteo; si no → "Don't forget" genérico. Ambas a las 20:00 UTC.

**Dispatch (cada 10 minutos):**
1. Detecta logros desbloqueados en los últimos 15 minutos (no notificados aún) → crea notificación `achievement_unlocked` inmediata.
2. Envía todas las notificaciones `pending` con `scheduled_for ≤ now` (máx. 500 por corrida) vía Expo Push (batches de 100); si el usuario no tiene `push_tokens`, la marca `cancelled`; si se envía, `sent`.

---

## 22. APIs Utilizadas (resumen)

| API | Uso | Autenticación |
|---|---|---|
| Supabase (Postgres REST/RPC vía SDK) | CRUD directo desde el cliente sobre casi todas las tablas | JWT de usuario (anon key + sesión), RLS aplica |
| Supabase Edge Functions | Lógica de servidor (onboarding, coach, cron jobs) | JWT de usuario o `service_role_key` según función |
| Supabase Auth | Registro, login, recuperación de contraseña, sesión | Anon key |
| OpenAI Chat Completions | Respuestas del Coach IA | `OPENAI_API_KEY` (server-side, Edge Function) |
| OpenAI Embeddings | Memoria semántica | `OPENAI_API_KEY` (server-side) |
| OpenAI Whisper | Transcripción de voz | `OPENAI_API_KEY` (server-side) |
| ElevenLabs TTS | Voz del coach | `ELEVENLABS_API_KEY` (server-side) |
| Expo Push API | Notificaciones push móviles | Sin key (token por dispositivo) |
| RevenueCat SDK | Compras in-app | `EXPO_PUBLIC_REVENUECAT_IOS_KEY` / `_ANDROID_KEY` (cliente) |
| RevenueCat Webhook | Sincronización de estado de suscripción | `REVENUECAT_WEBHOOK_SECRET` (HMAC) |

---

## 23. Variables de Entorno

### 23.1 Cliente (deben ir prefijadas para exponerse al bundle — en Lovable: `VITE_` en vez de `EXPO_PUBLIC_`)

| Variable original (Expo) | Equivalente Lovable/Vite | Propósito |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | `VITE_SUPABASE_URL` | URL del proyecto Supabase |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | `VITE_SUPABASE_ANON_KEY` | Clave anónima para el cliente |
| `EXPO_PUBLIC_REVENUECAT_IOS_KEY` | *(no aplica en web; usar clave Web Billing si corresponde)* | RevenueCat iOS |
| `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` | *(no aplica en web)* | RevenueCat Android |

### 23.2 Edge Functions (Supabase Secrets — no cambian, son server-side)

| Variable | Propósito | Requerida |
|---|---|---|
| `SUPABASE_URL` | URL del proyecto (para clientes admin/usuario) | Sí |
| `SUPABASE_SERVICE_ROLE_KEY` | Bypass de RLS para operaciones de servidor | Sí |
| `SUPABASE_ANON_KEY` | Cliente con contexto del usuario llamante | Sí |
| `OPENAI_API_KEY` | Chat, embeddings, whisper | Sí (para Coach IA) |
| `ELEVENLABS_API_KEY` | Texto a voz | Sí (para modo voz) |
| `ELEVENLABS_VOICE_ID` | Override de voz (default `pNInz6obpgDQGcFmaJgB`) | No |
| `REVENUECAT_WEBHOOK_SECRET` | Verificación HMAC del webhook | Recomendado (si falta, se acepta sin verificar y se loguea advertencia) |

---

## 24. Guía de Adaptación Móvil → Web (para Lovable)

| Concepto nativo | Equivalente web |
|---|---|
| Expo Router (file-based) | React Router, replicando el mismo árbol de rutas de la sección 4 |
| Tab bar inferior (`(tabs)`) | Bottom nav en viewport móvil / sidebar o top nav en desktop — mantener las mismas 6 secciones y iconografía |
| `NativeWind` (className en RN) | Tailwind CSS estándar — los tokens de color (sección 6.1) se copian literalmente al `tailwind.config` |
| `react-native-reanimated` | Framer Motion |
| `Sheet` (bottom sheet con gesto) | Componente Drawer/Sheet de shadcn/ui (Radix Dialog con posición inferior), o Framer Motion `drag="y"` |
| `expo-audio` (grabación) | `MediaRecorder` API + `navigator.mediaDevices.getUserMedia({ audio: true })` |
| `expo-file-system` | No necesario en web; usar `Blob`/`File` directamente |
| `expo-sharing` / `Share.share()` | Web Share API (`navigator.share`), con fallback a copiar al portapapeles |
| `expo-clipboard` | `navigator.clipboard.writeText()` |
| `react-native-view-shot` (captura de tarjeta) | `html-to-image` o `dom-to-image-more` sobre un `ref` de DOM |
| `@react-native-community/datetimepicker` | `<input type="date">` nativo o date-picker de shadcn (Radix Popover + Calendar) |
| `AsyncStorage` (persistencia de sesión/caché) | `localStorage` (comportamiento por defecto del Supabase JS SDK y de `@tanstack/query-async-storage-persister` en web) |
| `@react-native-community/netinfo` | `navigator.onLine` + eventos `online`/`offline` |
| Expo Push Notifications | Web Push API + Service Worker (opcional en v1 web; puede omitirse inicialmente) |
| RevenueCat SDK móvil | RevenueCat Web Billing SDK, o Stripe Checkout (ver sección 18.4) |
| Deep link scheme `jackaicoach://` | URL de la app web desplegada |

**Todo lo demás — esquema de base de datos, políticas RLS, Edge Functions, algoritmos de negocio (nutrición, entrenamiento, rachas, logros, personalización), integraciones de OpenAI/ElevenLabs — se traslada sin ningún cambio**, porque ya vive en Supabase y es agnóstico de plataforma cliente.
