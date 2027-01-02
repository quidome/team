//! `GET /api/season`: all events of a season for the page "Season" (story A of start page and
//! season): the games of the team and the possible duty games, and the training days and
//! trainings, in one list with their ISO weeks.

use std::collections::{BTreeMap, BTreeSet};

use axum::Json;
use axum::extract::{Query, State};
use chrono::{NaiveDate, NaiveDateTime};
use serde::Serialize;
use team_core::{
    Absence, Assignment, Club, ClubNumber, DriverPart, DutyKind, DutyPlace, Event, EventKind,
    EventLook, FollowedTeam, Game, GameAttendance, GameCount, GameDuties, GameMoment, GamePlaces,
    GameWarnings, HalfSeasons, HomeOrAway, ListRow, Outcome, PlaceKind, PlacesOf, Player, PlayerId,
    PlayerRole, Schedule, ScheduleReason, ScheduledGame, Season, SeasonEvents, SeasonList,
    StoredDuties, StoredGame, Team, TeamNumber, TeamRef, Training, WeeklyTraining,
    answers_in_effect, check_kind, display_names, event_look, game_checked, game_list, game_places,
    game_warnings, half_seasons, has_record, is_ours, iso_week, kept_games, not_entered,
    open_places, players_playing_on, plays_games_on, plays_the_game, required_duties, row_count,
    schedule, season_events, season_list, started, team_games, team_side,
};
use utoipa::ToSchema;

use super::format::{day, query_season};
use super::games::CountView;
use super::trainings::{SeasonQuery, TrainingRow, row_view};
use crate::api::clubs::{ClubView, TeamView};
use crate::app::AppState;
use crate::clock::{current_season, in_netherlands};
use crate::db::StoreError;
use crate::error::AppError;
use crate::game_attendance::SeasonAttendance;
use crate::{
    api, duties, followed_teams, game_attendance, games, players, trainings, weekly_trainings,
};

/// A game of the schedule: the team's games and the home games of other club teams.
#[derive(Debug, Serialize, ToSchema)]
pub struct ScheduleGame {
    /// The source's game id.
    pub id: i64,
    /// Dutch local date, for example "2026-10-31".
    pub date: String,
    /// Dutch local start time, for example "13:00"; `null` when it is not known yet.
    pub start_time: Option<String>,
    /// Full team names, with the club name in front.
    pub home: String,
    pub away: String,
    pub hall: String,
    pub town: String,
    pub reason: ScheduleReasonView,
    /// False: the game is no longer in the game list; it shows until its change is seen, or
    /// while it keeps duties.
    pub in_list: bool,
    /// "Not played" on its date now (`team_core::not_played`): shown as "· Not played".
    pub not_played: bool,
    /// "Checked" on its date now (`team_core::checked`): shown as "· Checked".
    pub checked: bool,
    /// Set only on a coming game with a count: it has started (`team_core::started`), so the count
    /// says "there" and "absent".
    pub started: bool,
    /// The duties of the game, when it has any (`team_core::game_places`).
    pub places: Option<PlacesView>,
    /// The count of a coming game of the team on the start page, and on "Season" with at least
    /// one answer or extra player.
    pub attendance: Option<CountView>,
}

