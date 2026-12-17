-- ============================================================================
-- Known gaps in repo migrations for fresh environments (do not stub here):
-- Missing definitions in repo: students, manager_permissions,
-- has_manager_permission, get_current_user_profile, get_auth_academy_id,
-- is_super_admin, is_student_parent.
-- ============================================================================

-- 2a. Three columns on public.curricula
alter table public.curricula
  add column if not exists file_id uuid,
  add column if not exists source_type character varying not null default 'structured',
  add column if not exists curriculum_scope character varying not null default 'academy_private';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'curricula_file_id_fkey'
      and conrelid = 'public.curricula'::regclass
  ) then
    alter table public.curricula
      add constraint curricula_file_id_fkey
      foreign key (file_id) references public.files(id) on delete set null;
  end if;
end $$;

-- 2b. Table public.curriculum_questions
create table if not exists public.curriculum_questions (
  id uuid not null default gen_random_uuid(),
  curriculum_item_id uuid not null,
  question_type text not null default 'multiple_choice'::text,
  question_text jsonb not null default '{}'::jsonb,
  options jsonb not null default '[]'::jsonb,
  correct_answer text not null,
  points integer not null default 1,
  order_index integer not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint curriculum_questions_pkey primary key (id),
  constraint curriculum_questions_item_fkey foreign key (curriculum_item_id)
    references public.curriculum_items(id) on delete cascade,
  constraint curriculum_questions_points_check check (points > 0),
  constraint curriculum_questions_type_check check (
    question_type = any (array['multiple_choice'::text, 'true_false'::text])
  )
);

alter table public.curriculum_questions
  add column if not exists curriculum_item_id uuid,
  add column if not exists question_type text not null default 'multiple_choice'::text,
  add column if not exists question_text jsonb not null default '{}'::jsonb,
  add column if not exists options jsonb not null default '[]'::jsonb,
  add column if not exists correct_answer text,
  add column if not exists points integer not null default 1,
  add column if not exists order_index integer not null default 1,
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default timezone('utc', now()),
  add column if not exists updated_at timestamptz not null default timezone('utc', now());

drop trigger if exists handle_updated_at on public.curriculum_questions;
create trigger handle_updated_at
  before update on public.curriculum_questions
  for each row
  execute function handle_updated_at();

-- 2c. Table public.student_progress
create table if not exists public.student_progress (
  id uuid not null default gen_random_uuid(),
  student_id uuid not null,
  item_id uuid not null,
  status text null default 'in_progress'::text,
  score integer null default 0,
  notes text null,
  completed_at timestamptz null,
  updated_at timestamptz null default now(),
  academy_id uuid not null,
  teacher_id uuid null,
  started_at timestamptz null,
  metadata jsonb not null default '{}'::jsonb,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  constraint student_progress_pkey primary key (id)
);

alter table public.student_progress
  add column if not exists student_id uuid,
  add column if not exists item_id uuid,
  add column if not exists status text default 'in_progress'::text,
  add column if not exists score integer default 0,
  add column if not exists notes text,
  add column if not exists completed_at timestamptz,
  add column if not exists updated_at timestamptz default now(),
  add column if not exists academy_id uuid,
  add column if not exists teacher_id uuid,
  add column if not exists started_at timestamptz,
  add column if not exists metadata jsonb not null default '{}'::jsonb,
  add column if not exists is_archived boolean not null default false,
  add column if not exists created_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_progress_student_id_item_id_key'
      and conrelid = 'public.student_progress'::regclass
  ) then
    alter table public.student_progress
      add constraint student_progress_student_id_item_id_key unique (student_id, item_id);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_progress_score_non_negative_check'
      and conrelid = 'public.student_progress'::regclass
  ) then
    alter table public.student_progress
      add constraint student_progress_score_non_negative_check check (score >= 0);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_progress_status_check'
      and conrelid = 'public.student_progress'::regclass
  ) then
    alter table public.student_progress
      add constraint student_progress_status_check check (
        status = any (array['not_started'::text, 'in_progress'::text, 'completed'::text, 'failed'::text, 'paused'::text])
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_progress_dates_check'
      and conrelid = 'public.student_progress'::regclass
  ) then
    alter table public.student_progress
      add constraint student_progress_dates_check check (
        completed_at is null or started_at is null or completed_at >= started_at
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_progress_student_id_fkey'
      and conrelid = 'public.student_progress'::regclass
  ) then
    alter table public.student_progress
      add constraint student_progress_student_id_fkey
      foreign key (student_id) references public.students(id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_progress_item_id_fkey'
      and conrelid = 'public.student_progress'::regclass
  ) then
    alter table public.student_progress
      add constraint student_progress_item_id_fkey
      foreign key (item_id) references public.curriculum_items(id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_progress_academy_fkey'
      and conrelid = 'public.student_progress'::regclass
  ) then
    alter table public.student_progress
      add constraint student_progress_academy_fkey
      foreign key (academy_id) references public.academies(id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'student_progress_teacher_fkey'
      and conrelid = 'public.student_progress'::regclass
  ) then
    alter table public.student_progress
      add constraint student_progress_teacher_fkey
      foreign key (teacher_id) references public.teachers(id) on delete set null;
  end if;
