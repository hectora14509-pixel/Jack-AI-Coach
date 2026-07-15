# Prompt optimizado para Lovable — Jack AI Coach

> Copia y pega todo el bloque de abajo (desde "Construye..." hasta el final) directamente en el chat de Lovable. Está escrito para ejecutarse en una sola pasada, pero si Lovable trunca la respuesta, pídele que continúe con "continúa desde donde quedaste, sin repetir lo ya hecho" — el prompt está ordenado en fases para que eso sea seguro.

---

Construye una aplicación web completa llamada **"Jack AI Coach"**: una app de fitness con un entrenador de IA personal ("Jack") que combina generación determinista de planes de entrenamiento y nutrición con un coach conversacional (texto y voz) potenciado por OpenAI y ElevenLabs. Usa React + Vite + TypeScript + Tailwind CSS + shadcn/ui + React Router + Zustand + TanStack React Query + React Hook Form + Zod + Supabase (Postgres + Auth + Edge Functions).

## Regla de arquitectura no negociable

La aplicación **debe funcionar completamente sin OpenAI**: el registro, la generación de planes de entrenamiento, la generación de objetivos nutricionales, los hábitos, el progreso, los logros y los retos son **100% deterministas** (fórmulas y algoritmos en código). OpenAI **solo** se invoca cuando el usuario interactúa explícitamente con el Coach IA (chat de texto o voz). Nunca llames a OpenAI durante el onboarding ni en los generadores de planes.

## FASE 1 — Base de datos Supabase (ejecuta esto primero, es la base de todo)

Crea el esquema completo de Postgres con estas tablas, exactamente con estos campos, constraints, relaciones e índices (usa `gen_random_uuid()` para PKs, habilita RLS en todas):

**Extensiones:** `pgcrypto`, `vector` (pgvector), `pg_trgm`, `pg_cron`, `pg_net` (todas en schema `extensions`).

**Identidad:**
- `profiles` (PK `id` = `auth.users.id`): `full_name text`, `display_name text`, `avatar_url text`, `date_of_birth date`, `sex text CHECK IN ('male','female','other','prefer_not_to_say')`, `height_cm numeric(5,1)`, `experience_level text CHECK IN ('beginner','intermediate','advanced') DEFAULT 'beginner'`, `onboarding_completed boolean NOT NULL DEFAULT false`, `timezone text NOT NULL DEFAULT 'UTC'`, `created_at`, `updated_at`. RLS: usuario solo ve/edita su propia fila.
- `user_goals` (FK `user_id`): `goal_type text CHECK IN ('lose_weight','gain_muscle','maintain','improve_endurance','general_health')`, `target_weight_kg numeric(5,1)`, `target_date date`, `activity_level text CHECK IN ('sedentary','light','moderate','active','very_active') DEFAULT 'moderate'`, `workouts_per_week smallint CHECK 1..7 DEFAULT 3`, `is_active boolean DEFAULT true` (único parcial: un solo goal activo por usuario).
- `user_preferences` (PK `user_id`): `preferred_workout_time text CHECK IN ('morning','afternoon','evening','flexible') DEFAULT 'flexible'`, `equipment_access text[] DEFAULT '{bodyweight}'`, `units text CHECK IN ('metric','imperial') DEFAULT 'imperial'`, `coach_voice_enabled boolean DEFAULT true`, `coach_tone text CHECK IN ('encouraging','direct','playful') DEFAULT 'encouraging'`, `notification_opt_in boolean DEFAULT true`.

**Trigger crítico:** al insertarse un usuario en `auth.users`, un trigger `SECURITY DEFINER` debe crear automáticamente su fila en `profiles` (con `full_name` desde `raw_user_meta_data`) y en `user_preferences` con defaults.