/// The duties of a game, in two parts that count on their own.
#[derive(Debug, Serialize, ToSchema)]
pub struct PlacesView {
    /// The 4 places of the referee committee at a home game of the club.
    pub schedule: Option<SchedulePartView>,
    /// The drivers of an away game of the team.
    pub drivers: Option<DriverPartView>,
    /// A home game of the club whose schedule is not entered and whose places count.
    pub not_entered: bool,
    /// The places of the team that count and have no player.
    pub open_places: usize,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct SchedulePartView {
    /// Referee 1, referee 2, table 1, table 2.
    pub places: Vec<SchedulePlaceView>,
    pub entered: bool,
    /// The places that name the team chosen for the game's season.
    pub of_team: Vec<PlaceView>,
    /// False: the game is no longer a home game of the club.
    pub required: bool,
    /// False: a coming game that is gone or is no longer a home game of the club.
    pub counts: bool,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct DriverPartView {
    pub places: Vec<PlaceView>,
    /// The proposal now: one driver for every 4 players with "plays games" on the date.
    pub proposal: u8,
    /// The number is the proposal (none was set).
    pub proposed: bool,
    /// The proposal dropped below the filled driver places.
    pub more_than_proposed: bool,
    /// False: the game no longer needs drivers of the team.
    pub required: bool,
    pub counts: bool,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct SchedulePlaceView {
    pub kind: PlaceKindView,
    pub number: u8,
    /// `null`: empty ("—").
    pub team: Option<TeamView>,
    /// The team of the place plays this game: the page warns ("This team plays this game.").
    pub plays: bool,
}

#[derive(Debug, Clone, Copy, Serialize, ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum PlaceKindView {
    Referee,
    Table,
}

#[derive(Debug, Clone, Copy, Serialize, ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum DutyKindView {
    Drive,
    Table,
    Referee,
}

/// A duty place of the team.
#[derive(Debug, Serialize, ToSchema)]
pub struct PlaceView {
    pub kind: DutyKindView,
    pub number: u8,
    /// A player is on the place.
    pub filled: bool,
    /// The player on the place, when filled.
    pub player: Option<PlayerOnPlaceView>,
}

/// A player and the name shown ("Anna", or "Anna B." when two players share a first name).
#[derive(Debug, Serialize, ToSchema)]
pub struct PlayerNameView {
    pub id: i64,
    pub name: String,
}

/// The player on a duty place, with the outcome after the game.
#[derive(Debug, Serialize, ToSchema)]
pub struct PlayerOnPlaceView {
    pub id: i64,
    pub name: String,
    /// The player has no role "plays games" on the date of the game ("Not in the team on this
    /// date").
    pub not_in_team: bool,
    pub outcome: OutcomeView,
    /// The player who did it instead ("Someone else"), with `outcome` `done_by`.
    pub done_by: Option<PlayerNameView>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, serde::Deserialize, ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum OutcomeView {
    AsPlanned,
    DoneBy,
    NotDone,
}

impl From<PlaceKind> for PlaceKindView {
    fn from(kind: PlaceKind) -> Self {
        match kind {
            PlaceKind::Referee => Self::Referee,
            PlaceKind::Table => Self::Table,
        }
    }
}

impl From<DutyKind> for DutyKindView {
    fn from(kind: DutyKind) -> Self {
        match kind {
            DutyKind::Drive => Self::Drive,
            DutyKind::Table => Self::Table,
            DutyKind::Referee => Self::Referee,
        }
    }
}

impl From<&TeamRef> for TeamView {
    fn from(team: &TeamRef) -> Self {
        Self {
            number: team.number.0,
            name: team.name.clone(),
        }
    }
}

/// What the views of the places of one game need besides its places: the players on them.
struct PlacesOfGame<'a> {
    duties: &'a SeasonDuties,
    assignments: &'a [Assignment],
    game: &'a Game,
}

impl PlacesOfGame<'_> {
    fn name(&self, player: PlayerId) -> PlayerNameView {
        PlayerNameView {
            id: player.0,
            name: self.duties.names.get(&player).cloned().unwrap_or_default(),
        }
    }

    fn place_view(&self, place: &DutyPlace) -> PlaceView {
        let assignment = self
            .assignments
            .iter()
            .find(|assignment| (assignment.kind, assignment.number) == (place.kind, place.number));
        PlaceView {
            kind: place.kind.into(),
            number: place.number,
            filled: place.filled,
            player: assignment.map(|assignment| {
                let PlayerNameView { id, name } = self.name(assignment.planned);
                let (outcome, done_by) = match assignment.outcome {
                    Outcome::AsPlanned => (OutcomeView::AsPlanned, None),
                    Outcome::DoneBy(player) => (OutcomeView::DoneBy, Some(self.name(player))),
                    Outcome::NotDone => (OutcomeView::NotDone, None),
                };
                PlayerOnPlaceView {
                    id,
                    name,
                    not_in_team: !plays_games_on(
                        &self.duties.roles,
                        assignment.planned,
                        self.game.date,
                    ),
                    outcome,
                    done_by,
                }
            }),
        }
    }

