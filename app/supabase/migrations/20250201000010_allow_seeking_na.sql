-- Allow 'na' as a valid seeking value (N/A option in UI)
alter table posts drop constraint posts_seeking_check;
alter table posts add constraint posts_seeking_check check (seeking in ('male', 'female', 'na'));