**Entrenamientos:**
- `exercises` (catálogo, lectura pública autenticada): `name`, `slug UNIQUE`, `category CHECK IN ('strength','cardio','mobility','core','balance')`, `primary_muscle_group CHECK IN ('chest','back','legs','shoulders','arms','core','full_body','cardio')`, `equipment text[] DEFAULT '{bodyweight}'`, `difficulty CHECK IN ('beginner','intermediate','advanced') DEFAULT 'beginner'`, `instructions text`, `video_url`, `thumbnail_url`. Siembra 33 ejercicios variados (bodyweight, dumbbell, banda, barra, máquina) cubriendo todos los grupos musculares y dificultades.
- `workout_programs` (FK `user_id`): `name`, `goal_type`, `status CHECK IN ('active','completed','archived') DEFAULT 'active'`, `source CHECK IN ('template','ai_generated','coach_adjusted') DEFAULT 'template'`, `start_date`, `end_date`.
- `workout_days` (FK `program_id`): `day_index smallint`, `name`, `day_of_week smallint CHECK 0..6`. Único `(program_id, day_index)`.
- `workout_day_exercises` (FK `workout_day_id`, `exercise_id`): `order_index`, `target_sets DEFAULT 3`, `target_reps_min`, `target_reps_max`, `target_weight_kg`, `rest_seconds DEFAULT 60`.
- `workout_logs` (FK `user_id`, `workout_day_id` nullable): `started_at`, `completed_at`, `status CHECK IN ('in_progress','completed','skipped') DEFAULT 'in_progress'`, `perceived_effort smallint CHECK 1..10`, `notes`.
- `workout_log_sets` (FK `workout_log_id`, `exercise_id`): `set_index`, `reps_completed`, `weight_kg`, `duration_seconds`.

**Nutrición:**
- `food_items` (compartido + personalizado): `name`, `brand`, `serving_size_qty numeric DEFAULT 1`, `serving_size_unit DEFAULT 'g'`, `calories`, `protein_g`, `carbs_g`, `fat_g`, `fiber_g`, `is_custom boolean DEFAULT false`, `created_by → profiles`. Índice GIN trigram en `name`. RLS: ver items no-custom o los propios; escribir solo los propios `is_custom=true`. Siembra 45 alimentos comunes (proteínas, carbos, grasas, verduras, lácteos, frutas).
- `meal_logs` (FK `user_id`): `logged_at`, `meal_type CHECK IN ('breakfast','lunch','dinner','snack')`, `notes`.
- `meal_log_items` (FK `meal_log_id`, `food_item_id`): `quantity numeric DEFAULT 1`.
- `nutrition_targets` (FK `user_id`): `calories_target int`, `protein_target_g int`, `carbs_target_g int`, `fat_target_g int`, `effective_date DEFAULT current_date`, `source CHECK IN ('manual','ai_calculated') DEFAULT 'ai_calculated'`. Único `(user_id, effective_date)`.

**Progreso:**
- `weight_logs` (FK `user_id`): `weight_kg numeric(5,1)`, `logged_at`.
- `body_measurements` (FK `user_id`): `chest_cm`, `waist_cm`, `hips_cm`, `arm_cm`, `thigh_cm`, `measured_at`.
- `progress_photos` (FK `user_id`): `storage_path`, `pose CHECK IN ('front','side','back')`, `taken_at`.

**Hábitos:**
- `habits` (FK `user_id`): `name`, `icon`, `frequency CHECK IN ('daily','weekly') DEFAULT 'daily'`, `target_per_period smallint DEFAULT 1`, `is_active boolean DEFAULT true`.
- `habit_logs` (FK `habit_id`): `logged_date DEFAULT current_date`, `completed_at`. Único `(habit_id, logged_date)`.

**Check-ins:**
- `daily_check_ins` (FK `user_id`): `check_in_date DEFAULT current_date`, `mood/energy/motivation smallint CHECK 1..5`, `sleep_hours numeric(3,1) CHECK 0..24`, `sleep_quality smallint CHECK 1..5`. Único `(user_id, check_in_date)`.