    fn drivers_view(&self, part: &DriverPart) -> DriverPartView {
        DriverPartView {
            places: part
                .places
                .iter()
                .map(|place| self.place_view(place))
                .collect(),
            proposal: part.proposal,
            proposed: part.proposed,
            more_than_proposed: part.more_than_proposed,
            required: part.required,
            counts: part.counts,
        }
    }

    fn view(&self, places: &GamePlaces) -> PlacesView {
        PlacesView {
            schedule: places.schedule.as_ref().map(|part| SchedulePartView {
                places: part
                    .places
                    .iter()
                    .map(|place| SchedulePlaceView {
                        kind: place.kind.into(),
                        number: place.number,
                        team: place.team.as_ref().map(TeamView::from),
                        plays: place
                            .team
                            .as_ref()
                            .is_some_and(|team| plays_the_game(self.game, team.number)),
                    })
                    .collect(),
                entered: part.entered,
                of_team: part
                    .of_team
                    .iter()
                    .map(|place| self.place_view(place))
                    .collect(),
                required: part.required,
                counts: part.counts,
            }),
            drivers: places.drivers.as_ref().map(|part| self.drivers_view(part)),
            not_entered: not_entered(places),
            open_places: open_places(places),
        }
    }
}

#[derive(Debug, Serialize, ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ScheduleReasonView {
    /// A game of the team, home or away.
    Team,
    /// A home game of another club team: a possible duty game.
    Duty,
    /// No longer in the schedule (for example home and away swapped), kept for its duties or
    /// answers.
    Kept,
}

/// What the duties of the games of a season are made from.
#[derive(Default)]
pub(crate) struct SeasonDuties {
    pub stored: BTreeMap<i64, StoredDuties>,
    /// The roles of the season, for the driver proposal and the choice of a player.
    pub roles: Vec<PlayerRole>,
    /// The players on the places, by source id.
    pub assignments: BTreeMap<i64, Vec<Assignment>>,
    /// The players of the season: a role in it, or on one of its places.
    pub players: Vec<Player>,
    /// The names shown of `players` (`team_core::display_names`).
    pub names: BTreeMap<PlayerId, String>,
    /// The answers and extra players of the games of the season.
    pub attendance: SeasonAttendance,
}

impl SeasonDuties {
    /// The players on the places of the game `source_id`.
    pub fn assignments_of(&self, source_id: i64) -> &[Assignment] {
        self.assignments.get(&source_id).map_or(&[], Vec::as_slice)
    }

    /// The games kept on "Season" for their duties or answers.
    pub fn kept(&self) -> BTreeSet<i64> {
        kept_games(&self.stored, &self.assignments, &self.attendance.answered())
    }

    /// The team has a record at the game `source_id` (`team_core::has_record`).
    pub fn has_record(&self, source_id: i64) -> bool {
        has_record(
            self.stored.get(&source_id),
            self.assignments_of(source_id),
            self.attendance.answers.contains_key(&source_id),
        )
    }

    /// The list of the page of the game `scheduled`, what is stored beside it, and whether it has
    /// a stored answer (also of a player who is not on the list).
    fn list_of(&self, scheduled: &ScheduledGame) -> (Vec<ListRow>, GameAttendance, bool) {
        let source_id = scheduled.game.source_id;
        let answers = self
            .attendance
            .answers
            .get(&source_id)
            .map_or(&[][..], Vec::as_slice);
        let stored = self
            .attendance
            .games
            .get(&source_id)
            .copied()
            .unwrap_or_default();
        // A settled answer counts only while the check holds (story C).
        let answers = answers_in_effect(answers, &stored, scheduled.game.date);
        let list = game_list(&self.players, &self.roles, &answers, scheduled.game.date);
        (list, stored, !answers.is_empty())
    }

