-- Seed the achievements catalog (Phase 10 — Viral Growth Activation).
-- `criteria` is read by the achievement-check Edge Function: every row has a
-- `metric` (workout_count | habit_streak_days | nutrition_streak_days |
-- referral_count | weight_loss_kg) and a `threshold` the metric must reach.
-- Referral criteria additionally require status = 'rewarded' since a referral
-- only counts once the referred user actually subscribes (see
-- revenuecat-webhook, which unlocks the first-referral achievement directly
-- and marks referrals rewarded).

insert into public.achievements (slug, name, description, icon, category, criteria) values
  ('first-workout', 'First Rep', 'Complete your first workout with Jack.', 'barbell-outline', 'workout', '{"metric": "workout_count", "threshold": 1}'::jsonb),
  ('workout-5', 'Getting Started', 'Complete 5 workouts.', 'barbell-outline', 'workout', '{"metric": "workout_count", "threshold": 5}'::jsonb),
  ('workout-25', 'Committed', 'Complete 25 workouts.', 'medal-outline', 'workout', '{"metric": "workout_count", "threshold": 25}'::jsonb),
  ('workout-100', 'Iron Will', 'Complete 100 workouts.', 'trophy-outline', 'workout', '{"metric": "workout_count", "threshold": 100}'::jsonb),
  ('streak-7', 'One Week Strong', 'Hit a 7-day streak on any habit.', 'flame-outline', 'streak', '{"metric": "habit_streak_days", "threshold": 7}'::jsonb),
  ('streak-30', 'Habit Master', 'Hit a 30-day streak on any habit.', 'flame-outline', 'streak', '{"metric": "habit_streak_days", "threshold": 30}'::jsonb),
  ('nutrition-streak-7', 'Fueled Up', 'Log your nutrition 7 days in a row.', 'restaurant-outline', 'nutrition', '{"metric": "nutrition_streak_days", "threshold": 7}'::jsonb),
  ('nutrition-streak-30', 'Nutrition Pro', 'Log your nutrition 30 days in a row.', 'restaurant-outline', 'nutrition', '{"metric": "nutrition_streak_days", "threshold": 30}'::jsonb),
  ('first-referral', 'Bring a Friend', 'A friend you invited subscribed to Jack Premium.', 'people-outline', 'social', '{"metric": "referral_count", "threshold": 1, "status": "rewarded"}'::jsonb),
  ('referral-3', 'Community Builder', '3 friends you invited subscribed to Jack Premium.', 'people-outline', 'social', '{"metric": "referral_count", "threshold": 3, "status": "rewarded"}'::jsonb),
  ('weight-loss-2', 'Momentum', 'Lose your first 2kg since you started tracking.', 'trending-down-outline', 'milestone', '{"metric": "weight_loss_kg", "threshold": 2}'::jsonb),
  ('weight-loss-5', 'Transformation', 'Lose 5kg since you started tracking.', 'trending-down-outline', 'milestone', '{"metric": "weight_loss_kg", "threshold": 5}'::jsonb);