**Memoria de IA / conversaciones:**
- `chat_conversations` (FK `user_id`): `channel CHECK IN ('text','voice') DEFAULT 'text'`, `started_at`, `ended_at`, `summary`.
- `chat_messages` (FK `conversation_id`): `role CHECK IN ('user','assistant','system')`, `content text NOT NULL`, `audio_url`.
- `voice_sessions` (FK `conversation_id`, `user_id`): `stt_provider DEFAULT 'openai_whisper'`, `tts_provider DEFAULT 'elevenlabs'`, `tts_voice_id`, `duration_seconds`, `started_at`, `ended_at`.
- `ai_memory` (FK `user_id`, `superseded_by → ai_memory`, `source_conversation_id`): `memory_type CHECK IN ('injury','preference','favorite_exercise','disliked_exercise','motivation','achievement','recurring_question','general')`, `content text NOT NULL`, `embedding vector(1536)`, `confidence numeric(3,2) CHECK 0..1 DEFAULT 0.8`, `status CHECK IN ('active','superseded') DEFAULT 'active'`. Índice HNSW en `embedding` (`vector_cosine_ops`).
- `memory_summaries` (FK `user_id`): `period_start`, `period_end`, `summary text`.

**Motor de personalización (RLS: solo lectura del propio usuario, nunca escritura desde cliente):**
- `coaching_signals` (FK `user_id`): `computed_at`, `adherence_pct numeric CHECK 0..100`, `performance_trend CHECK IN ('improving','plateau','regressing')`, `weight_trend_delta_kg`, `calorie_adherence_pct numeric CHECK 0..100`, `skipped_workouts_streak smallint DEFAULT 0`, `churn_risk CHECK IN ('low','medium','high') DEFAULT 'low'`, `deload_recommended boolean DEFAULT false`.
- `adaptation_events` (FK `user_id`, `coaching_signal_id`): `event_type CHECK IN ('workout_volume_adjusted','nutrition_target_adjusted','deload_triggered','program_regenerated','tone_adjusted')`, `description text`, `payload jsonb DEFAULT '{}'`.

**Comercio:**
- `subscriptions` (PK `user_id`): `revenuecat_app_user_id UNIQUE`, `product_id`, `entitlement_id`, `status CHECK IN ('active','trialing','expired','cancelled','billing_issue') DEFAULT 'expired'`, `store CHECK IN ('app_store','play_store')`, `current_period_start`, `current_period_end`, `will_renew boolean DEFAULT true`. RLS: solo lectura propia (solo el webhook con service role escribe).
- `entitlement_events` (FK `user_id` nullable): `revenuecat_event_id UNIQUE`, `event_type`, `raw_payload jsonb`, `received_at`. Sin acceso de cliente.

**Crecimiento:**
- `referral_codes` (FK `owner_id` UNIQUE): `code text UNIQUE`.
- `referrals` (FK `referral_code_id`, `referrer_id`, `referred_id` UNIQUE): `status CHECK IN ('pending','completed','rewarded') DEFAULT 'pending'`, `completed_at`, `reward_granted_at`.
- `achievements` (catálogo, lectura pública autenticada): `slug UNIQUE`, `name`, `description`, `icon`, `category CHECK IN ('workout','nutrition','streak','social','milestone')`, `criteria jsonb`. Siembra estos 12 logros: first-workout(workout_count≥1), workout-5(≥5), workout-25(≥25), workout-100(≥100), streak-7(habit_streak_days≥7), streak-30(≥30), nutrition-streak-7(nutrition_streak_days≥7), nutrition-streak-30(≥30), first-referral(referral_count≥1,status=rewarded), referral-3(≥3,status=rewarded), weight-loss-2(weight_loss_kg≥2), weight-loss-5(≥5).
- `user_achievements` (FK `user_id`, `achievement_id`): `unlocked_at`. Único `(user_id, achievement_id)`.
- `challenges` (FK `created_by` nullable): `name`, `description`, `challenge_type CHECK IN ('workout_count','streak','weight_loss','custom')`, `start_date`, `end_date`, `is_public boolean DEFAULT true`.
- `challenge_participants` (FK `challenge_id`, `user_id`, `invited_by` nullable): `status CHECK IN ('invited','active','completed') DEFAULT 'active'`, `progress jsonb DEFAULT '{}'`, `joined_at`. Único `(challenge_id, user_id)`.
- `share_events` (FK `user_id`): `share_type CHECK IN ('workout_complete','streak','weight_milestone','achievement','challenge_invite')`, `reference_id uuid`, `platform`, `shared_at`.