    /// The count on the row of `scheduled`, from the list of the page of the game.
    fn row_count(&self, scheduled: &ScheduledGame, without_answers: bool) -> Option<GameCount> {
        let (list, stored, _) = self.list_of(scheduled);
        row_count(
            &list,
            stored.extra_players,
            scheduled.in_list,
            without_answers,
        )
    }

    /// The warnings of the game of the team `scheduled` at `now` (Dutch local time), by the rule
    /// of the page of the game (`team_core::game_warnings`).
    pub fn warnings(&self, scheduled: &ScheduledGame, now: NaiveDateTime) -> GameWarnings {
        let (list, stored, has_answers) = self.list_of(scheduled);
        game_warnings(
            scheduled,
            &list,
            &stored,
            has_answers,
            self.assignments_of(scheduled.game.source_id),
            now,
        )
    }

    /// The view of `places`, the duties of `game`, with the players on them.
    pub fn view(&self, game: &Game, places: &GamePlaces) -> PlacesView {
        PlacesOfGame {
            duties: self,
            assignments: self.assignments_of(game.source_id),
            game,
        }
        .view(places)
    }

    /// The duties of `game` for `team` of `club` at `now` (Dutch local time); `not_played`: the
    /// game is "not played" (decision 0022: the only rule is `team_core::game_places`).
    pub fn places_of(
        &self,
        game: &Game,
        in_list: bool,
        not_played: bool,
        club: ClubNumber,
        team: TeamNumber,
        now: NaiveDateTime,
    ) -> Option<GamePlaces> {
        game_places(
            required_duties(game, club, team),
            self.stored.get(&game.source_id),
            team,
            &self
                .assignments_of(game.source_id)
                .iter()
                .map(|assignment| (assignment.kind, assignment.number))
                .collect(),
            players_playing_on(&self.roles, game.date),
            GameMoment {
                in_list,
                past: game.date < now.date(),
                started: started(game, now),
                not_played,
            },
        )
    }
}

/// The places of all stored games of a season, worked out once for a page or a write: the totals
/// (`team_core::duty_totals`) and the clashes read every stored game, also a past game that left
/// the game list (A1), so the choice of a game and the page "Duties" give the same numbers.
pub(crate) struct SeasonPlaces<'a> {
    places: Vec<(&'a Game, GamePlaces)>,
    /// The games of the team that can block a player (`team_core::team_games`).
    pub team_games: Vec<&'a Game>,
    /// Dutch local time of the page or the write.
    now: NaiveDateTime,
}

impl<'a> SeasonPlaces<'a> {
    pub fn new(
        stored: &'a [StoredGame],
        duties: &SeasonDuties,
        club: ClubNumber,
        team: TeamNumber,
        now: NaiveDateTime,
    ) -> Self {
        let places = stored
            .iter()
            .filter_map(|stored| {
                let places = duties.places_of(
                    &stored.game,
                    stored.in_list,
                    stored.not_played(),
                    club,
                    team,
                    now,
                )?;
                Some((&stored.game, places))
            })
            .collect();
        Self {
            places,
            team_games: team_games(stored, team),
            now,
        }
    }

    /// The games with their places and players, as the totals and the clashes read them.
    pub fn duties<'b>(&'b self, duties: &'b SeasonDuties) -> Vec<GameDuties<'b>> {
        self.places
            .iter()
            .map(|(game, places)| GameDuties {
                game,
                places,
                assignments: duties.assignments_of(game.source_id),
                past: game.date < self.now.date(),
                started: started(game, self.now),
            })
            .collect()
    }
}

/// The stored duties, the players on the places, the roles and the names of `season` of `club`.
pub(crate) async fn duties_of(
    state: &AppState,
    club: ClubNumber,
    season: Season,
) -> Result<SeasonDuties, AppError> {
    let mut db = state.pool.acquire().await.map_err(StoreError::from)?;
    load_duties(state, &mut db, club, season).await
}

