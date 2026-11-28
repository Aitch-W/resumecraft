-- Interview round sessions (one captcha at question generation, session covers 5 grades).
-- Apply on top of the existing rc_captcha / rc_pass / rc_usage schema at publish time.
-- remaining is decremented atomically (compare-and-set) by store-db.takeSession,
-- which reads remaining > 0 before decrementing, so it never goes negative.
-- Platform DDL only supports NULL / NOT NULL / PRIMARY KEY / UNIQUE: no CHECK or
-- DEFAULT; created_at stays nullable and unused, like rc_captcha / rc_pass.
create table app.rc_session (
  token uuid primary key,
  device text not null,
  remaining integer not null,
  expires_at timestamptz not null,
  created_at timestamptz
);
create index rc_session_expires_idx on app.rc_session (expires_at);