**Engagement:**
- `push_tokens` (FK `user_id`): `expo_push_token text`, `device_type CHECK IN ('ios','android')`. Único `(user_id, expo_push_token)`. *(En web, adapta a un token de Web Push o simplemente omite esta tabla en la v1 si no vas a implementar notificaciones push web)*.
- `notification_schedule` (FK `user_id`): `notification_type CHECK IN ('daily_coaching','workout_reminder','habit_reminder','streak_risk','achievement_unlocked','re_engagement')`, `scheduled_for timestamptz`, `status CHECK IN ('pending','sent','cancelled') DEFAULT 'pending'`, `payload jsonb DEFAULT '{}'`.

**Función RPC de búsqueda semántica:**
```sql
create or replace function public.match_ai_memory(
  p_user_id uuid, p_query_embedding extensions.vector(1536), p_match_count int default 5
) returns table (id uuid, memory_type text, content text, confidence numeric, similarity float)
language sql stable set search_path = public, extensions as $$
  select id, memory_type, content, confidence, 1 - (embedding <=> p_query_embedding) as similarity
  from public.ai_memory
  where user_id = p_user_id and status = 'active' and embedding is not null
  order by embedding <=> p_query_embedding
  limit p_match_count;
$$;
```

Agrega triggers `set_updated_at()` (genérico, actualiza `updated_at = now()`) en todas las tablas con esa columna.

## FASE 2 — Edge Functions (Supabase, Deno)

Crea estas funciones serverless en `supabase/functions/`:

1. **`complete-onboarding`** (auth: JWT usuario, **nunca llama a OpenAI**): recibe `{ profile: {fullName, dateOfBirth, sex, heightCm, experienceLevel}, goal: {goalType, targetWeightKg?, activityLevel, workoutsPerWeek}, preferences: {units, equipmentAccess[], preferredWorkoutTime, coachTone}, notes: {injuries?, general?}, referralCode? }` validado con Zod. Actualiza `profiles` (marca `onboarding_completed=true`), inserta `user_goals`, actualiza `user_preferences`, siembra `ai_memory` desde las notas con `embedding=null` (best-effort, nunca bloquea), genera un código de referido propio de 8 caracteres (reintenta hasta 3 veces), atribuye el referido entrante si se pasó `referralCode`. Responde `{ success: true }`.

2. **`coach-chat`** (auth: JWT usuario): recibe `{ conversationId: uuid, message: string(1-2000) }`. Verifica que la conversación pertenece al usuario. Llama a la lógica compartida `generateJackReply` (ver abajo). Responde `{ conversationId, assistantMessage }`.

3. **`voice-chat`** (auth: JWT usuario, `multipart/form-data`): recibe `conversationId` + archivo `audio`. Transcribe con Whisper-1; si el texto queda vacío, responde 422. Llama a `generateJackReply` con el texto transcrito. Sintetiza la respuesta con ElevenLabs (`eleven_turbo_v2_5`, voz `pNInz6obpgDQGcFmaJgB`). Responde `{ conversationId, transcript, assistantMessage, audioBase64 }`.

   **Lógica compartida `generateJackReply(userId, conversationId, userMessage)`** (usada por ambas funciones anteriores):
   - Inserta el mensaje del usuario en `chat_messages`.
   - En paralelo: obtiene perfil, objetivo activo, últimos 20 mensajes de la conversación, última fila de `coaching_signals`, últimos 3 `adaptation_events`, y el embedding del mensaje (`text-embedding-3-small`).
   - Rellena (backfill) hasta 10 embeddings pendientes de `ai_memory` del usuario antes de buscar.
   - Busca hasta 5 memorias similares vía RPC `match_ai_memory`.
   - Construye un system prompt con: personalidad de Jack (amigable, calmada, motivadora), datos del perfil, memorias relevantes, señales de coaching traducidas a texto (o placeholder si es usuario nuevo), adaptaciones recientes, instrucción de usar una tool `remember_fact(memory_type, content)` para guardar hechos nuevos, e instrucción de responder de forma breve y conversacional.
   - Llama a `gpt-4o` con `messages=[system, ...historial]` y la tool `remember_fact` disponible.
   - Si hay tool calls, las procesa (embebe el contenido, inserta en `ai_memory` con `confidence=0.85`, marca como `superseded` memorias con similitud >0.92) y hace una segunda llamada a `gpt-4o` incluyendo los resultados.
   - Inserta el mensaje del asistente en `chat_messages` y lo retorna.