/// As [`duties_of`], on `db` (for example a transaction, decision 0033).
pub(crate) async fn load_duties(
    state: &AppState,
    db: &mut sqlx::PgConnection,
    club: ClubNumber,
    season: Season,
) -> Result<SeasonDuties, AppError> {
    let stored = duties::for_season(&mut *db, club, season).await?;
    let assignments = duties::assignments_for_season(&mut *db, club, season).await?;
    let roles = players::roles_in(&mut *db, &[season]).await?;
    let mut of_season: BTreeSet<PlayerId> = roles.iter().map(|role| role.player).collect();
    for assignment in assignments.values().flatten() {
        of_season.insert(assignment.planned);
        if let Outcome::DoneBy(player) = assignment.outcome {
            of_season.insert(player);
        }
    }
    let players: Vec<Player> = players::all(&mut *db, &state.config.player_name_key)
        .await?
        .into_iter()
        .filter(|player| of_season.contains(&player.id))
        .collect();
    let names = display_names(&players);
    let attendance = game_attendance::of_season(&mut *db, club, season).await?;
    Ok(SeasonDuties {
        stored,
        roles,
        assignments,
        players,
        names,
        attendance,
    })
}

impl From<ScheduleReason> for ScheduleReasonView {
    fn from(reason: ScheduleReason) -> Self {
        match reason {
            ScheduleReason::TeamGame => Self::Team,
            ScheduleReason::DutyGame => Self::Duty,
            ScheduleReason::Kept => Self::Kept,
        }
    }
}

impl From<ScheduledGame> for ScheduleGame {
    fn from(scheduled: ScheduledGame) -> Self {
        let game = scheduled.game;
        Self {
            id: game.source_id,
            date: game.date.format("%Y-%m-%d").to_string(),
            start_time: game.start_time.map(|time| time.format("%H:%M").to_string()),
            home: game.home.team_name,
            away: game.away.team_name,
            hall: game.place.hall,
            town: game.place.town,
            reason: scheduled.reason.into(),
            in_list: scheduled.in_list,
            not_played: scheduled.not_played,
            checked: false,
            started: false,
            places: None,
            attendance: None,
        }
    }
}

#[derive(Debug, Serialize, ToSchema)]
pub struct SeasonAnswer {
    /// The season of the events, for example "2026-2027".
    pub season: String,
    pub current_season: String,
    /// Dutch date: events of today and later are coming.
    pub today: String,
    /// The week of today, for the line "Today" without an event.
    pub today_week: WeekView,
    /// The first and last day of the season, for "Add training".
    pub season_first_day: String,
    pub season_last_day: String,
    /// The seasons with trainings, roles, weekly trainings or a choice, and the current and the
    /// chosen season; newest first.
    pub seasons: Vec<String>,
    pub games: GamesState,
    /// The club and team of the season's choice; `null` without a choice (or without a team).
    pub club: Option<ClubView>,
    pub team: Option<TeamView>,
    /// Today and later, nearest first.
    pub coming: Vec<EventView>,
    /// Before today, newest first.
    pub past: Vec<EventView>,
}

#[derive(Debug, Serialize, ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum GamesState {
    /// A team is chosen for the season: its games are in the list.
    Shown,
    /// The current season has no team yet: only trainings.
    TeamNeeded,
    /// An earlier season without a chosen team: only trainings.
    None,
}

/// An ISO week, as in `EventView`.
#[derive(Debug, Serialize, ToSchema)]
pub struct WeekView {
    /// The ISO week number.
    pub week: u32,
    /// The Monday and the Sunday of the week.
    pub week_first_day: String,
    pub week_last_day: String,
}

