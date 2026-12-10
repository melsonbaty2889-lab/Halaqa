CREATE TABLE public.attendance (
  id uuid not null default gen_random_uuid (),
  academy_id uuid not null,
  halaqa_id uuid not null,
  student_id uuid not null,
  teacher_id uuid null,
  date date not null default CURRENT_DATE,
  status text not null,
  retention_assignment text null,
  new_memorization text null,
  session_grade numeric null,
  notes text null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone null default now(),
  quarter_index integer null default 1,
  juz integer null default 1,
  quarter_in_hizb integer null default 1,
  lesson_activity text null,
  session_id uuid null,
  constraint attendance_pkey primary key (id),
  constraint unique_student_halaqa_date unique (student_id, halaqa_id, date),
  constraint attendance_session_id_fkey foreign KEY (session_id) references attendance_sessions (id) on delete CASCADE,
  constraint attendance_student_id_fkey foreign KEY (student_id) references students (id) on delete CASCADE,
  constraint attendance_teacher_id_fkey foreign KEY (teacher_id) references teachers (id) on delete set null,
  constraint attendance_academy_fkey foreign KEY (academy_id) references academies (id) on delete CASCADE,
  constraint attendance_halaqa_id_fkey foreign KEY (halaqa_id) references halaqas (id) on delete CASCADE,
  constraint attendance_status_check check (
    (
      status = any (
        array[
          'present'::text,
          'absent'::text,
          'late'::text,
          'excused'::text
        ]
      )
    )
  )
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_attendance_date on public.attendance using btree (academy_id, date) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_attendance_student_id on public.attendance using btree (student_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_attendance_halaqa_id on public.attendance using btree (halaqa_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_attendance_teacher_id on public.attendance using btree (teacher_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_attendance_session_id on public.attendance using btree (session_id) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_attendance_student_date on public.attendance using btree (academy_id, student_id, date) TABLESPACE pg_default;

CREATE TRIGGER audit_attendance_trigger
AFTER INSERT
or DELETE
or
update on attendance for EACH row
execute FUNCTION log_table_activity ();

CREATE TRIGGER set_updated_at BEFORE
update on attendance for EACH row
execute FUNCTION handle_updated_at ();

CREATE TRIGGER trg_attendance_student_halaqa_academy BEFORE INSERT
or
update OF student_id,
halaqa_id on attendance for EACH row
execute FUNCTION check_cross_ref_same_academy ('students', 'student_id', 'halaqas', 'halaqa_id');

CREATE TRIGGER trigger_update_student_streak
AFTER INSERT
or
update on attendance for EACH row
execute FUNCTION update_student_streak_on_attendance ();