4. **`personalization-engine`** (auth: `service_role_key`, disparada por cron nightly a las 03:00 UTC, payload opcional `{userId?}`, **nunca llama a OpenAI**): para cada usuario (o el especificado), calcula y guarda una fila de `coaching_signals` (adherencia %, racha de saltos, tendencia de peso, adherencia calórica %, tendencia de rendimiento, riesgo de abandono, recomendación de descarga — fórmulas exactas abajo) y aplica hasta 4 adaptaciones automáticas con cooldown de 14 días cada una: reducir volumen 20% si se recomienda descarga; subir 1 set (tope 6) si el rendimiento mejora y no hay lesiones registradas; reajustar objetivos nutricionales ±150 kcal si el peso no avanza hacia el objetivo; cambiar el tono del coach a "encouraging" si el riesgo de abandono es alto. Cada adaptación aplicada se registra en `adaptation_events` con una descripción legible.

   Fórmulas exactas:
   - Adherencia % = `min(100, round(entrenamientos_completados_7d / workouts_per_week × 100))`.
   - Tendencia de peso = `round((peso_reciente − peso_hace_28d) × 10) / 10`.
   - Adherencia calórica % = promedio de `max(0, 100 − |real−objetivo|/objetivo×100)` por día de los últimos 7.
   - Tendencia de rendimiento = compara volumen (Σ reps×peso) de las 2 sesiones más recientes vs las sesiones 2-4 (de las 6 completadas más recientes, mínimo 4 requeridas): `>×1.05`→improving, `<×0.9`→regressing, si no→plateau.
   - Riesgo de abandono = `high` si `>10 días sin actividad` o `adherencia<25%`; `medium` si `>5 días` o `<50%`; si no `low`.
   - Deload recomendado = `performance_trend=='regressing'` Y (`energía_promedio_5_checkins<2.5` O `esfuerzo_promedio_7d≥8`).

5. **`achievement-check`** (auth: service role, cron nightly 03:30 UTC, payload opcional `{userId?}`): calcula 5 métricas por usuario (conteo de entrenamientos completados, racha máxima de hábitos, racha de días con comida registrada, conteo de referidos recompensados, kg perdidos desde el primer registro de peso) y desbloquea (UPSERT en `user_achievements`, sin duplicar) cualquier logro del catálogo cuyo umbral se cumpla y que aún no esté desbloqueado.

6. **`notification-scheduler`** (auth: service role, cron nightly 04:00 UTC): por usuario con `notification_opt_in=true`, agenda como máximo una notificación al día siguiendo esta prioridad: (1) re-engagement si `churn_risk=='high'` y no se envió una en 3 días; (2) recordatorio de entrenamiento si hay programa activo y adherencia <70%; (3) coaching diario con mensaje rotativo según `coach_tone` si no se agendó lo anterior; (4) recordatorio de hábito (o "streak at risk" si la racha máxima ≥3) si hay hábitos activos. Inserta en `notification_schedule`.