impl WeekView {
    fn of(date: NaiveDate) -> Result<Self, StoreError> {
        let (week, monday, sunday) =
            iso_week(date).ok_or_else(|| StoreError::Invalid(format!("no week for {date}")))?;
        Ok(Self {
            week,
            week_first_day: day(monday),
            week_last_day: day(sunday),
        })
    }
}

/// One event: a game or a training (or a training day not opened). Exactly one of `game` and
/// `training` is set.
#[derive(Debug, Serialize, ToSchema)]
pub struct EventView {
    /// Dutch local date, for example "2026-10-31".
    pub date: String,
    /// The ISO week number.
    pub week: u32,
    /// The Monday and the Sunday of the week.
    pub week_first_day: String,
    pub week_last_day: String,
    pub game: Option<ScheduleGame>,
    pub training: Option<TrainingRow>,
    /// `lighter`: nothing is left to do (`team_core::event_look`).
    pub look: EventLookView,
    /// The event concerns the team (`team_core::is_ours`).
    pub ours: bool,
    /// Home or away; only for a game of the team.
    pub side: Option<SideView>,
    /// The other team; only for a game of the team.
    pub opponent: Option<String>,
}

#[derive(Debug, Clone, Copy, Serialize, ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum EventLookView {
    Normal,
    Lighter,
}

