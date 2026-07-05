-- Seed the shared exercise library. Covers every equipment tier collected
-- during onboarding (bodyweight, home dumbbells, resistance bands, gym) and
-- every muscle group, so the template program generator (Phase 3) always
-- has enough exercises to build a full split regardless of a user's
-- equipment access or experience level.

insert into public.exercises (name, slug, category, primary_muscle_group, equipment, difficulty, instructions) values
  ('Push-Up', 'push-up', 'strength', 'chest', '{bodyweight}', 'beginner', 'Keep your core tight and lower your chest to the floor, then press back up.'),
  ('Bodyweight Squat', 'bodyweight-squat', 'strength', 'legs', '{bodyweight}', 'beginner', 'Feet shoulder-width apart, sit back and down, keep your chest up.'),
  ('Walking Lunge', 'walking-lunge', 'strength', 'legs', '{bodyweight}', 'beginner', 'Step forward into a lunge, alternating legs as you move forward.'),
  ('Plank', 'plank', 'core', 'core', '{bodyweight}', 'beginner', 'Hold a straight line from head to heels, bracing your core.'),
  ('Glute Bridge', 'glute-bridge', 'strength', 'legs', '{bodyweight}', 'beginner', 'Lie on your back, drive through your heels to lift your hips.'),
  ('Mountain Climbers', 'mountain-climbers', 'cardio', 'cardio', '{bodyweight}', 'beginner', 'From a plank, drive knees toward your chest alternately at pace.'),
  ('Burpee', 'burpee', 'cardio', 'full_body', '{bodyweight}', 'intermediate', 'Squat, kick back to a plank, push up, then jump explosively.'),
  ('Pull-Up', 'pull-up', 'strength', 'back', '{bodyweight}', 'advanced', 'Hang from a bar and pull your chin above it, controlling the descent.'),
  ('Tricep Dip', 'tricep-dip', 'strength', 'arms', '{bodyweight}', 'intermediate', 'Using a bench or chair, lower your body by bending your elbows, then press up.'),
  ('Superman', 'superman', 'strength', 'back', '{bodyweight}', 'beginner', 'Lie face down and lift your arms and legs off the floor together.'),
  ('Bicycle Crunch', 'bicycle-crunch', 'core', 'core', '{bodyweight}', 'beginner', 'Alternate bringing elbow to opposite knee in a pedaling motion.'),
  ('Jumping Jacks', 'jumping-jacks', 'cardio', 'cardio', '{bodyweight}', 'beginner', 'Jump feet apart while raising arms overhead, then return.'),
  ('High Knees', 'high-knees', 'cardio', 'cardio', '{bodyweight}', 'beginner', 'Run in place, driving knees up toward hip height.'),
  ('Wall Sit', 'wall-sit', 'strength', 'legs', '{bodyweight}', 'beginner', 'Slide down a wall until thighs are parallel to the floor and hold.'),
  ('Dumbbell Bench Press', 'dumbbell-bench-press', 'strength', 'chest', '{home_dumbbells,gym}', 'intermediate', 'Press dumbbells up from chest level while lying on a bench or floor.'),
  ('Dumbbell Row', 'dumbbell-row', 'strength', 'back', '{home_dumbbells,gym}', 'beginner', 'Hinge forward and pull the dumbbell to your hip, squeezing your back.'),
  ('Dumbbell Shoulder Press', 'dumbbell-shoulder-press', 'strength', 'shoulders', '{home_dumbbells,gym}', 'intermediate', 'Press dumbbells overhead from shoulder height until arms are extended.'),
  ('Dumbbell Bicep Curl', 'dumbbell-bicep-curl', 'strength', 'arms', '{home_dumbbells,gym}', 'beginner', 'Curl the dumbbells toward your shoulders, keeping elbows tucked.'),
  ('Dumbbell Goblet Squat', 'dumbbell-goblet-squat', 'strength', 'legs', '{home_dumbbells,gym}', 'beginner', 'Hold a dumbbell at your chest and squat, keeping your torso upright.'),
  ('Dumbbell Romanian Deadlift', 'dumbbell-romanian-deadlift', 'strength', 'legs', '{home_dumbbells,gym}', 'intermediate', 'Hinge at the hips, lowering dumbbells along your legs, then stand tall.'),
  ('Dumbbell Lateral Raise', 'dumbbell-lateral-raise', 'strength', 'shoulders', '{home_dumbbells,gym}', 'beginner', 'Raise dumbbells out to the sides until arms are parallel to the floor.'),
  ('Dumbbell Tricep Extension', 'dumbbell-tricep-extension', 'strength', 'arms', '{home_dumbbells,gym}', 'beginner', 'Lower a dumbbell behind your head, then extend your arms overhead.'),
  ('Band Pull-Apart', 'band-pull-apart', 'strength', 'back', '{resistance_bands}', 'beginner', 'Hold the band at arm''s length and pull it apart at chest height.'),
  ('Band Squat', 'band-squat', 'strength', 'legs', '{resistance_bands}', 'beginner', 'Stand on the band, hold handles at shoulders, and squat down.'),
  ('Band Bicep Curl', 'band-bicep-curl', 'strength', 'arms', '{resistance_bands}', 'beginner', 'Stand on the band and curl the handles toward your shoulders.'),
  ('Band Row', 'band-row', 'strength', 'back', '{resistance_bands}', 'beginner', 'Anchor the band and pull the handles toward your torso.'),
  ('Barbell Back Squat', 'barbell-back-squat', 'strength', 'legs', '{gym}', 'advanced', 'Bar across your upper back, squat down until thighs are parallel, drive up.'),
  ('Barbell Deadlift', 'barbell-deadlift', 'strength', 'back', '{gym}', 'advanced', 'Hinge down and lift the bar by driving through your heels to standing.'),
  ('Barbell Bench Press', 'barbell-bench-press', 'strength', 'chest', '{gym}', 'advanced', 'Lower the bar to your chest and press it back to full arm extension.'),
  ('Lat Pulldown Machine', 'lat-pulldown-machine', 'strength', 'back', '{gym}', 'beginner', 'Pull the bar down to your upper chest, then control it back up.'),
  ('Leg Press Machine', 'leg-press-machine', 'strength', 'legs', '{gym}', 'beginner', 'Press the platform away by extending your legs, then return with control.'),
  ('Cable Tricep Pushdown', 'cable-tricep-pushdown', 'strength', 'arms', '{gym}', 'beginner', 'Push the cable attachment down until your arms are fully extended.'),
  ('Treadmill Run', 'treadmill-run', 'cardio', 'cardio', '{gym}', 'beginner', 'Maintain a steady running pace for the prescribed duration.');