7. **`notification-dispatch`** (auth: service role, cron cada 10 minutos): detecta logros desbloqueados en los últimos 15 min sin notificar y crea su notificación; envía todas las `notification_schedule` con `status='pending'` y `scheduled_for<=now` vía Expo Push API (o adapta a Web Push si implementas notificaciones web), marcando `sent` o `cancelled` (si no hay token) según corresponda.

8. **`revenuecat-webhook`** (auth: verificación de firma HMAC-SHA256 sobre `REVENUECAT_WEBHOOK_SECRET`, sin JWT — o adapta a un webhook de Stripe si usas Stripe en vez de RevenueCat para la versión web): recibe eventos de suscripción, los registra en `entitlement_events` (idempotente por `revenuecat_event_id` único), mapea el tipo de evento a un estado (`active`/`cancelled`/`expired`/`billing_issue`) y hace UPSERT en `subscriptions`. Si el estado pasa a `active` y el usuario tenía un referido `pending`, lo marca `rewarded` y desbloquea el logro `first-referral` para quien lo refirió.

Programa los 4 cron jobs con `pg_cron` + `pg_net`, apuntando a las URLs de las Edge Functions con el `service_role_key` como Bearer token (desde Supabase Vault): personalization-engine a las 03:00 UTC diario, achievement-check a las 03:30 UTC diario, notification-scheduler a las 04:00 UTC diario, notification-dispatch cada 10 minutos.

## FASE 3 — Lógica de negocio del cliente (determinista, sin IA)

**Calculadora de objetivos nutricionales** (Mifflin-St Jeor):
```
edad = hoy - fecha_nacimiento
BMR: hombre = 10×peso + 6.25×altura − 5×edad + 5
     mujer  = 10×peso + 6.25×altura − 5×edad − 161
     otro   = promedio(hombre, mujer)
TDEE = BMR × multiplicador_actividad {sedentary:1.2, light:1.375, moderate:1.55, active:1.725, very_active:1.9}
calorías = max(1200, round(TDEE + ajuste)) donde ajuste {lose_weight:-500, gain_muscle:+300, resto:0}
proteína_g = round(peso × gramos_por_kg) donde gramos_por_kg {lose_weight/gain_muscle: 2.0, resto: 1.6}
grasa_g = round(calorías × 0.25 / 9)
carbos_g = max(0, round((calorías − proteína_g×4 − grasa_g×9) / 4))
```

**Generador de programa de entrenamiento** (determinista):
- Filtra ejercicios por dificultad permitida según nivel: beginner→[beginner], intermediate→[beginner,intermediate], advanced→[beginner,intermediate,advanced].
- Prescripciones por objetivo: lose_weight/general_health→{3 sets, 12-15 reps, 45s descanso}; gain_muscle→{4 sets, 8-10 reps, 90s}; improve_endurance→{3 sets, 15-20 reps, 30s}; maintain→{3 sets, 10-12 reps, 60s}.
- Split según días/semana: 1-2→Full Body repetido; 3→Full Body×3; 4→Upper/Lower/Upper/Lower; 5→Push/Pull/Legs/Upper/Lower; 6→Push/Pull/Legs×2; 7+→Push/Pull/Legs×2+Core&Cardio.
- Arquetipos de día con sus grupos musculares y # ejercicios: Full Body(chest,back,legs,shoulders,core; 5), Upper(chest,back,shoulders,arms; 5), Lower(legs,core; 4), Push(chest,shoulders,arms; 4), Pull(back,arms; 4), Legs(legs,core; 4), Core & Cardio(core,cardio; 4).
- Para cada grupo muscular del día, elige un ejercicio compatible con el equipo disponible (o bodyweight) que no se haya usado ya en el programa (preferentemente) ni en el día actual, con protección contra bucles infinitos.
- Persiste creando `workout_programs` → `workout_days` → `workout_day_exercises`.

**Cálculo de rachas de hábitos:**
- Racha diaria: días consecutivos con registro terminando hoy; si hoy aún no se registró, no rompe la racha (cuenta desde ayer).
- Racha semanal: semanas consecutivas con ≥1 registro terminando en la semana actual.

