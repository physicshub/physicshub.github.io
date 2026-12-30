-- Official presets that described something the simulation no longer does:
-- HorizontalSpring now has a real friction coefficient (it was passing damping),
-- and in VectorsOperations B is dragged instead of following the pointer.
-- Safe to run twice.

-- 0.204 · 1 kg · 9.81 m/s² = 2 N, the friction the text talks about.
update public.presets
set inputs = '{"bobMass": 1, "springK": 50, "bobDamping": 0, "frictionMu": 0.204}'::jsonb
where author_id = '00000000-0000-4000-8000-00000000c0de'
  and sim_id = 'HorizontalSpring'
  and title = 'Friction, not damping';

update public.presets
set description = replace(description, 'Move the pointer to change B', 'Drag the tip of B')
where author_id = '00000000-0000-4000-8000-00000000c0de'
  and sim_id = 'VectorsOperations'
  and title = 'Parallelogram rule';

update public.presets
set description = replace(description, 'B follows the pointer', 'drag the tip of B')
where author_id = '00000000-0000-4000-8000-00000000c0de'
  and sim_id = 'VectorsOperations'
  and title = 'When the dot product is zero';
