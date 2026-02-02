create table contact_channels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  channel_type text not null check (channel_type in ('instagram', 'phone', 'snapchat', 'email')),
  channel_value text not null,

  unique (user_id, channel_type)
);

create index idx_contact_channels_user on contact_channels (user_id);