**Progreso de retos (calculado en vivo, no se persiste):**
- `workout_count`: entrenamientos completados en el rango de fechas del reto.
- `streak`: racha diaria máxima actual entre todos los hábitos del usuario.
- `weight_loss`: peso más antiguo menos peso más reciente en el rango, redondeado a 0.1 kg.
- `custom`: sin cálculo; el usuario se marca manualmente como completado.

## FASE 4 — Autenticación y flujo de usuario

Implementa Supabase Auth (email + password). Un *auth gate* central determina el estado: `loading | unauthenticated | onboarding | ready`, basado en si hay sesión activa y si `profiles.onboarding_completed` es `true`. Rutas protegidas por grupo:
- No autenticado → pantallas de login/registro/recuperar contraseña.
- Autenticado pero sin onboarding completo → wizard de 4 pasos obligatorio.
- Autenticado y con onboarding completo → app principal.

**Wizard de onboarding (4 pasos, con indicador de progreso):**
1. **About You:** nombre completo, fecha de nacimiento, sexo, unidades (métrico/imperial), altura.
2. **Goals:** tipo de objetivo (lose_weight/gain_muscle/maintain/improve_endurance/general_health), peso objetivo opcional, nivel de actividad, entrenamientos por semana (1-7).
3. **Experience:** nivel de experiencia, equipo disponible (multi-select: bodyweight, dumbbells, resistance bands, barbell, machines, etc.), horario preferido, tono del coach (encouraging/direct/playful).
4. **About Jack:** notas opcionales de lesiones y notas generales (máx. 500 caracteres cada una) → botón final que llama a `complete-onboarding` y redirige al dashboard.

El registro acepta un parámetro de URL `?ref=CODIGO` que se guarda temporalmente y se envía en el payload de onboarding para atribución de referidos.

## FASE 5 — Pantallas de la aplicación principal

Implementa una navegación de 6 secciones principales (bottom nav en móvil, puede ser sidebar en desktop): **Home/Dashboard, Workouts, Nutrition, Coach, Progress, Profile**.

**Dashboard:** saludo según hora del día + nombre; tarjeta con conteo de entrenamientos completados esta semana; tarjeta de insights que muestra adherencia/tendencia/riesgo de abandono traducidos a texto legible (o un mensaje "Jack is learning your patterns" si aún no hay datos calculados).

**Workouts:** si no hay programa activo, estado vacío con botón "Generate my plan" (ejecuta el generador determinista). Si hay programa, lista de días con nombre, ejercicios, grupos musculares, y botón "Start workout" que crea una sesión y abre el reproductor de entrenamiento (temporizador de descanso entre series, registro de repeticiones/peso por serie, selector de esfuerzo percibido al finalizar). Incluye pantalla de historial de sesiones pasadas.

**Nutrition:** si no hay objetivos, pide el peso actual y ejecuta la calculadora determinista. Si hay objetivos, muestra 4 barras de progreso (calorías, proteína, carbos, grasa) y 4 secciones de comidas (desayuno/comida/cena/snack) con buscador de alimentos (debounced, contra `food_items`) y opción de crear alimento personalizado.

**Coach (requiere suscripción premium):** chat de texto con Jack (burbujas de mensaje, indicador de "escribiendo"), con accesos a modo voz (grabación de audio, transcripción, respuesta hablada) y a una pantalla de "memorias" donde el usuario ve y puede borrar lo que Jack recuerda de él, agrupado por tipo.

**Progress:** check-in diario (ánimo/energía/motivación en escala 1-5, horas y calidad de sueño), registro de peso con gráfico histórico, medidas corporales, lista de hábitos con checkbox diario y racha visible, y función de compartir logros/rachas como tarjeta de imagen (captura de un componente DOM a imagen).

**Profile:** datos de cuenta, tarjeta de estado de suscripción (upgrade/gestionar/restaurar compras), accesos a Growth (referidos, logros, retos), objetivo y preferencias editables, cerrar sesión.

