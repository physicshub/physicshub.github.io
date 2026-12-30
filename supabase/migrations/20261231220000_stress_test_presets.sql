-- PhysicsHub community — starter presets of the browser stress test: three
-- levels that differ only in the number of balls, so results can be compared.
-- Signed by the system account of 20260926000000_official_presets.sql. Safe to
-- run more than once: existing presets are skipped.

insert into public.presets (sim_id, title, description, inputs, author_id, featured)
select 'test', v.title, v.description, v.inputs::jsonb,
       '00000000-0000-4000-8000-00000000c0de', true
from (values
  (
    'Level 1: 100 balls',
    'A warm-up. Each ball is checked against all the others, which makes 4,950 pairs at every step. Look at the live values: a device that keeps up stays around 60 fps, with almost no slow frames.',
    '{"numBodies": 100, "size": 0.1, "trailEnabled": false}'
  ),
  (
    'Level 2: 500 balls',
    'Five times the balls of level 1, but about 25 times the work: 124,750 pairs at every step. Watch the P95 frame time, which gets worse before the average does.',
    '{"numBodies": 500, "size": 0.1, "trailEnabled": false}'
  ),
  (
    'Level 3: 1,000 balls',
    'The full load: 499,500 pairs at every step. Expect the frame rate to drop, and the page to respond slowly on a phone or an old computer. To compare two browsers, use windows of the same size.',
    '{"numBodies": 1000, "size": 0.1, "trailEnabled": false}'
  )
) as v(title, description, inputs)
where not exists (
  select 1 from public.presets p
  where p.author_id = '00000000-0000-4000-8000-00000000c0de'
    and p.sim_id = 'test'
    and p.title = v.title
);
