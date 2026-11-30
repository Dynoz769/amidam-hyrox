-- Starter group. Rename members in the app (Edit on the profile card).
insert into public.members (id, name, avatar_emoji, avatar_color, goal, status, weekly_target, calorie_target) values
  ('11111111-1111-4111-8111-111111111111', 'Adam',     '🦁', 'lime',   'Sub-75 min HYROX', 'Race prep mode', 5, 2400),
  ('22222222-2222-4222-8222-222222222222', 'Member 2', '🐺', 'cyan',   'Build muscle',     null,             4, 2400),
  ('33333333-3333-4333-8333-333333333333', 'Member 3', '🦅', 'orange', 'Lose 5 kg',        null,             3, 1900),
  ('44444444-4444-4444-8444-444444444444', 'Member 4', '🐉', 'violet', 'Run a 10K',        null,             4, 2400)
on conflict (id) do nothing;

insert into public.routines (id, member_id, name, weekday, exercises) values
  ('aaaaaaa1-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'HYROX Strength', 1,
   '[{"name":"Back Squat","sets":4,"reps":"6"},{"name":"Sled Push","sets":4,"reps":"20 m"},{"name":"Wall Balls","sets":3,"reps":"25"},{"name":"Farmers Carry","sets":3,"reps":"40 m"}]'),
  ('aaaaaaa1-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'Push Day', null,
   '[{"name":"Bench Press","sets":4,"reps":"8"},{"name":"Overhead Press","sets":3,"reps":"10"},{"name":"Incline DB Press","sets":3,"reps":"12"},{"name":"Triceps Pushdown","sets":3,"reps":"15"}]')
on conflict (id) do nothing;

insert into public.challenges (id, title, description, metric, target, start_date, end_date) values
  ('ccccccc1-0000-4000-8000-000000000001', 'December Grind', '16 workouts before the holidays. No excuses.', 'workouts', 16, '2026-12-01', '2026-12-31')
on conflict (id) do nothing;