end $$;

-- 2d. RLS policies
alter table public.curriculum_questions enable row level security;
alter table public.student_progress enable row level security;

drop policy if exists "curriculum_questions_select_policy" on public.curriculum_questions;
create policy "curriculum_questions_select_policy" on public.curriculum_questions
  for select to authenticated
  using (
(EXISTS ( SELECT 1
   FROM ((curriculum_items ci
     JOIN curriculum_levels cl ON ((cl.id = ci.level_id)))
     JOIN curricula c ON ((c.id = cl.curriculum_id)))
  WHERE ((ci.id = curriculum_questions.curriculum_item_id) AND (c.academy_id IN ( SELECT academies.id
           FROM academies
          WHERE (academies.owner_id = auth.uid())
        UNION
         SELECT at.academy_id
           FROM (academy_teachers at
             JOIN teachers t ON ((t.id = at.teacher_id)))
          WHERE ((t.user_id = auth.uid()) AND (COALESCE(at.is_active, true) = true))
        UNION
         SELECT manager_permissions.academy_id
           FROM manager_permissions
          WHERE ((manager_permissions.manager_id = auth.uid()) AND (manager_permissions.is_active = true))
        UNION
         SELECT students.academy_id
           FROM students
          WHERE (students.user_id = auth.uid()))))))
  );

drop policy if exists "curriculum_questions_insert_policy" on public.curriculum_questions;
create policy "curriculum_questions_insert_policy" on public.curriculum_questions
  for insert to authenticated
  with check (
(EXISTS ( SELECT 1
   FROM ((curriculum_items ci
     JOIN curriculum_levels cl ON ((cl.id = ci.level_id)))
     JOIN curricula c ON ((c.id = cl.curriculum_id)))
  WHERE ((ci.id = curriculum_questions.curriculum_item_id) AND (c.academy_id IN ( SELECT academies.id
           FROM academies
          WHERE (academies.owner_id = auth.uid())
        UNION
         SELECT at.academy_id
           FROM (academy_teachers at
             JOIN teachers t ON ((t.id = at.teacher_id)))
          WHERE ((t.user_id = auth.uid()) AND (COALESCE(at.is_active, true) = true))
        UNION
         SELECT manager_permissions.academy_id
           FROM manager_permissions
          WHERE ((manager_permissions.manager_id = auth.uid()) AND (manager_permissions.is_active = true)))))))
  );

drop policy if exists "curriculum_questions_update_policy" on public.curriculum_questions;
create policy "curriculum_questions_update_policy" on public.curriculum_questions
  for update to authenticated
  using (
(EXISTS ( SELECT 1
   FROM ((curriculum_items ci
     JOIN curriculum_levels cl ON ((cl.id = ci.level_id)))
     JOIN curricula c ON ((c.id = cl.curriculum_id)))
  WHERE ((ci.id = curriculum_questions.curriculum_item_id) AND (c.academy_id IN ( SELECT academies.id
           FROM academies
          WHERE (academies.owner_id = auth.uid())
        UNION
         SELECT at.academy_id
           FROM (academy_teachers at
             JOIN teachers t ON ((t.id = at.teacher_id)))
          WHERE ((t.user_id = auth.uid()) AND (COALESCE(at.is_active, true) = true))
        UNION
         SELECT manager_permissions.academy_id
           FROM manager_permissions
          WHERE ((manager_permissions.manager_id = auth.uid()) AND (manager_permissions.is_active = true)))))))
  );

