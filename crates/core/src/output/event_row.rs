//! The row of an event, on "Season" and on the start page: whether something is left to do for it,
//! and whether it concerns the team. One rule for both pages, and the same test as the open items
//! for an event that must still be opened or checked.

use chrono::NaiveDate;

use crate::contribution::attendance::TrainingState;
use crate::contribution::duties::{
    GamePlaces, check_kind, has_team_places, not_entered, open_places,
};
use crate::events::schedule::{ScheduleReason, ScheduledGame};
use crate::output::season_view::{Event, EventKind};

/// How the row of an event looks.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EventLook {
    Normal,
    /// Nothing is left to do: the row is lighter.
    Lighter,
}

/// The game must still be checked: it has a check (`check_kind`), is in the game list, not "not
/// played" and not `checked` (`game_checked`). Only a game before today is an open item for it: the
/// caller looks at the date.
pub(crate) fn needs_check(
    scheduled: &ScheduledGame,
    places: Option<&GamePlaces>,
    checked: bool,
) -> bool {
    scheduled.in_list
        && !scheduled.not_played
        && !checked
        && check_kind(scheduled.reason, places).is_some()
}

/// `Lighter` when nothing is left to do for `event` on `today` (Dutch date). `places`:
/// `game_places` of the game; `checked`: `game_checked` of the game.
///
/// Before today: `Normal` only for an event that must still be opened or checked, as the open
/// items of the start page say; filled places do not matter any more.
///
/// From today: `Lighter` for a training that is checked or cancelled; a game that is not played or
/// checked; another game than of the team, in the game list, whose places of the team are all
/// filled and whose schedule is entered. All else is `Normal`, also another game that left the
/// game list (its row is crossed out).
pub fn event_look(
    event: &Event<'_>,
    places: Option<&GamePlaces>,
    checked: bool,
    today: NaiveDate,
) -> EventLook {
    let lighter = if event.date < today {
        match event.kind {
            EventKind::Training(row, _) => !row.needs_opening() && !row.needs_check(),
            EventKind::Game(scheduled) => !needs_check(scheduled, places, checked),
        }
    } else {
        match event.kind {
            EventKind::Training(row, state) => {
                matches!(state, TrainingState::Cancelled)
                    || row
                        .training
                        .is_some_and(|training| training.checked || training.cancelled)
            }
            EventKind::Game(scheduled) if scheduled.not_played || checked => true,
            EventKind::Game(scheduled) => {
                scheduled.reason != ScheduleReason::TeamGame
                    && scheduled.in_list
                    && places.is_some_and(|places| {
                        has_team_places(places) && open_places(places) == 0 && !not_entered(places)
                    })
            }
        }
    };
    if lighter {
        EventLook::Lighter
    } else {
        EventLook::Normal
    }
}

/// Whether `event` is ours ("ours / not ours" in the word list): a training; a game of the team; a
/// game with table or referee places of the team; or a game with a record of the team
/// (`has_record`: a number of drivers, a player on a place, or an answer). Not ours: another home
/// game of the club, also one kept only because a place names another club team.
pub fn is_ours(event: &Event<'_>, places: Option<&GamePlaces>, has_record: bool) -> bool {
    match event.kind {
        EventKind::Training(..) => true,
        EventKind::Game(scheduled) => {
            has_record
                || check_kind(scheduled.reason, places).is_some()
                || places.is_some_and(has_team_places)
        }
    }
}

#[cfg(test)]
mod tests {
    use std::collections::BTreeMap;

    use super::*;
    use crate::contribution::duties::{StoredDuties, game_checked};
    use crate::contribution::game_attendance::GameAttendance;
    use crate::events::schedule::Schedule;
    use crate::events::training::{SeasonList, SeasonRow, Training, not_checked, not_opened};
    use crate::output::season_view::season_events;
    use crate::output::start_page::tests::{
        date, driver_places, filled_home_places, home_places, row, scheduled, training,
    };
    use crate::output::start_page::{PlacesOf, duty_games_not_checked, games_not_checked};
    use crate::shared::season::Season;

