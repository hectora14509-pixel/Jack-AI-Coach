/**
 * Hand-authored to match supabase/migrations exactly. Once the project is
 * linked to a live Supabase instance, replace with:
 *   supabase gen types typescript --linked > src/types/database.types.ts
 * The shape (Database.public.Tables.<table>.{Row,Insert,Update}) is
 * compatible with that generator's output, so services/supabase/client.ts
 * does not need to change when this file is regenerated.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          display_name: string | null;
          avatar_url: string | null;
          date_of_birth: string | null;
          sex: 'male' | 'female' | 'other' | 'prefer_not_to_say' | null;
          height_cm: number | null;
          experience_level: 'beginner' | 'intermediate' | 'advanced';
          onboarding_completed: boolean;
          timezone: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['profiles']['Row']> & { id: string };
        Update: Partial<Database['public']['Tables']['profiles']['Row']>;
        Relationships: [];
      };
      user_goals: {
        Row: {
          id: string;
          user_id: string;
          goal_type: 'lose_weight' | 'gain_muscle' | 'maintain' | 'improve_endurance' | 'general_health';
          target_weight_kg: number | null;
          target_date: string | null;
          activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
          workouts_per_week: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['user_goals']['Row']> & {
          user_id: string;
          goal_type: Database['public']['Tables']['user_goals']['Row']['goal_type'];
        };
        Update: Partial<Database['public']['Tables']['user_goals']['Row']>;
        Relationships: [];
      };
      user_preferences: {
        Row: {
          user_id: string;
          preferred_workout_time: 'morning' | 'afternoon' | 'evening' | 'flexible';
          equipment_access: string[];
          units: 'metric' | 'imperial';
          coach_voice_enabled: boolean;
          coach_tone: 'encouraging' | 'direct' | 'playful';
          notification_opt_in: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['user_preferences']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['user_preferences']['Row']>;
        Relationships: [];
      };
      exercises: {
        Row: {
          id: string;
          name: string;
          slug: string;
          category: 'strength' | 'cardio' | 'mobility' | 'core' | 'balance';
          primary_muscle_group:
            'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core' | 'full_body' | 'cardio';
          equipment: string[];
          difficulty: 'beginner' | 'intermediate' | 'advanced';
          instructions: string | null;
          video_url: string | null;
          thumbnail_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['exercises']['Row']> & {
          name: string;
          slug: string;
          category: Database['public']['Tables']['exercises']['Row']['category'];
          primary_muscle_group: Database['public']['Tables']['exercises']['Row']['primary_muscle_group'];
        };
        Update: Partial<Database['public']['Tables']['exercises']['Row']>;
        Relationships: [];
      };
      workout_programs: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          goal_type: string | null;
          status: 'active' | 'completed' | 'archived';
          source: 'template' | 'ai_generated' | 'coach_adjusted';
          start_date: string;
          end_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['workout_programs']['Row']> & {
          user_id: string;
          name: string;
        };
        Update: Partial<Database['public']['Tables']['workout_programs']['Row']>;
        Relationships: [];
      };
      workout_days: {
        Row: {
          id: string;
          program_id: string;
          day_index: number;
          name: string;
          day_of_week: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['workout_days']['Row']> & {
          program_id: string;
          day_index: number;
          name: string;
        };
        Update: Partial<Database['public']['Tables']['workout_days']['Row']>;
        Relationships: [
          {
            foreignKeyName: 'workout_days_program_id_fkey';
            columns: ['program_id'];
            isOneToOne: false;
            referencedRelation: 'workout_programs';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_day_exercises: {
        Row: {
          id: string;
          workout_day_id: string;
          exercise_id: string;
          order_index: number;
          target_sets: number;
          target_reps_min: number | null;
          target_reps_max: number | null;
          target_weight_kg: number | null;
          rest_seconds: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['workout_day_exercises']['Row']> & {
          workout_day_id: string;
          exercise_id: string;
          order_index: number;
        };
        Update: Partial<Database['public']['Tables']['workout_day_exercises']['Row']>;
        Relationships: [
          {
            foreignKeyName: 'workout_day_exercises_workout_day_id_fkey';
            columns: ['workout_day_id'];
            isOneToOne: false;
            referencedRelation: 'workout_days';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'workout_day_exercises_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_logs: {
        Row: {
          id: string;
          user_id: string;
          workout_day_id: string | null;
          started_at: string;
          completed_at: string | null;
          status: 'in_progress' | 'completed' | 'skipped';
          perceived_effort: number | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['workout_logs']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['workout_logs']['Row']>;
        Relationships: [
          {
            foreignKeyName: 'workout_logs_workout_day_id_fkey';
            columns: ['workout_day_id'];
            isOneToOne: false;
            referencedRelation: 'workout_days';
            referencedColumns: ['id'];
          },
        ];
      };
      workout_log_sets: {
        Row: {
          id: string;
          workout_log_id: string;
          exercise_id: string;
          set_index: number;
          reps_completed: number | null;
          weight_kg: number | null;
          duration_seconds: number | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['workout_log_sets']['Row']> & {
          workout_log_id: string;
          exercise_id: string;
          set_index: number;
        };
        Update: Partial<Database['public']['Tables']['workout_log_sets']['Row']>;
        Relationships: [
          {
            foreignKeyName: 'workout_log_sets_workout_log_id_fkey';
            columns: ['workout_log_id'];
            isOneToOne: false;
            referencedRelation: 'workout_logs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'workout_log_sets_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
        ];
      };
      food_items: {
        Row: {
          id: string;
          name: string;
          brand: string | null;
          serving_size_qty: number;
          serving_size_unit: string;
          calories: number;
          protein_g: number;
          carbs_g: number;
          fat_g: number;
          fiber_g: number | null;
          is_custom: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['food_items']['Row']> & {
          name: string;
          calories: number;
        };
        Update: Partial<Database['public']['Tables']['food_items']['Row']>;
        Relationships: [];
      };
      meal_logs: {
        Row: {
          id: string;
          user_id: string;
          logged_at: string;
          meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['meal_logs']['Row']> & {
          user_id: string;
          meal_type: Database['public']['Tables']['meal_logs']['Row']['meal_type'];
        };
        Update: Partial<Database['public']['Tables']['meal_logs']['Row']>;
        Relationships: [];
      };
      meal_log_items: {
        Row: {
          id: string;
          meal_log_id: string;
          food_item_id: string;
          quantity: number;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['meal_log_items']['Row']> & {
          meal_log_id: string;
          food_item_id: string;
        };
        Update: Partial<Database['public']['Tables']['meal_log_items']['Row']>;
        Relationships: [
          {
            foreignKeyName: 'meal_log_items_meal_log_id_fkey';
            columns: ['meal_log_id'];
            isOneToOne: false;
            referencedRelation: 'meal_logs';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meal_log_items_food_item_id_fkey';
            columns: ['food_item_id'];
            isOneToOne: false;
            referencedRelation: 'food_items';
            referencedColumns: ['id'];
          },
        ];
      };
      nutrition_targets: {
        Row: {
          id: string;
          user_id: string;
          calories_target: number;
          protein_target_g: number;
          carbs_target_g: number;
          fat_target_g: number;
          effective_date: string;
          source: 'manual' | 'ai_calculated';
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['nutrition_targets']['Row']> & {
          user_id: string;
          calories_target: number;
          protein_target_g: number;
          carbs_target_g: number;
          fat_target_g: number;
        };
        Update: Partial<Database['public']['Tables']['nutrition_targets']['Row']>;
        Relationships: [];
      };
      weight_logs: {
        Row: {
          id: string;
          user_id: string;
          weight_kg: number;
          logged_at: string;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['weight_logs']['Row']> & {
          user_id: string;
          weight_kg: number;
        };
        Update: Partial<Database['public']['Tables']['weight_logs']['Row']>;
        Relationships: [];
      };
      body_measurements: {
        Row: {
          id: string;
          user_id: string;
          measured_at: string;
          chest_cm: number | null;
          waist_cm: number | null;
          hips_cm: number | null;
          arm_cm: number | null;
          thigh_cm: number | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['body_measurements']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['body_measurements']['Row']>;
        Relationships: [];
      };
      progress_photos: {
        Row: {
          id: string;
          user_id: string;
          storage_path: string;
          pose: 'front' | 'side' | 'back' | null;
          taken_at: string;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['progress_photos']['Row']> & {
          user_id: string;
          storage_path: string;
        };
        Update: Partial<Database['public']['Tables']['progress_photos']['Row']>;
        Relationships: [];
      };
      habits: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          icon: string | null;
          frequency: 'daily' | 'weekly';
          target_per_period: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['habits']['Row']> & { user_id: string; name: string };
        Update: Partial<Database['public']['Tables']['habits']['Row']>;
        Relationships: [];
      };
      habit_logs: {
        Row: {
          id: string;
          habit_id: string;
          logged_date: string;
          completed_at: string;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['habit_logs']['Row']> & { habit_id: string };
        Update: Partial<Database['public']['Tables']['habit_logs']['Row']>;
        Relationships: [
          {
            foreignKeyName: 'habit_logs_habit_id_fkey';
            columns: ['habit_id'];
            isOneToOne: false;
            referencedRelation: 'habits';
            referencedColumns: ['id'];
          },
        ];
      };
      daily_check_ins: {
        Row: {
          id: string;
          user_id: string;
          check_in_date: string;
          mood: number | null;
          energy: number | null;
          motivation: number | null;
          sleep_hours: number | null;
          sleep_quality: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['daily_check_ins']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['daily_check_ins']['Row']>;
        Relationships: [];
      };
      chat_conversations: {
        Row: {
          id: string;
          user_id: string;
          channel: 'text' | 'voice';
          started_at: string;
          ended_at: string | null;
          summary: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['chat_conversations']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['chat_conversations']['Row']>;
        Relationships: [];
      };
      chat_messages: {
        Row: {
          id: string;
          conversation_id: string;
          role: 'user' | 'assistant' | 'system';
          content: string;
          audio_url: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['chat_messages']['Row']> & {
          conversation_id: string;
          role: Database['public']['Tables']['chat_messages']['Row']['role'];
          content: string;
        };
        Update: Partial<Database['public']['Tables']['chat_messages']['Row']>;
        Relationships: [];
      };
      voice_sessions: {
        Row: {
          id: string;
          conversation_id: string;
          user_id: string;
          stt_provider: string;
          tts_provider: string;
          tts_voice_id: string | null;
          duration_seconds: number | null;
          started_at: string;
          ended_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['voice_sessions']['Row']> & {
          conversation_id: string;
          user_id: string;
        };
        Update: Partial<Database['public']['Tables']['voice_sessions']['Row']>;
        Relationships: [];
      };
      ai_memory: {
        Row: {
          id: string;
          user_id: string;
          memory_type:
            | 'injury'
            | 'preference'
            | 'favorite_exercise'
            | 'disliked_exercise'
            | 'motivation'
            | 'achievement'
            | 'recurring_question'
            | 'general';
          content: string;
          embedding: number[] | null;
          confidence: number;
          status: 'active' | 'superseded';
          superseded_by: string | null;
          source_conversation_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['ai_memory']['Row']> & {
          user_id: string;
          memory_type: Database['public']['Tables']['ai_memory']['Row']['memory_type'];
          content: string;
        };
        Update: Partial<Database['public']['Tables']['ai_memory']['Row']>;
        Relationships: [];
      };
      memory_summaries: {
        Row: {
          id: string;
          user_id: string;
          period_start: string;
          period_end: string;
          summary: string;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['memory_summaries']['Row']> & {
          user_id: string;
          period_start: string;
          period_end: string;
          summary: string;
        };
        Update: Partial<Database['public']['Tables']['memory_summaries']['Row']>;
        Relationships: [];
      };
      coaching_signals: {
        Row: {
          id: string;
          user_id: string;
          computed_at: string;
          adherence_pct: number | null;
          performance_trend: 'improving' | 'plateau' | 'regressing' | null;
          weight_trend_delta_kg: number | null;
          calorie_adherence_pct: number | null;
          skipped_workouts_streak: number;
          churn_risk: 'low' | 'medium' | 'high';
          deload_recommended: boolean;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['coaching_signals']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['coaching_signals']['Row']>;
        Relationships: [];
      };
      adaptation_events: {
        Row: {
          id: string;
          user_id: string;
          coaching_signal_id: string | null;
          event_type:
            | 'workout_volume_adjusted'
            | 'nutrition_target_adjusted'
            | 'deload_triggered'
            | 'program_regenerated'
            | 'tone_adjusted';
          description: string;
          payload: Json;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['adaptation_events']['Row']> & {
          user_id: string;
          event_type: Database['public']['Tables']['adaptation_events']['Row']['event_type'];
          description: string;
        };
        Update: Partial<Database['public']['Tables']['adaptation_events']['Row']>;
        Relationships: [];
      };
      subscriptions: {
        Row: {
          user_id: string;
          revenuecat_app_user_id: string | null;
          product_id: string | null;
          entitlement_id: string | null;
          status: 'active' | 'trialing' | 'expired' | 'cancelled' | 'billing_issue';
          store: 'app_store' | 'play_store' | null;
          current_period_start: string | null;
          current_period_end: string | null;
          will_renew: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['subscriptions']['Row']> & { user_id: string };
        Update: Partial<Database['public']['Tables']['subscriptions']['Row']>;
        Relationships: [];
      };
      entitlement_events: {
        Row: {
          id: string;
          user_id: string | null;
          revenuecat_event_id: string | null;
          event_type: string;
          raw_payload: Json;
          received_at: string;
        };
        Insert: Partial<Database['public']['Tables']['entitlement_events']['Row']> & {
          event_type: string;
          raw_payload: Json;
        };
        Update: Partial<Database['public']['Tables']['entitlement_events']['Row']>;
        Relationships: [];
      };
      referral_codes: {
        Row: {
          id: string;
          owner_id: string;
          code: string;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['referral_codes']['Row']> & {
          owner_id: string;
          code: string;
        };
        Update: Partial<Database['public']['Tables']['referral_codes']['Row']>;
        Relationships: [];
      };
      referrals: {
        Row: {
          id: string;
          referral_code_id: string;
          referrer_id: string;
          referred_id: string;
          status: 'pending' | 'completed' | 'rewarded';
          completed_at: string | null;
          reward_granted_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['referrals']['Row']> & {
          referral_code_id: string;
          referrer_id: string;
          referred_id: string;
        };
        Update: Partial<Database['public']['Tables']['referrals']['Row']>;
        Relationships: [];
      };
      achievements: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          icon: string | null;
          category: 'workout' | 'nutrition' | 'streak' | 'social' | 'milestone';
          criteria: Json;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['achievements']['Row']> & {
          slug: string;
          name: string;
          description: string;
          category: Database['public']['Tables']['achievements']['Row']['category'];
        };
        Update: Partial<Database['public']['Tables']['achievements']['Row']>;
        Relationships: [];
      };
      user_achievements: {
        Row: {
          id: string;
          user_id: string;
          achievement_id: string;
          unlocked_at: string;
        };
        Insert: Partial<Database['public']['Tables']['user_achievements']['Row']> & {
          user_id: string;
          achievement_id: string;
        };
        Update: Partial<Database['public']['Tables']['user_achievements']['Row']>;
        Relationships: [];
      };
      challenges: {
        Row: {
          id: string;
          created_by: string | null;
          name: string;
          description: string | null;
          challenge_type: 'workout_count' | 'streak' | 'weight_loss' | 'custom';
          start_date: string;
          end_date: string;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['challenges']['Row']> & {
          name: string;
          challenge_type: Database['public']['Tables']['challenges']['Row']['challenge_type'];
          start_date: string;
          end_date: string;
        };
        Update: Partial<Database['public']['Tables']['challenges']['Row']>;
        Relationships: [];
      };
      challenge_participants: {
        Row: {
          id: string;
          challenge_id: string;
          user_id: string;
          invited_by: string | null;
          status: 'invited' | 'active' | 'completed';
          progress: Json;
          joined_at: string;
        };
        Insert: Partial<Database['public']['Tables']['challenge_participants']['Row']> & {
          challenge_id: string;
          user_id: string;
        };
        Update: Partial<Database['public']['Tables']['challenge_participants']['Row']>;
        Relationships: [];
      };
      share_events: {
        Row: {
          id: string;
          user_id: string;
          share_type: 'workout_complete' | 'streak' | 'weight_milestone' | 'achievement' | 'challenge_invite';
          reference_id: string | null;
          platform: string | null;
          shared_at: string;
        };
        Insert: Partial<Database['public']['Tables']['share_events']['Row']> & {
          user_id: string;
          share_type: Database['public']['Tables']['share_events']['Row']['share_type'];
        };
        Update: Partial<Database['public']['Tables']['share_events']['Row']>;
        Relationships: [];
      };
      push_tokens: {
        Row: {
          id: string;
          user_id: string;
          expo_push_token: string;
          device_type: 'ios' | 'android' | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['push_tokens']['Row']> & {
          user_id: string;
          expo_push_token: string;
        };
        Update: Partial<Database['public']['Tables']['push_tokens']['Row']>;
        Relationships: [];
      };
      notification_schedule: {
        Row: {
          id: string;
          user_id: string;
          notification_type:
            | 'daily_coaching'
            | 'workout_reminder'
            | 'habit_reminder'
            | 'streak_risk'
            | 'achievement_unlocked'
            | 're_engagement';
          scheduled_for: string;
          status: 'pending' | 'sent' | 'cancelled';
          payload: Json;
          created_at: string;
        };
        Insert: Partial<Database['public']['Tables']['notification_schedule']['Row']> & {
          user_id: string;
          notification_type: Database['public']['Tables']['notification_schedule']['Row']['notification_type'];
          scheduled_for: string;
        };
        Update: Partial<Database['public']['Tables']['notification_schedule']['Row']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
}