drop policy if exists "curriculum_questions_delete_policy" on public.curriculum_questions;
create policy "curriculum_questions_delete_policy" on public.curriculum_questions
  for delete to authenticated
  using (
(EXISTS ( SELECT 1
   FROM ((curriculum_items ci
     JOIN curriculum_levels cl ON ((cl.id = ci.level_id)))
     JOIN curricula c ON ((c.id = cl.curriculum_id)))
  WHERE ((ci.id = curriculum_questions.curriculum_item_id) AND (c.academy_id IN ( SELECT academies.id
           FROM academies
          WHERE (academies.owner_id = auth.uid())
        UNION
         SELECT at.academy_id
           FROM (academy_teachers at
             JOIN teachers t ON ((t.id = at.teacher_id)))
          WHERE ((t.user_id = auth.uid()) AND (COALESCE(at.is_active, true) = true))
        UNION
         SELECT manager_permissions.academy_id
           FROM manager_permissions
          WHERE ((manager_permissions.manager_id = auth.uid()) AND (manager_permissions.is_active = true)))))))
  );

drop policy if exists "student_progress_select_policy" on public.student_progress;
create policy "student_progress_select_policy" on public.student_progress
  for select to authenticated
  using (
(is_super_admin() OR ((academy_id IS NOT NULL) AND (academy_id = get_auth_academy_id()) AND (has_manager_permission(academy_id, 'progress.view'::text) OR ((COALESCE(is_archived, false) = false) AND (EXISTS ( SELECT 1
   FROM get_current_user_profile() me(role, academy_id, is_deleted)
  WHERE ((me.academy_id = student_progress.academy_id) AND (me.is_deleted = false) AND (me.role = 'teacher'::text)))) AND ((EXISTS ( SELECT 1
   FROM ((students s
     JOIN halaqas h ON ((h.id = s.halaqa_id)))
     JOIN teachers t ON ((t.id = h.teacher_id)))
  WHERE ((s.id = student_progress.student_id) AND (t.user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM ((student_halaqas sh
     JOIN halaqas h ON ((h.id = sh.halaqa_id)))
     JOIN teachers t ON ((t.id = h.teacher_id)))
  WHERE ((sh.student_id = student_progress.student_id) AND (sh.status = 'active'::text) AND (t.user_id = auth.uid())))))) OR (EXISTS ( SELECT 1
   FROM students s
  WHERE ((s.id = student_progress.student_id) AND (s.user_id = auth.uid())))) OR (is_student_parent(student_id, auth.uid()) = true))))
  );

drop policy if exists "student_progress_insert_policy" on public.student_progress;
create policy "student_progress_insert_policy" on public.student_progress
  for insert to authenticated
  with check (
(is_super_admin() OR ((academy_id IS NOT NULL) AND (academy_id = get_auth_academy_id()) AND (has_manager_permission(academy_id, 'progress.manage'::text) OR ((EXISTS ( SELECT 1
   FROM get_current_user_profile() me(role, academy_id, is_deleted)
  WHERE ((me.academy_id = student_progress.academy_id) AND (me.is_deleted = false) AND (me.role = 'teacher'::text)))) AND ((EXISTS ( SELECT 1
   FROM ((students s
     JOIN halaqas h ON ((h.id = s.halaqa_id)))
     JOIN teachers t ON ((t.id = h.teacher_id)))
  WHERE ((s.id = student_progress.student_id) AND (t.user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM ((student_halaqas sh
     JOIN halaqas h ON ((h.id = sh.halaqa_id)))
     JOIN teachers t ON ((t.id = h.teacher_id)))
  WHERE ((sh.student_id = student_progress.student_id) AND (sh.status = 'active'::text) AND (t.user_id = auth.uid())))))))))
  );

drop policy if exists "student_progress_update_policy" on public.student_progress;
create policy "student_progress_update_policy" on public.student_progress
  for update to authenticated
  using (
(is_super_admin() OR ((academy_id IS NOT NULL) AND (academy_id = get_auth_academy_id()) AND (has_manager_permission(academy_id, 'progress.manage'::text) OR ((COALESCE(is_archived, false) = false) AND (EXISTS ( SELECT 1
   FROM get_current_user_profile() me(role, academy_id, is_deleted)
  WHERE ((me.academy_id = student_progress.academy_id) AND (me.is_deleted = false) AND (me.role = 'teacher'::text)))) AND ((EXISTS ( SELECT 1
   FROM ((students s
     JOIN halaqas h ON ((h.id = s.halaqa_id)))
     JOIN teachers t ON ((t.id = h.teacher_id)))
  WHERE ((s.id = student_progress.student_id) AND (t.user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM ((student_halaqas sh
     JOIN halaqas h ON ((h.id = sh.halaqa_id)))
     JOIN teachers t ON ((t.id = h.teacher_id)))
  WHERE ((sh.student_id = student_progress.student_id) AND (sh.status = 'active'::text) AND (t.user_id = auth.uid())))))))))
  )
  with check (
(is_super_admin() OR ((academy_id IS NOT NULL) AND (academy_id = get_auth_academy_id()) AND (has_manager_permission(academy_id, 'progress.manage'::text) OR ((EXISTS ( SELECT 1
   FROM get_current_user_profile() me(role, academy_id, is_deleted)
  WHERE ((me.academy_id = student_progress.academy_id) AND (me.is_deleted = false) AND (me.role = 'teacher'::text)))) AND ((EXISTS ( SELECT 1
   FROM ((students s
     JOIN halaqas h ON ((h.id = s.halaqa_id)))
     JOIN teachers t ON ((t.id = h.teacher_id)))
  WHERE ((s.id = student_progress.student_id) AND (t.user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM ((student_halaqas sh
     JOIN halaqas h ON ((h.id = sh.halaqa_id)))
     JOIN teachers t ON ((t.id = h.teacher_id)))
  WHERE ((sh.student_id = student_progress.student_id) AND (sh.status = 'active'::text) AND (t.user_id = auth.uid())))))))))
  );

drop policy if exists "student_progress_delete_policy" on public.student_progress;
create policy "student_progress_delete_policy" on public.student_progress
  for delete to authenticated
  using (
(is_super_admin() OR ((academy_id IS NOT NULL) AND (academy_id = get_auth_academy_id()) AND has_manager_permission(academy_id, 'progress.manage'::text)))
  );

-- 2e. Function public.submit_curriculum_quiz
create or replace function public.submit_curriculum_quiz(p_curriculum_item_id uuid, p_student_id uuid, p_answers jsonb, p_passing_score integer default 70) returns jsonb language plpgsql
security definer
set search_path = public
as $$
declare
  v_academy_id uuid;
  v_level_passing_score integer;
  v_q record;
  v_selected_raw text;
  v_selected_norm text;
  v_correct_norm text;
  v_is_correct boolean;
  v_total_questions integer := 0;
  v_correct_count integer := 0;
  v_earned_points integer := 0;
  v_total_points integer := 0;
  v_score_percent integer := 0;
  v_passed boolean := false;
  v_details jsonb := '[]'::jsonb;
  v_existing record;
  v_final_status text;
  v_final_score integer;
  v_final_completed_at timestamptz;
  v_progress_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if p_curriculum_item_id is null or p_student_id is null then
    raise exception 'missing_required_ids';
  end if;
  select c.academy_id, coalesce(cl.passing_score, p_passing_score, 70)
  into v_academy_id, v_level_passing_score
  from public.curriculum_items ci
  join public.curriculum_levels cl on cl.id = ci.level_id
  join public.curricula c on c.id = cl.curriculum_id
  where ci.id = p_curriculum_item_id;
  if v_academy_id is null then
    raise exception 'curriculum_item_not_found';
  end if;
  perform 1
  from public.students s
  where s.id = p_student_id
    and s.academy_id = v_academy_id;
  if not found then
    raise exception 'student_not_in_academy';
  end if;
  if not (
    is_super_admin()
    or exists (
      select 1 from public.academies a
      where a.id = v_academy_id and a.owner_id = auth.uid()
    )
    or exists (
      select 1
      from public.academy_teachers at
      join public.teachers t on t.id = at.teacher_id
      where at.academy_id = v_academy_id
        and t.user_id = auth.uid()
        and coalesce(at.is_active, true) = true
    )
    or exists (
      select 1 from public.manager_permissions mp
      where mp.academy_id = v_academy_id
        and mp.manager_id = auth.uid()
        and mp.is_active = true
    )
    or exists (
      select 1 from public.students s
      where s.id = p_student_id and s.user_id = auth.uid()
    )
  ) then
    raise exception 'permission_denied';
  end if;
  for v_q in
    select id, points, correct_answer
    from public.curriculum_questions
    where curriculum_item_id = p_curriculum_item_id
      and coalesce(is_active, true) = true
    order by order_index asc, created_at asc
  loop
    v_total_questions := v_total_questions + 1;
    v_total_points := v_total_points + greatest(coalesce(v_q.points, 1), 1);
    v_selected_raw := coalesce(p_answers ->> v_q.id::text, '');
    v_selected_norm := lower(trim(v_selected_raw));
    v_correct_norm := lower(trim(coalesce(v_q.correct_answer, '')));
    v_is_correct := (v_selected_norm <> '' and v_selected_norm = v_correct_norm);
    if v_is_correct then
      v_correct_count := v_correct_count + 1;
      v_earned_points := v_earned_points + greatest(coalesce(v_q.points, 1), 1);
    end if;
    v_details := v_details || jsonb_build_array(
      jsonb_build_object(
        'question_id', v_q.id,
        'selected_answer', v_selected_raw,
        'is_correct', v_is_correct,
        'points', greatest(coalesce(v_q.points, 1), 1)
      )
    );
  end loop;
  if v_total_questions = 0 then
    raise exception 'no_questions_found';
  end if;
  v_score_percent := round((v_earned_points::numeric / greatest(v_total_points, 1)::numeric) * 100)::integer;
  v_passed := v_score_percent >= coalesce(v_level_passing_score, 70);
  select id, status, score, completed_at
  into v_existing
  from public.student_progress
  where student_id = p_student_id
    and item_id = p_curriculum_item_id
    and academy_id = v_academy_id
    and coalesce(is_archived, false) = false
  order by updated_at desc nulls last, created_at desc nulls last
  limit 1;
  if v_existing.id is not null then
    v_final_status := case
      when v_existing.status = 'completed' or v_passed then 'completed'
      else 'in_progress'
    end;
    v_final_score := greatest(coalesce(v_existing.score, 0), v_score_percent);
    v_final_completed_at := case
      when v_existing.completed_at is not null then v_existing.completed_at
      when v_passed then now()
      else null
    end;
    update public.student_progress
    set status = v_final_status,
        score = v_final_score,
        completed_at = v_final_completed_at,
        updated_at = now(),
        metadata = coalesce(metadata, '{}'::jsonb) || jsonb_build_object(
          'last_quiz', jsonb_build_object(
            'score_percent', v_score_percent,
            'passed', v_passed,
            'correct_count', v_correct_count,
            'total_questions', v_total_questions,
            'passing_score', coalesce(v_level_passing_score, 70),
            'submitted_at', now(),
            'answers', v_details
          )
        )
    where id = v_existing.id
      and academy_id = v_academy_id
    returning id into v_progress_id;
  else
    v_final_status := case when v_passed then 'completed' else 'in_progress' end;
    v_final_score := v_score_percent;
    v_final_completed_at := case when v_passed then now() else null end;
    insert into public.student_progress (
      student_id,
      item_id,
      academy_id,
      status,
      score,
      started_at,
      completed_at,
      updated_at,
      is_archived,
      metadata
    )
    values (
      p_student_id,
      p_curriculum_item_id,
      v_academy_id,
      v_final_status,
      v_final_score,
      now(),
      v_final_completed_at,
      now(),
      false,
      jsonb_build_object(
        'last_quiz', jsonb_build_object(
          'score_percent', v_score_percent,
          'passed', v_passed,
          'correct_count', v_correct_count,
          'total_questions', v_total_questions,
          'passing_score', coalesce(v_level_passing_score, 70),
          'submitted_at', now(),
          'answers', v_details
        )
      )
    )
    returning id into v_progress_id;
  end if;
  return jsonb_build_object(
    'success', true,
    'progress_id', v_progress_id,
    'scorePercent', v_score_percent,
    'bestScorePercent', v_final_score,
    'passed', v_passed,
    'status', v_final_status,
    'correctCount', v_correct_count,
    'totalQuestions', v_total_questions,
    'passingScore', coalesce(v_level_passing_score, 70),
    'details', v_details
  );
end;
$$;

revoke all on function public.submit_curriculum_quiz(uuid, uuid, jsonb, integer) from public;
grant execute on function public.submit_curriculum_quiz(uuid, uuid, jsonb, integer) to authenticated;
grant execute on function public.submit_curriculum_quiz(uuid, uuid, jsonb, integer) to service_role;