    fn game_event(scheduled: &ScheduledGame) -> Event<'_> {
        Event {
            date: scheduled.game.date,
            start: scheduled.game.start_time,
            kind: EventKind::Game(scheduled),
        }
    }

    /// The look of a game on its own day.
    fn game_look(
        scheduled: &ScheduledGame,
        places: Option<&GamePlaces>,
        checked: bool,
    ) -> EventLook {
        let event = Event {
            date: scheduled.game.date,
            start: scheduled.game.start_time,
            kind: EventKind::Game(scheduled),
        };
        event_look(&event, places, checked, scheduled.game.date)
    }

    /// The look of a training on its own day.
    fn training_look(row: &SeasonRow<'_>, state: TrainingState) -> EventLook {
        let event = Event {
            date: row.date,
            start: Some(row.start),
            kind: EventKind::Training(row, state),
        };
        event_look(&event, None, false, row.date)
    }

    #[test]
    fn a_checked_or_cancelled_training_is_lighter() {
        let on = date(2026, 11, 10);
        let mut checked = training(1, on);
        checked.checked = true;
        assert_eq!(
            training_look(&row(on, Some(&checked)), TrainingState::Absent(7)),
            EventLook::Lighter
        );
        let mut cancelled = training(2, on);
        cancelled.cancelled = true;
        assert_eq!(
            training_look(&row(on, Some(&cancelled)), TrainingState::Cancelled),
            EventLook::Lighter
        );
    }

    #[test]
    fn a_coming_training_and_a_training_day_are_normal() {
        let on = date(2026, 11, 17);
        let opened = training(1, on);
        assert_eq!(
            training_look(&row(on, Some(&opened)), TrainingState::AllThere),
            EventLook::Normal
        );
        assert_eq!(
            training_look(&row(on, None), TrainingState::NotOpened),
            EventLook::Normal
        );
    }

    #[test]
    fn a_game_of_the_team_is_lighter_only_when_checked_or_not_played() {
        let on = date(2026, 11, 21);
        let game = scheduled(1, on, ScheduleReason::TeamGame);
        // All driver places filled is not enough: the game is still to come.
        let drivers = driver_places(9, 3, true);
        assert_eq!(open_places(&drivers), 0);
        assert_eq!(game_look(&game, Some(&drivers), false), EventLook::Normal);
        assert_eq!(game_look(&game, Some(&drivers), true), EventLook::Lighter);
        let mut not_played = game.clone();
        not_played.not_played = true;
        assert_eq!(game_look(&not_played, None, false), EventLook::Lighter);
    }

    #[test]
    fn a_duty_game_is_lighter_when_filled_and_entered_or_not_played() {
        let on = date(2026, 11, 14);
        let game = scheduled(2, on, ScheduleReason::DutyGame);
        assert_eq!(
            game_look(&game, Some(&filled_home_places(true)), false),
            EventLook::Lighter
        );
        let mut not_played = game.clone();
        not_played.not_played = true;
        assert_eq!(
            game_look(
                &not_played,
                Some(&home_places(true, true, true, true, false)),
                false
            ),
            EventLook::Lighter
        );
    }

    #[test]
    fn a_duty_game_with_something_left_to_do_is_normal() {
        let on = date(2026, 11, 14);
        let game = scheduled(2, on, ScheduleReason::DutyGame);
        // An open place of the team.
        assert_eq!(
            game_look(
                &game,
                Some(&home_places(true, true, true, true, false)),
                false
            ),
            EventLook::Normal
        );
        // Filled, but the schedule of the committee is not entered.
        assert_eq!(
            game_look(&game, Some(&filled_home_places(false)), false),
            EventLook::Normal
        );
        // No longer in the game list: crossed out, not lighter.
        let mut gone = game.clone();
        gone.in_list = false;
        assert_eq!(
            game_look(&gone, Some(&filled_home_places(true)), false),
            EventLook::Normal
        );
    }

    #[test]
    fn a_game_that_left_the_game_list_is_lighter_when_not_played_or_checked() {
        let on = date(2026, 11, 14);
        let mut duty = scheduled(2, on, ScheduleReason::DutyGame);
        duty.in_list = false;
        duty.not_played = true;
        assert_eq!(game_look(&duty, None, false), EventLook::Lighter);
        let mut team = scheduled(1, on, ScheduleReason::TeamGame);
        team.in_list = false;
        assert_eq!(game_look(&team, None, true), EventLook::Lighter);
        assert_eq!(game_look(&team, None, false), EventLook::Normal);
    }

    #[test]
    fn a_checked_duty_game_is_lighter_also_with_an_open_place() {
        let game = scheduled(2, date(2026, 11, 14), ScheduleReason::DutyGame);
        let open = home_places(true, true, true, true, false);
        assert_eq!(game_look(&game, Some(&open), true), EventLook::Lighter);
    }

    #[test]
    fn before_today_filled_places_do_not_matter_but_the_check_does() {
        let on = date(2026, 11, 14);
        let today = date(2026, 11, 15);
        let duty = scheduled(2, on, ScheduleReason::DutyGame);
        let filled = filled_home_places(true);
        let open = home_places(true, true, true, true, true);
        assert_eq!(
            event_look(&game_event(&duty), Some(&filled), false, today),
            EventLook::Normal
        );
        assert_eq!(
            event_look(&game_event(&duty), Some(&open), true, today),
            EventLook::Lighter
        );
        // Without a place of the team there is nothing to check.
        let others = home_places(false, false, true, true, true);
        assert_eq!(
            event_look(&game_event(&duty), Some(&others), false, today),
            EventLook::Lighter
        );
    }

    /// For every kind and state of a past event: it is normal exactly when the open items of the
    /// start page have it.
    #[test]
    fn a_past_event_is_normal_exactly_when_an_open_item_has_it() {
        let today = date(2026, 12, 1);
        let day = |n: u32| date(2026, 11, n);

        let trainings = [
            training(1, day(1)),
            Training {
                checked: true,
                ..training(2, day(2))
            },
            Training {
                cancelled: true,
                ..training(3, day(3))
            },
            Training {
                cancelled: true,
                checked: true,
                ..training(4, day(4))
            },
        ];
        let mut rows: Vec<_> = trainings.iter().map(|t| row(t.date, Some(t))).collect();
        rows.push(row(day(5), None));
        rows.reverse();

        let mut games = Vec::new();
        let mut places = PlacesOf::new();
        let mut stored = BTreeMap::new();
        let mut checks = BTreeMap::new();
        let mut id = 0;
        for reason in [
            ScheduleReason::TeamGame,
            ScheduleReason::DutyGame,
            ScheduleReason::Kept,
        ] {
            for bits in 0..16_u8 {
                let [in_list, not_played, checked, team_place] =
                    [0, 1, 2, 3].map(|bit| bits & (1 << bit) != 0);
                id += 1;
                let game = ScheduledGame {
                    in_list,
                    not_played,
                    ..scheduled(id, day(10), reason)
                };
                places.insert(id, home_places(true, team_place, true, in_list, true));
                if checked {
                    let checked_for = Some(game.game.date);
                    stored.insert(
                        id,
                        StoredDuties {
                            checked_for,
                            ..StoredDuties::default()
                        },
                    );
                    checks.insert(
                        id,
                        GameAttendance {
                            checked_for,
                            ..GameAttendance::default()
                        },
                    );
                }
                games.push(game);
            }
        }
        let list = SeasonList {
            coming: Vec::new(),
            past: rows,
        };
        let schedule = Schedule {
            coming: Vec::new(),
            past: games,
        };
        let season = Season::of(today);
        let mut open_days = not_opened(&list);
        open_days.extend(not_checked(&list));
        let mut open_games: Vec<i64> = games_not_checked(season, &schedule.past, &checks, today)
            .into_iter()
            .chain(duty_games_not_checked(
                season,
                &schedule.past,
                &places,
                &stored,
                today,
            ))
            .map(|game| game.id)
            .collect();
        open_games.sort_unstable();
        // Each list has something, and not everything.
        assert_eq!(open_days, [day(5), day(1)]);
        assert!(!open_games.is_empty() && open_games.len() < schedule.past.len());

        for event in season_events(&schedule, &list, &[], &[]).past {
            let (look, open) = match event.kind {
                EventKind::Training(..) => (
                    event_look(&event, None, false, today),
                    open_days.contains(&event.date),
                ),
                EventKind::Game(scheduled) => {
                    let id = scheduled.game.source_id;
                    let checked = game_checked(
                        check_kind(scheduled.reason, places.get(&id)),
                        checks.get(&id),
                        stored.get(&id),
                        scheduled.game.date,
                        scheduled.not_played,
                    );
                    (
                        event_look(&event, places.get(&id), checked, today),
                        open_games.contains(&id),
                    )
                }
            };
            assert_eq!(look == EventLook::Normal, open, "{event:?}");
        }
    }

    #[test]
    fn ours_are_the_trainings_the_games_of_the_team_and_games_with_its_places_or_records() {
        let on = date(2026, 11, 14);
        let day = row(on, None);
        let training = Event {
            date: on,
            start: Some(day.start),
            kind: EventKind::Training(&day, TrainingState::NotOpened),
        };
        assert!(is_ours(&training, None, false));

        let team = scheduled(1, on, ScheduleReason::TeamGame);
        assert!(is_ours(&game_event(&team), None, false));

        let with_place = home_places(false, true, true, true, false);
        let without = home_places(true, false, true, true, false);
        let other = scheduled(2, on, ScheduleReason::DutyGame);
        assert!(is_ours(&game_event(&other), Some(&with_place), false));
        assert!(!is_ours(&game_event(&other), Some(&without), false));
        assert!(!is_ours(&game_event(&other), None, false));

        // Kept: ours by a place of the team, or by its record (drivers, a player, an answer); not
        // when only a place of another club team keeps it.
        let kept = scheduled(3, on, ScheduleReason::Kept);
        let out_of_use = home_places(false, true, false, false, false);
        assert!(is_ours(&game_event(&kept), Some(&out_of_use), false));
        assert!(is_ours(&game_event(&kept), None, true));
        assert!(!is_ours(&game_event(&kept), Some(&without), false));
    }
}