**Growth:** pantalla de referidos (código propio para copiar/compartir, lista de referidos pendientes/recompensados); grid de logros (bloqueados/desbloqueados, compartibles); lista de retos (propios y públicos para descubrir), crear reto nuevo, y detalle de reto con progreso en vivo y botón de unirse/completar.

**Premium/Paywall:** lista de paquetes de suscripción disponibles, selección, compra, restaurar compras — con polling tras la compra hasta confirmar que el backend actualizó el estado a activo.

## FASE 6 — Diseño visual (aplica estos tokens exactos)

```js
// tailwind.config
colors: {
  brand: { 50:'#EEF2FF',100:'#E0E7FF',200:'#C7D2FE',300:'#A5B4FC',400:'#818CF8',500:'#6366F1',600:'#4F46E5',700:'#4338CA',800:'#3730A3',900:'#312E81' },
  accent: { 400:'#FF8A65',500:'#FF6B4A',600:'#F4511E' },
  success: { 400:'#34D399',500:'#10B981',600:'#059669' },
  warning: { 500:'#F59E0B' },
  danger: { 500:'#EF4444' },
  background: { DEFAULT:'#FFFFFF', dark:'#0B0E14' },
  surface: { DEFAULT:'#F7F8FA', dark:'#161A23' },
  border: { DEFAULT:'#E5E7EB', dark:'#262B36' },
  ink: { DEFAULT:'#11131A', dark:'#F4F5F7', muted:'#6B7280', 'muted-dark':'#9CA3AF' },
}
```
- Color primario de acción: `brand-600` (#4F46E5).
- Tipografía: Inter (400/500/600/700).
- Modo oscuro basado en clase, siguiendo preferencia del sistema.
- Radios: `rounded-2xl` (botones/inputs/tarjetas estándar), `rounded-3xl` (tarjetas grandes, sheets), `rounded-full` (círculos/pills).
- Iconografía: Ionicons (usa `react-icons/io5` o equivalente).
- Componentes clave a construir como reutilizables: Button (variantes primary/secondary/ghost, tamaños md/lg, animación de presión), Card, Avatar (iniciales), Sheet/Drawer (modal inferior con gesto de arrastre para descartar), Stepper (−/valor/+), ScaleSelector (rating 1-5), ChoiceGroup (single/multi select con descripciones), EmptyState (icono+título+descripción+CTA), LineChart (gráfico simple de línea con SVG), ProgressDots (indicador de wizard), MacroBar (barra de progreso animada), RestTimer (cuenta regresiva con barra), VoiceOrb (indicador animado de 4 estados: idle/listening/thinking/speaking).

## FASE 7 — Variables de entorno

Cliente (Vite): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
Edge Functions (Supabase Secrets): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `OPENAI_API_KEY` (gpt-4o + text-embedding-3-small + whisper-1), `ELEVENLABS_API_KEY` (modelo eleven_turbo_v2_5), `ELEVENLABS_VOICE_ID` (opcional, default `pNInz6obpgDQGcFmaJgB`), `REVENUECAT_WEBHOOK_SECRET` (o el secreto de webhook del proveedor de pagos que uses).

## Notas finales de implementación

- Usa React Query con `queryKey` predecibles por recurso+usuario (p. ej. `['active-program', userId]`, `['nutrition-targets', userId]`) y `enabled: !!userId`; invalida las queries relacionadas en cada `onSuccess` de mutación.
- Usa Zustand solo para sesión y estado efímero de onboarding — nunca dupliques estado de servidor ahí.
- Todas las validaciones de formulario con Zod + React Hook Form.
- Todas las tablas deben tener RLS activo desde el primer momento; nunca expongas `service_role_key` en el cliente.
- Prioriza construir primero: esquema + auth + onboarding + dashboard + workouts + nutrition (todo funcional sin IA), y solo después el Coach IA (texto y voz) y el motor de personalización — así puedes validar en cada fase que la app funciona de extremo a extremo.
