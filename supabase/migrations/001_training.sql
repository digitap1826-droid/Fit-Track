begin;
create table public.profiles(
 owner uuid primary key references auth.users(id) on delete cascade,
 version bigint not null default 0, profile jsonb not null,
 created_at timestamptz default now(), updated_at timestamptz default now());
create table public.preferences(owner uuid primary key references profiles on delete cascade, pounds boolean not null);
create table public.exercises(owner uuid references profiles on delete cascade,id int,info jsonb not null check(length(info->>'name')>0),primary key(owner,id));
create table public.workouts(owner uuid references profiles on delete cascade,id int,performed date not null,info jsonb,primary key(owner,id));
create index workout_dates on workouts(owner,performed);
create table public.workout_exercises(owner uuid,session_id int,pos int,exercise_id int not null,primary key(owner,session_id,pos),
foreign key(owner,session_id) references workouts on delete cascade, foreign key(owner,exercise_id) references exercises on delete cascade);
create index movement_history on workout_exercises(owner,exercise_id);
create table public.workout_sets(owner uuid,session_id int,pos int,n int,kg numeric not null check(kg>=0),reps int not null check(reps>0),body numeric check(body>=0),warm boolean not null,
primary key(owner,session_id,pos,n),foreign key(owner,session_id,pos) references workout_exercises on delete cascade);
create table public.templates(owner uuid references profiles on delete cascade,id int,info jsonb,primary key(owner,id));
create table public.template_exercises(owner uuid,template_id int,pos int,exercise_id int not null,sets jsonb,
primary key(owner,template_id,pos),foreign key(owner,template_id) references templates on delete cascade,foreign key(owner,exercise_id) references exercises on delete cascade);
do $$
declare t text;
begin
foreach t in array array['profiles','preferences','exercises','workouts','workout_exercises','workout_sets','templates','template_exercises'] loop
execute format('alter table public.%I enable row level security',t);
execute format('revoke all on public.%I from anon, authenticated',t);
execute format('grant select on public.%I to authenticated',t);
execute format('create policy own_records on public.%I for select to authenticated using (owner=(select auth.uid()))',t);
if t<>'profiles' then execute format('alter table public.%I add created_at timestamptz default now(), add updated_at timestamptz default now()',t);end if;
end loop;
end $$;
create function public.read_training() returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object('version',version,'profile',profile) from public.profiles where owner=auth.uid()
$$;
-- A versioned document retains the draft. Reporting tables are rebuilt atomically.
create function public.save_training(doc jsonb,expected bigint) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
if u is null or jsonb_typeof(doc->'logs') is distinct from 'array' or jsonb_typeof(doc->'lifts') is distinct from 'array' then raise exception 'Invalid profile';end if;
insert into public.profiles(owner,profile) values(u,doc) on conflict do nothing;
update public.profiles set version=version+1,profile=doc,updated_at=now() where owner=u and version=expected;
if not found then raise exception 'Reload to resolve concurrent edits';end if;
delete from public.workouts where owner=u;
delete from public.templates where owner=u;
delete from public.exercises where owner=u;
insert into public.preferences(owner,pounds) values(u,(doc->>'lb')::boolean) on conflict(owner) do update set pounds=excluded.pounds,updated_at=now();
insert into public.exercises(owner,id,info) select u,i-1,v from jsonb_array_elements(doc->'lifts') with ordinality x(v,i);
insert into public.workouts(owner,id,performed,info) select u,i,(v->>'date')::date,v-'items' from jsonb_array_elements(doc->'logs') with ordinality x(v,i);
insert into public.workout_exercises(owner,session_id,pos,exercise_id) select u,i,j,(e->>'id')::int from jsonb_array_elements(doc->'logs') with ordinality x(v,i),jsonb_array_elements(v->'items') with ordinality y(e,j);
insert into public.workout_sets(owner,session_id,pos,n,kg,reps,body,warm) select u,i,j,k,(s->>'kg')::numeric,(s->>'reps')::int,(s->>'body')::numeric,(s->>'warm')::boolean from jsonb_array_elements(doc->'logs') with ordinality x(v,i),jsonb_array_elements(v->'items') with ordinality y(e,j),jsonb_array_elements(e->'sets') with ordinality z(s,k) where (s->>'done')::boolean;
insert into public.templates(owner,id,info) select u,i,v-'items' from jsonb_array_elements(doc->'plans') with ordinality x(v,i);
insert into public.template_exercises(owner,template_id,pos,exercise_id,sets) select u,i,j,(e->>'id')::int,e->'sets' from jsonb_array_elements(doc->'plans') with ordinality x(v,i),jsonb_array_elements(v->'items') with ordinality y(e,j);
end $$;
create function public.delete_account() returns void language sql security definer set search_path='' as $$
delete from auth.users where id=auth.uid()
$$;
revoke all on function public.read_training(),public.save_training(jsonb,bigint),public.delete_account() from public,anon;
grant execute on function public.read_training(),public.save_training(jsonb,bigint),public.delete_account() to authenticated;
commit;