impl From<EventLook> for EventLookView {
    fn from(look: EventLook) -> Self {
        match look {
            EventLook::Normal => Self::Normal,
            EventLook::Lighter => Self::Lighter,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum SideView {
    Home,
    Away,
}

impl From<HomeOrAway> for SideView {
    fn from(side: HomeOrAway) -> Self {
        match side {
            HomeOrAway::Home => Self::Home,
            HomeOrAway::Away => Self::Away,
        }
    }
}

/// The event (of the season of `games`) with the duties of its game, if it has any, and how its
/// row looks; `now`: Dutch local time.
pub(crate) fn event_view(
    event: &Event,
    places: &PlacesOf,
    games: &SeasonGames,
    now: NaiveDateTime,
) -> Result<EventView, StoreError> {
    let (week, monday, sunday) = event
        .week()
        .ok_or_else(|| StoreError::Invalid(format!("no week for {}", event.date)))?;
    let duties = &games.duties;
    let today = now.date();
    let mut view = EventView {
        date: day(event.date),
        week,
        week_first_day: day(monday),
        week_last_day: day(sunday),
        game: None,
        training: None,
        look: event_look(event, None, false, today).into(),
        ours: is_ours(event, None, false),
        side: None,
        opponent: None,
    };
    match event.kind {
        EventKind::Training(row, state) => view.training = Some(row_view(row, state)),
        EventKind::Game(scheduled) => {
            let id = scheduled.game.source_id;
            let game_places = places.get(&id);
            let mut game = ScheduleGame::from(scheduled.clone());
            game.places = game_places.map(|places| duties.view(&scheduled.game, places));
            // Each check holds only for its own kind of game (`team_core::game_checked`).
            game.checked = game_checked(
                check_kind(scheduled.reason, game_places),
                duties.attendance.games.get(&id),
                duties.stored.get(&id),
                scheduled.game.date,
                scheduled.not_played,
            );
            view.look = event_look(event, game_places, game.checked, today).into();
            view.ours = is_ours(event, game_places, duties.has_record(id));
            if let (ScheduleReason::TeamGame, Some(club), Some(team)) =
                (scheduled.reason, &games.club, &games.team)
            {
                let (side, opponent) = team_side(&scheduled.game, club.number, team.number);
                view.side = Some(side.into());
                view.opponent = Some(opponent.to_owned());
            }
            view.game = Some(game);
        }
    }
    Ok(view)
}

/// A coming event (`event_view`) with, for a game of the team, its count; `without_answers`: also
/// for a game with no answer and no extra player.
pub(crate) fn coming_view(
    event: &Event,
    places: &PlacesOf,
    games: &SeasonGames,
    without_answers: bool,
    now: NaiveDateTime,
) -> Result<EventView, StoreError> {
    let mut view = event_view(event, places, games, now)?;
    if let (Some(game), EventKind::Game(scheduled)) = (view.game.as_mut(), event.kind) {
        if scheduled.reason == ScheduleReason::TeamGame {
            game.attendance = games
                .duties
                .row_count(scheduled, without_answers)
                .map(Into::into);
            game.started = started(&scheduled.game, now);
        }
    }
    Ok(view)
}

#[utoipa::path(
    get,
    path = "/api/season",
    operation_id = "season",
    params(SeasonQuery),
    responses(
        (status = 200, description = "All events of the season, coming and past", body = SeasonAnswer),
        (status = 400, description = "`invalid_season`"),
        (status = 401, description = "Not logged in"),
    )
)]
pub async fn get(
    State(state): State<AppState>,
    Query(query): Query<SeasonQuery>,
) -> Result<Json<SeasonAnswer>, AppError> {
    let season = query_season(query.season, state.clock.as_ref())?;
    let current = current_season(state.clock.as_ref());
    let now = in_netherlands(state.clock.now());
    let today = now.date();
    let games = games_of(&state, season, current, today).await?;
    let places = places_of_season(&games, now);
    let trainings = trainings_of(&state, season).await?;
    let list = trainings.list(season, today);
    let events = trainings.events(&games.schedule, &list);

    let seasons = seasons(&state, current, season).await?;
    Ok(Json(SeasonAnswer {
        season: season.to_string(),
        current_season: current.to_string(),
        today: day(today),
        today_week: WeekView::of(today)?,
        season_first_day: day(season.first_day()),
        season_last_day: day(season.last_day()),
        seasons: seasons.iter().map(ToString::to_string).collect(),
        coming: events
            .coming
            .iter()
            .map(|event| coming_view(event, &places, &games, false, now))
            .collect::<Result<_, _>>()?,
        past: events
            .past
            .iter()
            .map(|event| event_view(event, &places, &games, now))
            .collect::<Result<_, _>>()?,
        games: games.state,
        club: games.club.map(ClubView::from),
        team: games.team.map(TeamView::from),
    }))
}

/// The games of a season for its own choice.
pub(crate) struct SeasonGames {
    pub state: GamesState,
    pub club: Option<Club>,
    pub team: Option<Team>,
    /// Empty without a chosen team.
    pub schedule: Schedule,
    /// The changes not seen yet (the list of changes); 0 outside the current season.
    pub unseen_changes: u32,
    /// The stored duties and the roles of the season; empty without a chosen team.
    pub duties: SeasonDuties,
    /// The club teams known and waiting for each half season, from all stored games of the club
    /// in the season (decision 0039); no half is ready without a chosen team.
    pub halves: HalfSeasons,
}

/// The duties of the games of `games` (the schedule of a season), by source id; empty without a
/// team.
pub(crate) fn places_of_season(games: &SeasonGames, now: NaiveDateTime) -> PlacesOf {
    let (Some(club), Some(team)) = (&games.club, &games.team) else {
        return PlacesOf::new();
    };
    games
        .schedule
        .coming
        .iter()
        .chain(&games.schedule.past)
        .filter_map(|scheduled| {
            let places = games.duties.places_of(
                &scheduled.game,
                scheduled.in_list,
                scheduled.not_played,
                club.number,
                team.number,
                now,
            )?;
            Some((scheduled.game.source_id, places))
        })
        .collect()
}

/// The games of `season` from the team chosen for it. In the current season a gone game shows
/// while its change does, as in the list of changes; an earlier season shows no changes, so its
/// gone games are hidden.
pub(crate) async fn games_of(
    state: &AppState,
    season: Season,
    current: Season,
    today: NaiveDate,
) -> Result<SeasonGames, AppError> {
    let mut db = state.pool.acquire().await.map_err(StoreError::from)?;
    games_in(state, &mut db, season, current, today).await
}

/// As [`games_of`], with every read on `db` (for example a transaction, decision 0033).
pub(crate) async fn games_in(
    state: &AppState,
    db: &mut sqlx::PgConnection,
    season: Season,
    current: Season,
    today: NaiveDate,
) -> Result<SeasonGames, AppError> {
    let choice = followed_teams::for_season(&mut *db, season).await?;
    let Some(FollowedTeam {
        club,
        team: Some(team),
        ..
    }) = choice
    else {
        return Ok(SeasonGames {
            state: if season == current {
                GamesState::TeamNeeded
            } else {
                GamesState::None
            },
            club: None,
            team: None,
            schedule: Schedule::default(),
            unseen_changes: 0,
            duties: SeasonDuties::default(),
            halves: HalfSeasons::default(),
        });
    };
    let stored = games::stored(&mut *db, club.number, season).await?;
    let changes = if season == current {
        api::changes::list(state, &mut *db, club.number, team.number, season, &stored).await?
    } else {
        Vec::new()
    };
    let open: BTreeSet<i64> = changes.iter().map(|change| change.id).collect();
    let unseen_changes = u32::try_from(changes.len())
        .map_err(|_| StoreError::Invalid(format!("{} changes", changes.len())))?;
    let duties = load_duties(state, &mut *db, club.number, season).await?;
    let halves = half_seasons(club.number, &stored);
    let schedule = schedule(
        stored,
        club.number,
        team.number,
        today,
        &open,
        &duties.kept(),
    );
    Ok(SeasonGames {
        state: GamesState::Shown,
        club: Some(club),
        team: Some(team),
        schedule,
        unseen_changes,
        duties,
        halves,
    })
}

/// What the training list of a season is made from; `list` borrows from it.
pub(crate) struct SeasonTrainings {
    pub weekly: Vec<WeeklyTraining>,
    pub trainings: Vec<Training>,
    pub absences: Vec<Absence>,
    /// The roles of the season, of all players.
    pub roles: Vec<PlayerRole>,
}

impl SeasonTrainings {
    /// The training days and trainings of `season` on `today` (`team_core::season_list`).
    pub fn list(&self, season: Season, today: NaiveDate) -> SeasonList<'_> {
        season_list(season, &self.weekly, &self.trainings, today)
    }

