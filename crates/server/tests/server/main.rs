//! The server tests in one program.
#![allow(clippy::unwrap_used, clippy::expect_used)]

#[path = "../common/mod.rs"]
mod common;

mod attendance;
mod attendance_games;
mod changes;
mod checked;
mod dev_bypass;
mod duties;
mod duty_checks;
mod game_attendance;
mod games;
mod health;
mod login;
mod messages;
mod migrations;
mod nightly;
mod not_played;
mod player_names;
mod players;
mod players_storage;
mod readings;
mod report;
mod season;
mod source;
mod start;
mod storage;
mod team;
mod team_choice;
mod trainings;
mod web;
mod weekly_trainings;