    /// The events of `games` and `list` (from `list`), each training with its attendance
    /// (`team_core::season_events`).
    pub fn events<'a>(&self, games: &'a Schedule, list: &'a SeasonList<'a>) -> SeasonEvents<'a> {
        season_events(games, list, &self.absences, &self.roles)
    }
}

/// The weekly trainings, trainings, absences and roles of `season`.
pub(crate) async fn trainings_of(
    state: &AppState,
    season: Season,
) -> Result<SeasonTrainings, AppError> {
    let mut db = state.pool.acquire().await.map_err(StoreError::from)?;
    trainings_in(&mut db, season).await
}

/// As [`trainings_of`], with every read on `db` (for example a transaction, decision 0033).
pub(crate) async fn trainings_in(
    db: &mut sqlx::PgConnection,
    season: Season,
) -> Result<SeasonTrainings, AppError> {
    let weekly = weekly_trainings::for_season(&mut *db, season).await?;
    let trainings = trainings::for_season(&mut *db, season).await?;
    let ids: Vec<_> = trainings.iter().map(|training| training.id).collect();
    let absences = trainings::absences_at(&mut *db, &ids).await?;
    let roles = players::roles_in(&mut *db, &[season]).await?;
    Ok(SeasonTrainings {
        weekly,
        trainings,
        absences,
        roles,
    })
}

/// The seasons to choose from, newest first: those of "Attendance" and the seasons with a choice.
async fn seasons(
    state: &AppState,
    current: Season,
    chosen: Season,
) -> Result<Vec<Season>, StoreError> {
    let mut seasons: BTreeSet<Season> =
        trainings::seasons(&state.pool).await?.into_iter().collect();
    seasons.extend(followed_teams::seasons(&state.pool).await?);
    seasons.extend([current, chosen]);
    Ok(seasons.into_iter().rev().collect())
}
