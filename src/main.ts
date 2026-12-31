// (IPHONE-SAVES 2: first of all, before any module reads the storage: a storage that cannot be reached (Safari's Block All Cookies) is
// put in memory, so the game starts instead of stopping on "Could not start")
import './storageSafe';
import './render/pixiMend';
import { lecternLine } from './sim/lectern';
import { chooseKing, kingsOwned, kingSummons, needsKing, settleKings } from './sim/kingsOwned';
import { pickKing } from './kingPick';
import { titleBeat } from './titleBeat';
import { featureOpen, shutFeatures } from './featureGate';
import { holdForGate, sanctumFirst, sanctumStones } from './sim/firstSummon';
import { armKing, convertOld, kingCastList, kingFxOf } from './sim/kingTree';
import { countCasts, passivesOf, settleCasts } from './sim/spellPassives';
import { DAILY_XP, gainKingXp, kingLevel, tellKing, waveXp } from './sim/king';
import { rulerOf, setKingsHere } from './rulerRules';
import { OWNED_CHANGED } from './iapView';
// Legends of the Last Keep: the phone page. The board is drawn with Pixi; the bench, the buttons and the banners are plain
// page elements over it. Before the fight the heroes are dragged (or tapped, then a tile tapped) from the bench onto
// the blue tiles; then the fight plays itself, a fixed tick at a time.

import { checkAppUpdate, inApp } from './appUpdate';
import { Application, Container, Graphics, Sprite, TextureSource, Ticker, UPDATE_PRIORITY } from 'pixi.js';
import { standable, tileAt, type Area } from './sim/board';
import { PHASE2 } from './sim/bossPhases';
import * as toolkit from './sim/toolkit';
import { addUnit, canPlace, fight, heroesPlaced, isDeployTile, place, startBattle, stepBattle, TICK_MS, TIME_LIMIT_MS, unitAt, unplace, type Battle, type BattleEvent, type Boost, type Unit } from './sim/battle';
import { mvpOf, startStats, tally, type FightStats } from './sim/fightStats';
// (`saveSlot`, through this file's `saveRun`: a run of a mode with its own slot is saved there, any other in the ordinary one)
import { wavesOf, type RunMode, hasLives, livesLeft, livesMax, settleLives, isCastHero, isDown, canJoin, sitsOut, armyOfRun, armyRun, benchFull, boostOf, chainOf, dropSlot, fightSeedOf, finish, heroOf, hireBlock, isBossRun, keepCharges, loadRun, runLays, RUN_KEY, RUN_UNREADABLE_KEY, SLOT_KEYS, loadSlot, noteFight, recycle, recycleValue, saveSlot, setSquad, squadLimit, startStage, summon, summonCost, tierOfRun, runTheme, waveArmyOf, type Owned, type Run } from './sim/run';
import { heartsBurned, noteFightStats, notePayout, noteWave, noteXpStart, recapOf } from './sim/runRecap';
import { waveHeadline, waveNotes, type WaveMoments } from './sim/waveCard';
import { gainsSince, snapGains } from './sim/waveGains';
import { drawWaveNotes } from './waveCardView';
// (JRPG-RECAP: the results screen after every fight and atop the run's end recap)
import { playResults, type JrData, type JrPlayer } from './jrpgRecapView';
import { questLines } from './sim/jrpgRecap';
import { fightResult, questSnap, questsMoved, runResult } from './jrpgResults';
import { noteSpoils } from './sim/runSpoils';
import { showRecap } from './recapView';
import { foundRow } from './foundRow';
import { campArtReady } from './camp';
import { comebackTips, type ComebackGo } from './sim/comeback';
import { ARMIES, armyById, theArmy, armyIndex, bossOf, armyUnlocked, clearedCount, settleWave, type ArmyPay } from './sim/armies';
import { drawRunStars } from './armiesView';
import { settleArmyRun, type StarResult } from './sim/armyStars';
import { settleArmyOres, type ArmyOres } from './sim/awakenMats';
import { settleArmyDrop, type DropPaid } from './sim/armyDrops';
import { drawOreGain } from './oreView';
import { TIERS, tierOf } from './sim/tiers';
import { ALL_HEROES, formOf, UNITS } from './sim/units';
import { heroName } from './sim/heroNames';
import { arrowOf, deployChip } from './armyWeaknessRules';
import { isRested, RESTED_RUNS, RESTED_XP, withoutHall } from './sim/hall';
import { openArmyMatchCard } from './armyMatchView';
import { classSigil } from './classSigil';
import { ARMY_MATCH } from './sim/armyWeakness';
import { risenLine } from './sim/wounds';
import { trialShardsLine } from './sim/mythicEcho';
import { assaultGoneLine } from './sim/assaultGone';
import { toolHook, toolsOn } from './toolHooks';
import { GREAT, SEVENTH } from './sim/seventh';
import { roadLost, ROAD_WORDS } from './sim/duchessChain';
import { roadLine } from './duchessMoment';
import type { ClimbBeat } from './sim/climb';
import { settleStudy, studyWords } from './sim/books';
import { fightUse, levelUpWords, settleSkillUse, useOf, useShare } from './sim/skillLevels';
import { isBoss } from './sim/foes';
import { awakenedOf } from './sim/awaken';
import { earn, keepUnreadable, loadMeta, needsStarter, pickStarter, heroRank, recordStars, saveMeta, holdSavesTo, type Meta } from './sim/meta';
import { tellUnreadable, watchSaves } from './saveNotice';
import { cardStay, END_WAIT_MS, endWaitMs, MARCH_RATE, waitingOnBench, waitingWords } from './betweenRules';
import { showCopyCode } from './saveCodeView';
import { buzz } from './buzz';
import { fightBuzz, mergeBuzz } from './buzzRules';
import { startReminders } from './reminders';
import { noteFault, onReportPlace, watchFaults } from './report';
import { stopForNewerSave } from './newerSave';
import { showFallen } from './fallenCard';
import { againShort, fightAgain, keepLastWave, mayFightAgain, payAgain } from './sim/lastWave';
import { AGAIN_WAITS, AGAIN_WORD, againLine, END_WORD } from './lastWaveRules';
import { drawAgain } from './lastWaveView';
import { keepFall, keepLives, keptKey, owedBy, settleFallen } from './sim/livesKept';
import { flushPlan } from './flushRules';
import { watchOtherTab } from './otherTab';
import { showStartFailed } from './startFailed';
import { offerAsideKeep } from './asideKeepView';
import { browserFlags, tellStorage } from './storageNotice';
import { chooseStarter } from './starter';
import { ScenePlayer } from './render/sceneView';
import { WAR_END_SCENE, warEndScene } from './sim/warEndScene';
import { direct } from './sim/cineDirector';
import { arrivalScene } from './sim/cineMoments';
import { WARCHIEF_FORM, warchiefForm } from './sim/sceneFamilies';
import { firstBossArmy } from './sim/firstBossScenes';
import { revealCard, revealOf, type RevealGo } from './sim/sceneReveal';
import type { Reveal } from './sim/sceneKit';
import { tellsByCard, unlockOfReveal } from './sim/unlockTell';
import { showEndCard } from './revealCard';
import { cardDue, cardKey, dueScene, lossMoments, markCard, markSeen, seenScene } from './sim/sceneRules';
import { onAwakened } from './awakenView';
import { SCENES, SCENE_ORDER, type Moment, type Scene } from './sim/sceneScripts';
import { previewFrames } from './render/sceneClock';
import { siteLevel, siteName } from './sim/castle';
import { heroStats } from './sim/talents';
import { runKitStats, settleFinds } from './sim/runGear';
import { powerOf, powerText } from './sim/power';
import { gainXp, levelOfKind, progressOf, type LevelUp } from './sim/levels';
import { levelBadge } from './levelBadge';
import { ratingOf, STAR_CROWNS, STAR_GOLD, type Rating } from './sim/stars';
import { autoDeploy, autoRound, gearCount, pickSquad } from './sim/autoplay';
import { autoMergeOpen, autoPlaceOpen, autoRunesOpen, FEATURES, featuresToTell, markTold } from './sim/featureUnlocks';
import { spellSlots } from './sim/spellSlots';
import { autoMerge, canMerge, merge, mergeMatches, mergeReady, type Merged } from './sim/merge';
import { bodyBox, CARD_PAD, fingerUnder, HOLD_LIFT, mergeDropTarget, mergePreview, snapTarget, type DropBody } from './mergeDropRules';
import { flickToBench, inReturnZone, pushTrail, type DragPoint } from './benchDrop';
import { canSwapTwin, fieldTwin, swapTwin } from './sim/oneEach';
import { farewellOf, guestBoost, guestLevel, guestOf, guestOwned, splitGuestXp } from './sim/guest';
import { downWords, sitOutWords, twinNote, twinWords } from './oneEachNote';
import { afterFight, canAutoQuest, maxSpeed, spendTicket, startAuto, startAutoDaily, startAutoQuest, stopAuto, type AutoEnd, type AutoReplay } from './sim/autoReplay';
import { Gacha } from './gacha';
import { queueReveal, revealing } from './summonTarot';
import { Events } from './events';
import { battleCard, CHAIN_FILMS, isChainBattle } from './eidolonCineRules';
import { showChainCard } from './eidolonCineCards';
import { OLD_STAND_KEY, settleStandSlot, standGoneLine } from './sim/standGone';
import { heldSlots, onceSaved } from './sim/saveGuard';
import { showTwistBanner } from './twistView';
import { migrateOldClimb, OLD_CLIMB_KEY } from './sim/oldClimb';
import { OLD_CALAMITY_HINTS, OLD_CALAMITY_KEY, settleCalamitySlot, calamityGoneLine, calamityPaid } from './sim/calamityGone';
import { hpShare } from './sim/health';
import { Home } from './home';
import { Party } from './party';
import { dailyBonus, dailyCleared, dailyInProgress, modeNote, checkRun, settleDaily, settleRun, startDaily, type DailyPay } from './sim/modes';
import { settleTrialSlot, trialGoneLine } from './sim/trialGone';
import { dailyCrowns, DAILY_WAVES } from './sim/daily';
import { showDailyStart } from './dailyView';
import { showBuilt } from './builtCard';
import { Notices } from './notices';
import { fastLockLine, fastOpen, tellFast } from './sim/speedLock';
import { oweBuilt, oweEnding, oweGate, oweKeepFilm, oweRelics, oweFallen, oweFound, oweRoad, oweSpells, oweWaystone, spellsOfMine, stillNews, builtLine, tiersOf } from './noticeRules';
// (FILM-WIRE-2: the story films, `storyFilmRules.ts`)
import { armyBrokenFilm, armyFilmShort, endingDue, endingFilm, introFilm, keepGrowsFilm, keepStage, markFilm, roadFilm, settleKeepFilm, shortMark, storyFilmsOn, warlordFilm } from './storyFilmRules';
import { armyFilmsOn, offerFilm, playStory, warmIntro } from './storyFilm';
import { filmPlaying, playFilm } from './eidolonFilm';
import { castleRank, castleTopRank, sitesToPlace } from './sim/keepMap';
import { showSpellTier } from './spellTierCard';
import { showThemeBanner } from './themeView';
import { chestPicture } from './chestStash';
import { clearNotices, noteAchievements, noteLines, noteNotice, toastLines, toastStones, toldNotices } from './achievementsView';
import { knownClues, WEAKNESS, weakLines } from './sim/weakness';
import { marchCrowns, marchDef, ordersLine, withVigil } from './sim/march';
import { defaultPicks, marchChoice, ordersOf } from './marchCard';
import { bondLines, bondSnapshot, pairWords, placedPairs } from './sim/bonds';
import { nemesisLines, type NemNote } from './sim/nemesis';
import { markSeen as markTaunted, planRun } from './sim/revenge';
import { TauntCuts } from './tauntCut';
import { acceptDuel, contenders, duelOffer, offerSnap, refuseDuel, settleDuelRun, startDuel, type DuelOffer } from './sim/duel';
import { DUEL_MS } from './sim/duelRing';
import { duelAhead, duelBar, duelTaunt } from './duelRules';
import { huntAhead } from './sim/hunt';
import { informantAhead, slayKneeler } from './sim/spare';
import { openDuelCard } from './duelView';
import { initPhoneBack } from './phoneBack';
import { DuelShow } from './duelShow';
import { noteWar } from './sim/council';
import { menuChoice, menuFoot, menuNote, menuSection, menuWell, ornateMenu, type OrnateMenu } from './ornateMenu';
import { medal } from './paintedButton';
import { beginStamina, chargeWave, forgiveFirstLoss, roadCost, runCost, slotOf } from './sim/stamina';
import { staminaAllows } from './staminaView';
import { guidedFree, countRunBegun, easyStartFor, fightCardCap } from './firstHourRules';
import { dueAtDeploy, markTutorialSeen, settleTutorials, TUTORIALS, tutorialSeen } from './tutorialRules';
import { bindTutorials, showTutorial } from './tutorialView';
import { warmGearTextures } from './render/gearTex';
import { tauntFor, wavesTaunts } from './tauntCutRules';
import { dreadOf } from './sim/nemesisTraits';
import { startNemesisTally, tallyNemesis, type NemesisTally } from './sim/nemesisLog';
import { bondScenesDue } from './sim/bondScenes';
import { legacyBoost, takeLegacy } from './sim/legacy';
import { liveXp, paidXp, restedFor } from './sim/fightPay';
import { roomOpen } from './sim/rooms';
import { readyQuests, ultsIn } from './sim/quests';
import { castOf, castWords, mayFight, notReady, notReadyWords, questBattleById, questBossOf } from './sim/questBattles';
import { battleOfQuest, canFightBattle, noteBattleHow, markTold as markStoryTold, questBattleOfRun, startQuestBattle, storyDue } from './sim/questRun';
import { NEMESIS } from './sim/nemesis';
import { startMuster } from './sim/muster';
import { offerBoons } from './sim/roadBoons';
import { openBoonPick } from './roadBoonsView';
import { noteRoadStage, passWaystone, roadNoticeDue, roadOf, roadOpen, roadStageOf, startRoad, walkOn, type WaystonePay } from './sim/road';
import { openRoadPage, showCheckpoint, showRoadLoss, showRoadOpen, showWaystones } from './roadView';
import { loadStone, saveStone } from './sim/roadStones';
import { boonPickNow, endStage, roadBack, type RoadStart } from './roadRules';
import { questById } from './sim/questData';
import { grantContent } from './sim/contentHeroes';
import { secretsOf } from './sim/secretHeroes';
import { grantSpells } from './sim/spellSources';
import { clockSeed, todayKey } from './modes';
import { hireHintWords } from './hireHint';
import type { CoachBox as Box } from './firstStepsRules';
import { FightHud } from './fightHud';
import { HoldPress, UnitInfoCard } from './unitInfo';
import { heroFace } from './heroFace';
import { infoOf, previewUnit } from './unitInfoRules';
import { deployOf, deployShown, inspectPaused, nearestMark, PAUSE_SHADE, pastDrag, pickAfterCast, pickOnTap, pickable, runLabel, type Tally } from './heroLiveRules';
import { BossEntranceView, warmBanner, type EntranceCard } from './bossEntrance';
import { ENTRANCE, asideAt, barsAt, bossAlpha, braceAt, camAt, cardAt, darkAt, entranceKey, entranceMode, entryTile, finalBossOf, faceTo, flexAt, hasMet, mayBegin, panMs, shakeAt, timeline, walkAt, walkPoint, withMet, type Pt, type Timeline } from './bossEntranceRules';
import { bossWords } from './bossWords';
import { dropOutcome, recycleAsks, zoneHot, zoneSpot, type Zone } from './recycleSpotRules';
import { bobAt, closeLift, hoverAt, liftAt, liftPose, openLift, tapClosesLift, veilAt, type Lift } from './heroLiftRules';
import { HeroLivePanel } from './heroLive';
import { riseOf, shotOfHero, shotOfUnit, type RiseShot } from './riseRules';
import { clearRises, showRises } from './risePlates';
import { heroArtUrl, UltMoments } from './ultMoment';
import { BossMoments } from './bossMoment';
import { fullScene, waveEndStuck } from './ultMomentRules';
import { CTX, ctxReload } from './contextRules';
import { momentSpeed, noteSeen, paceOf, seenOf } from './ultShowRules';
import { anyUltimate, ultFull } from './sim/heroKits';
import { resultShown } from './screenRules';
import { focusAfterClear, pointedArmy, pointedFight } from './nextFightRules';
import { newcomer } from './sim/firstWin';
import { startAwake } from './render/awake';
import { canAfford, castSpell, SPELLS, type SpellId } from './sim/spells';
import { autoHolds, holdLines, type AutoHold } from './sim/autoHold';
import { bindSpellbook } from './spellbook';
import { snapSpell } from './sim/spellAim';
import { aimHits, aimPlan, aimSide, type AimHow, type AimPlan } from './spellAimRules';
import { fitSchool, schoolOf } from './sim/schools';
import { lockVista, setBackdrop, setVistaRest, panBackdrop } from './render/backdrop';
import { surfaceCorners, type Plateau } from './render/vistaRules';
import { BoardView, loadBoardArt } from './render/boardView';
import { keepGroup, keptFight, keptForget, keptNeed, keptState, readyPending, readyStep, restFighters } from './render/texReady';
import { quiet, stillFrame, stillRun } from './render/handOverRules';
import { fighterSheets, predictKept } from './render/texReadyRules';
import { KEPT_NEEDS } from './render/keptNeedsData';
import { rearView } from './render/heroFacing';
import { warmNow } from './render/boardWarmRules';
import { lastDeath, nowDoing } from './pageDied';
import { IN_TALK, deathLine } from './pageDiedRules';
import { diagEvent, diagFrame, diagMark, diagRest, diagStep, diagTimed } from './diag';
import { loopCure, reloadSafe } from './loopRules';
import { WeatherView } from './render/weatherView';
import { weatherOf, type Weather } from './sim/weather';
import { BoardLife } from './render/boardLife';
import { LAND_TERRAIN } from './sim/landTerrain';
import { FIELD_HAZARDS } from './sim/fieldTraps';
import { ChainView } from './render/chainView';
import { fightersTakeOver, hostOnShow, marches, sameView, squadTiles } from './render/marchStayRules';
import { against, frameOf, transferFormation } from './sim/chain';
import { isScenario } from './sim/scenario';
import { battleTraitBadge } from './battleTraitArt';
import { openTraitCard } from './traitCard';
import { ROMAN, tierPips } from './traitCardRules';
import { closestTrait, countTraits, kindsOf, nextTierLine, traitsOf, TRAITS } from './sim/traits';
import { placeSynergies, startSynergies, updateCombo } from './synergyView';
import { duoCombosOf } from './sim/duoCombos';
import { COMBO_NAME, comboById, comboOf, noteCombos } from './sim/combos';
import { UnitSprite } from './render/unitView';
import { flyUp, recyclePuff, summonBurst, wordUnder } from './render/uiFx';
import { reducedMotion, reviveLine } from './reviveView';
import { KingField } from './render/kingField';
import { showKingMoment } from './kingMoment';
import { levelMoment } from './kingMomentRules';
import { KING_FADE, kingCover, kingHides, kingShown } from './kingFieldRules';
import { heartFades, heartFull, heartRows, heartsLabel, HEART_FADE_MS } from './heartRowsRules';
import { TIRE_WORDS } from './sim/foesTire';
import { lostToTime, reviveIn, REVIVE_MS } from './sim/lives';
import { Fx, loadFx } from './render/fx';
import { lookSheet } from './render/awakenLook';
import { allSheets, sheetMisses, behindLeft, behindPace, boardSources, easeNext, easesLeft, framesOf, hasSheet, loadBehind, needSheets, portrait, redressDuchess, sheetInfo, sheetsIn, warmPortraits, wholeFigure } from './render/sheets';
import { fightSheets, heroSheets } from './render/fightSheetRules';
import { loadRuler } from './render/rulerArt';
import { RULERS } from './rulerRules';
import { STARTER_HEROES } from './sim/starter';
import { filmWait } from './openingRules';
import { armyFoes } from './sim/armies';
import { easeTo, EASE_MOVE_MS, EASE_ZOOM_MS, PAUSE_MS, settle, type Spot, type View } from './render/cameraRules';
import { spellGlance, spellView, ULT_CAM, type Room } from './ultCameraRules';
import { bfxMem, restBfx } from './render/blenderFxArt';
import { REST_AFTER_MS, restsAtCamp } from './render/campRestRules';
import { holdWake, lightenArt, restArt, restSources, restState, shutArt, restable, wakeArt, wakeLost } from './render/restArt';
import { spellTiles } from './render/fxPlace';
import { coverElements, deployCoverBoxes, measureSafe, onCamCover, registerCamCover } from './camSafe';
import { easeRect, type Rect } from './render/safeRectRules';
import { approach, combatZoom, fightThatFits, linesMet, NEAR_TILE, SMART, smartRange, steadyZoom, type SideSpot, engagedAt, followView, FOLLOW, heatOf, manualHeld, returnEase, tileKey } from './render/followCamRules';
import { whichCast } from './fightHudRules';
import { deployBox, deployClear, deployFit, deployView, type Top } from './render/deployCam';
import { pinchZoom, wheelZoom, zoomAbout, zoomLimits } from './render/fightCam';
import { titleOf } from './render/bossTitles';
import { at, depth, FOOT, HH, landmarkBounds, rawAt, setFrame, TH, TW } from './render/iso';
import { bindDuck, bindMute, bossArrives, duck, endFight, endVictory, endWave, holdSound, hushMoment, listenForTaps, play, playAll, playEvents, setScene, setup, startFight, steadyMusic } from './render/sound';
import { endOfFight, trackOfRun } from './render/battleMusic';
import { sceneOf } from './render/audioRules';
import { colLeft, viewH, viewW, winH, winW } from './viewport';
import { installTapGuard } from './tapGuard';
import { guardRuns, installPopupGuard } from './popupGuard';
import { CHAINS } from './sim/eidolonChainData';
import { readMs } from './popupGuardRules';
import { markReady, playMergeThread } from './mergeMark';
import { tapMerge } from './mergeMarkRules';
import { keepEve } from './sim/keepScene';
import { GATE_U, FALL_EIDOLON, FALL_KING, FALL_PARTY, FALL_SPELL, FALL_TWIN, FALL_WAVES, isFall } from './sim/theFall';
import { FALL_EVE } from './sim/fallScene';
import { FALL_OPENS, fallDid, fallDue, fallOver, fallHorn, fallMeta, fallRun, fallTwin, fallWave } from './sim/theFallRun';
import { FALL_BEAT, FALL_WORDS, fallEnding, FallView } from './theFallView';
import { onDevEidolons, onDevGrant, onSettings, onStoryAgain, openSettings, refreshUpdatesDot, SAVE_KEYS, setSetting, settings, saverOn } from './settings';
import { devGrant, unlockAllEidolons } from './sim/devGrant';
import { FPS, FrameGate, stageFps, stageRendering, stageRes } from './coolRules';
import { coolFrames, watchBattery } from './cool';
import { PageGoat } from './duchess';
import { duchessFightSays, hideDuchessCard, showDuchessCard } from './duchessFightView';
import { waitsForCall } from './callHoldRules';
import type { DuchessWish } from './sim/duchessFight';
import { Rng } from './sim/rng';
import { endingQuip, foeThreatens, heroSays, initQuips, newQuipScene, revivedQuip } from './quips';
import { closeCalls, ultimatesCast } from './render/quipRules';
import { LOADING_TIPS, RECAP_LOSS, RECAP_WIN, RESULT_LOSS, RESULT_WIN } from './quipData';
import { hideQuip, muteQuips, reclearQuip, showQuip, type Anchor } from './quipView';
import { fightToastTop, HORN_CORNER } from './hudClear';
import { laySpellRow, watchSpellRow } from './spellRow';
import { flairDelay, mergeFlairOf } from './mergeFlairRules';
import { SpellFan } from './spellFan';
import { aimRate } from './spellFanRules';
import { ULT_FLARE_CUE } from './ultBarRules';
import type { LuckyBleatEffect } from './render/duchessRules';
import { bleatCabbage, bleatStartle } from './sim/duchessBleat';
import { entitledHere } from './iapRules';
import { costumesAnew, duchessLook, fallenForGood, goatMend, onTheField, worstHurt } from './sim/duchessDay';
import { DUCHESS_LOOK } from './duchessArt';
import heartUrl from './art/ui/combat-heart.png';
import { COMBAT_ART } from './combatArtAssets';
import { EidolonCall } from './eidolonCall';
import { nextWords, pieceInfo, pieceSigil, showPieceCard } from './eidolonChainView';
import { openQuestComplete } from './questComplete';
import { chainPartView, eidolonChainOf } from './questCompleteRules';
import { chainOfBattle, readyToBind, type PieceFound } from './sim/eidolonChains';
import { chainById } from './sim/eidolonChainData';
import { stepOfBattle, trialOfBattle } from './sim/eidolonTrials';
import { hornLine } from './eidolonRules';
import { hornFightOf, midBossWave } from './sim/hornFill';
import { addHorn, boundOf, chosenOf, hornGain } from './sim/warHorn';
import { hornEcho } from './sim/relicSets';
import { openScreen, openScreens } from './screens';
import { offerUpdate, watchUpdate } from './updateReady';
import { watchFetching } from './updateProgress';
import { TacticsView } from './tacticsView';
import { setTactic } from './sim/tactics';
import { formationOf, formationSpots, setFormations, shapeFits, type Formation } from './sim/formations';
import { pickedFormation, pickedTactic, pickFormation, pickTactic } from './sim/tacticPick';
import { RuneFloat } from './runeFloat';
import { RuneOrbit, loadRuneArt, type Wearer } from './render/runeOrbit';
import { autoMergeCount, bandShown, dropsShown } from './runeFloatRules';
import { bagWords, autoRunes, mergesReady } from './sim/runes';
import { coach, COACH_IDS } from './firstSteps';
import { clearSum, coinText, iconNodes, iconText, moneyText, setSum } from './sweepIcons';
import { runeCardWaits, settleFirstSteps, type CoachBox, type CoachScreen } from './firstStepsRules';
import { bossFigure, foeFace } from './foeFace';
import { GOOD_CASTS, GOOD_REACT } from './sim/autoCast';
import { keptMode, settleKept } from './sim/keptFeats';
import { loadoutOf } from './sim/keptCollection';
import { RelicSeal } from './relicSeal';
import { gateOfSite } from './sim/castleGates';
import { revealRelics } from './reliquaryView';
import { unseen } from './sim/keptCollection';
import { KEPT_RELICS } from './sim/keptRelics';
import { showGearGone } from './gearGoneCard';
import { showWatchtowerGone } from './watchtowerGoneCard';
import { midArmy } from './sim/armies';
import { count } from './sim/numWords';

/** Each quest a fight has just completed, told in the run's recap (FIRST-HOUR-4: no toast): its paper is stamped on the quest board, to be
 *  claimed (QUESTS, QUEST-BOARD), and the board's bundle glows. */
const noteQuests = (ids: readonly string[]): void => noteLines(ids.map((id) => `Quest done: ${questById(id)?.title ?? id} · claim it on the quest board`));
/** A quest a fight has turned up (QUESTS-1b: spoils on a boss), told on the wave's card and in the recap: it waits on the quest board. */
const noteFound = (ids: readonly string[]): void => noteLines(ids.map((id) => `Spoils found: ${questById(id)?.title ?? id} · see the quest board`));

TextureSource.defaultOptions.scaleMode = 'nearest';

/** How much bigger the fighters show upright than when the whole board fits the width. */
const ZOOM = 1.6;
/** How far the follow camera may zoom in, in multiples of the layout's scale (out is to the whole board's width). BIGGER-BOARD
 *  (docs/notes/bigger-board.md): 2.1, a quarter closer than the 1.7 it was, so the fighters are drawn a quarter bigger mid-fight. */
const FOLLOW_IN = 2.1;
/** A dark layer over the whole board (the paused board's shade, HERO-LIFT's veil, BOSS-ENTRANCE's darkening): its strength is its alpha. */
const darkLayer = (): Graphics => new Graphics().rect(-6000, -6000, 12000, 12000).fill({ color: 0x05070a, alpha: 1 });
/** FREEZE-FIX: what a page loaded again after a lost graphics context finds in the session: where the player was, and when it was. */
const CTX_RESUME = 'legends.ctxResume';
const CTX_RELOADED = 'legends.ctxReloaded';
/** The king's spell orbs' row under the top bar in a fight (40 px orbs and the gaps round them, BATTLE-HUD): what the boss's bar sits below. */
const ORBS_ROW = 48;
/** The short wave card's fade (WAVE-RECAP); how long it stays is `cardStay` in `betweenRules.ts`. */
const PASS_FADE_MS = 450;
/** SPELL-AIM: how often what an aimed spell would strike is reckoned again while the finger is still (ms): the fighters walk in and out. */
const AIM_REFRESH_MS = 160;
/** POPUP-GUARD: the longest the short card waits for its lines to be read before it goes on by itself (a tap on it goes on at once). */
const CARD_READ_MAX_MS = 5000;

/** COMBAT-KING: the War Horn's size in a fight and the tactic button's (eidolons.css, paintedButtons.css), to stand Advance over the horn. */
const HORN_PX = 56;
const TACTIC_PX = 48;
/** ULT-MOVE: the gap between the pieces of the bottom-left column (the horn, Advance and the Auto ultimates switch), as between the horn
 *  and Advance. */
const COLUMN_GAP = 8;
/** THUMB-HUD: a held hero is drawn this much larger than it stands, as if lifted. */
const HELD_SCALE = 1.1;
/** A spell dragged onto the board aims at the tile this far over the finger, so the finger does not hide it. */
const SPELL_LIFT = 24;

// (the loading screen's tip, while the page gets ready)
const loadTip = document.querySelector('.ldTip');
if (loadTip) {
  loadTip.textContent = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
}

/** The padlock on a quest's required hero's bench card (QUEST-BATTLES), drawn so it needs no file. */
const QUEST_LOCK = '<svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="1.5" y="6" width="9" height="7" rx="1.2" fill="currentColor"/></svg>';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** The middle of the top edge of a page element, for a speech bubble to point at. */
const rectAnchor = (e: Element | null): Anchor | null => {
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top };
};

interface Drag {
  id: string;
  x: number;
  y: number;
  moved: boolean;
  fromBoard: boolean;
  /** Dragging the board itself (it began on no hero), from this camera centre. */
  pan?: { cx: number; cy: number };
  /** The finger's last moments, for the flick back to the bench (BENCH-TITLES). */
  trail?: DragPoint[];
  /** THUMB-HUD: the match the held hero is snapped to now (a roster id), kept from move to move so it does not flicker on the edge. */
  snap?: number | null;
}

class Game {
  private app = new Application();
  private world = new Container();
  private boardView = new BoardView();
  private weather = new WeatherView();
  /** The long map of an army run: the finished sections behind the fight, and the walk from one wave to the next. */
  private chain!: ChainView;
  /** The units (of the finished fight) that are walking to the next section: their own sprites stay hidden meanwhile. */
  private walking = new Set<number>();
  private sprites = new Map<number, UnitSprite>();
  /** SPELL-AIM (`spellAimRules.ts`): the fighters the spell being aimed would strike, and how (set by `markTiles`, as the finger moves and
   *  every `AIM_REFRESH_MS` while it is held still, the foes walking in and out); when it was last reckoned; and a spell over the whole field
   *  whose node is lit under a dragging finger (the fan's `preview`). */
  private aimHits = new Map<number, AimHow>();
  private aimAt = 0;
  private previewAll: SpellId | null = null;
  private aimKey = '';
  /** Duchess, watching the fight from just above the panel, at the board's edge. */
  private goat = new PageGoat(() => {
    const panel = document.getElementById('panel');
    if (!panel || panel.hidden) return null;
    // (WAVE-DELAY: the panel's place is measured twice a second at most, not every frame: measuring makes the browser lay the page out)
    const now = performance.now();
    if (now - this.goatAt.t > 500) this.goatAt = { t: now, top: panel.getBoundingClientRect().top };
    return { left: 8, bottom: this.goatAt.top + 4, face: 1 };
  });
  private goatAt = { t: -1e9, top: 0 };
  private fx = new Fx(this.sprites);
  // (KING-FIRST 8: the king on a dais behind the heroes' rows, looks only: `render/kingField.ts`)
  private kingField = new KingField();
  /** LIVING-FIELDS: the life of the battlefield (creatures, decals, falls, light, smoke and dust: `render/boardLife.ts`; looks only). */
  private life = new BoardLife(this.boardView, this.fx);
  private ghost = new Sprite();
  private b!: Battle;
  private run!: Run;
  private meta!: Meta;
  private gacha!: Gacha;
  private events = Object.assign(new Events((kind) => awakenedOf(this.meta, kind)), { metaOf: () => this.meta as Meta | undefined });
  private home!: Home;
  private party!: Party;
  /** Crowns the last settled fight paid. */
  private crownGain = 0;
  /** Whether the fight's end has been settled into the run. */
  private settled = false;
  /** The Nemesis War, phase 4: the challenge this wave opens with, waiting for its cut-in to play before its card opens; the card while up. */
  private duelWait: DuelOffer | null = null;
  private duelCard: OrnateMenu | null = null;
  /** POPUP-GUARD: the seed of the run the notices' list is for. */
  private noticeRun = 0;
  /** How long the fight has been over (ms): the recap waits `END_WAIT_MS` after the last kill, so the deaths play out. */
  private endWait = 0;
  /** FIX-RUNS: how long this end's wait is: shorter for a wave won with more to come (`endWaitMs`). Held once the wave is settled, as the run has
   *  moved on by then. */
  private endWaitFor(): number {
    if (this.settled) return this.endWaitOf;
    const waves = waveArmyOf(this.run)?.waves.length ?? Infinity;
    // (EIDOLON-RESTAGE: a film's blow that ended the wave is seen first: `blowSeenMs`, under two seconds)
    return (this.endWaitOf = Math.max(this.eid.blowWait, endWaitMs(this.b.phase === 'won' && !this.b.duel, this.run.stage < waves)));
  }
  private endWaitOf = END_WAIT_MS;
  /** The heart-burn after a fall with hearts left: `t` real ms since it began, `swapped` once the fallen heroes rise, `started` once its fight is on (`fightAt`: when). Nothing is settled until it is over; no prompt. */
  /** This fight's loss has had its cinematic asked for (once a fight: `refresh` runs often). */
  private lossScened = false;
  /** Hearts burned in this wave (WAVE-RECAP: the short card and the end recap's strip say so). */
  /** TEN-LIVES: the lives spent in the wave being fought (for its card and the recap), and the lives the top bar last showed. */
  private heartsBurned = 0;
  private livesShown = -1;
  /** A won wave with more to come (WAVE-RECAP): its short card rides over the march, see-through, and goes by itself once the party has arrived. `wait` counts the ms since
   *  nothing held it (the march, a cinematic, the home screen), `marched` whether a march was seen. Null otherwise. */
  private passing: { wait: number; marched: boolean; shown: number; read: number; going?: boolean } | null = null;
  /** The settled wave's short card (WAVE-RECAP): its number, its count of waves, and the moments worth a line; null for a card that keeps the full report. */
  private waveCard: (WaveMoments & { wave: number; of: number | null; title?: string }) | null = null;
  /** JRPG-RECAP: the results screen's data once a fight is settled, and its player once the card is up. */
  private jrData: JrData | null = null;
  private jr: JrPlayer | null = null;
  /** CLOSE-SCREENS: the result card has been left (the run's recap, the home screen, the next wave): it stays shut until the next fight
   *  ends, and its closer in the screen stack while it is up. */
  private resultDone = false;
  private resultCloser: (() => void) | null = null;
  /** FIX-UI: a fight's full card in its standard menu (`frameResult`), while it is up. */
  private resultMenu: OrnateMenu | null = null;
  /** What an army's last settled fight paid (null for any other run). */
  private pay: ArmyPay | null = null;
  /** What a daily's last settled fight paid (null for any other run). */
  private dailyPay: DailyPay | null = null;
  /** Gold the last win paid (for the result screen). */
  private gain = 0;
  /** Where each hero (by roster id) was placed, so the next stage puts them back. */
  private placed = new Map<string, [number, number]>();
  /** FIX-SAVES 2: a run taken up from the storage: the places its heroes were left on (`Run.spots`), in place of whatever run was here
   *  before. A tile that can no longer be stood on is passed over as the squad is placed (`placeSquad`). */
  private takeSpots(): void {
    this.placed.clear();
    for (const [id, at] of Object.entries(this.run.spots ?? {})) this.placed.set(id, [at[0], at[1]]);
  }
  private chosen: string | null = null;
  /** ONE-OF-EACH: the fielded hero whose tile is lit after a copy of it was refused, and until when. */
  private twinLit: { tag: number; until: number } | null = null;
  private drag: Drag | null = null;
  /** UNIT-INFO (docs/notes/unit-info.md): a press-and-hold on a unit in a deploy opens its info card; a move first lets it go as a drag. */
  private hold!: HoldPress;
  private info!: UnitInfoCard;
  /** RUNE-FLOAT (docs/notes/rune-float.md): the runes floating over the bench bar, and the runes circling the heroes who wear them. */
  private runeFloat!: RuneFloat;
  /** CASTLE-GATES: the king's seal under the top bar, on the deploy and in the fight: the relics the run carries, and what each has done. */
  private seal = new RelicSeal();
  private runeOrbit = new RuneOrbit();
  /** The heroes the held rune can go on (their tiles lit), and the one under the finger. */
  private runeLit: { kinds: readonly string[]; hot?: { kind: string; ok: boolean } } | null = null;
  private hover: [number, number] | null = null;
  /** The fight speed: kept from wave to wave and fight to fight, and the last choice is remembered in the settings. */
  private speed: 1 | 2 | 3 = settings().speed;
  /** SPEED-LOCK: when the shut speed button last said why (the page's clock, ms). */
  private lockSaid = -1e9;
  private acc = 0;
  private scale = 1;
  /** The spell card chosen, waiting for a tile (armed by a tap, or held in a drag). */
  private spell: SpellId | null = null;
  /** THUMB-HUD: the king's spell button low in the corner and its fan of nodes (it took the place of the orbs under the top bar). */
  private fan!: SpellFan;
  /** THUMB-HUD: the fight's pace while the fan is open or a spell is aimed (1 otherwise): the renderer's clock only. */
  private aimPace = 1;
  /** THUMB-HUD: when the last drag that moved was let go (a card's Merge button ignores the click that ends one). */
  private draggedAt = 0;
  /** A drag just ended on the card it began on: the click that follows is not a tap. */
  /** The fight's numbers for each hero, tallied as the ticks come in. */
  private stats: FightStats = [];
  /** RUN-TALLY: the run's tally by kind as the fight began (the recap's, which the fight's end adds this fight to), for the stats panel. */
  private runBefore: Record<string, Partial<Tally>> = {};
  /** The Nemesis War's tally of the fight going (`nemesisLog.ts`), and what the last settled fight meant for the War. */
  private nemTally: NemesisTally = startNemesisTally();
  private nemNote: NemNote | undefined;
  /** The ultimates fired this fight, one hero kind each (QUESTS-1b: the quests' goals read them when the fight settles). */
  private ultsFired: string[] = [];
  /** A boss's title card: how long it has been on, and the boss it is about. */
  private intro: {
    t: number;
    wait: number;
    boss: Unit;
    mode: 'full' | 'short';
    card: EntranceCard;
    started: boolean;
    tl: Timeline;
    lastT: number;
    geo: { party: Pt; entry: Pt; tile: Pt; startZoom: number; walkFace: 1 | -1; flexFace: 1 | -1 } | null;
    /** The card's painting decoded. */
    artReady: boolean;
  } | null = null;
  /** BOSS-ENTRANCE: the bars, the wash and the title card; a tap anywhere skips. */
  private entranceView = new BossEntranceView(() => this.endIntro());
  /** The stages whose boss has had its card this session (a stage's card plays once). */
  private introduced = new Set<string>();
  /** The auto-replay going on, if any (`sim/autoReplay.ts`); it plays the waves and starts the next runs from the frame loop, so a hidden tab (no frames) pauses it. */
  private auto: AutoReplay | null = null;
  /** The cinematics (`render/sceneView.ts`): each plays once at its moment, and the codex's Scenes list plays a seen one again. */
  private scenes = new ScenePlayer();
  /** Real milliseconds until the auto-replay's next step (the pause after the heroes are placed, and after a fight). */
  private autoWait = 0;
  /** What the auto-replay does when the wait is over, after the fight it just settled: the next wave, a new run, or the end. */
  private autoNext: 'wave' | 'run' | 'end' | null = null;

  async start(): Promise<void> {
    // (SAVE-FORMAT: a keep written by a newer version is not read, nor written over: the card asks for the update, and the start ends here,
    // before anything of the game is made: `newerSave.ts`)
    if (stopForNewerSave(() => void showCopyCode(SAVE_KEYS, settings().ruler))) return;
    // (COOL-RUN: two device pixels to a CSS pixel at the most, one and a half on the battery saver: past that the pixel art gains nothing)
    await this.app.init({ resizeTo: $('stage'), backgroundAlpha: 0, antialias: false, roundPixels: true, autoDensity: true, resolution: stageRes(devicePixelRatio, saverOn()) });
    $('stage').appendChild(this.app.canvas);
    // (COOL-RUN: Pixi's own system ticker, its renderers' housekeeping (the texture collector) and its hover test for a mouse, ran on
    // every frame of the screen, 120 a second on every screen of the game, the camp and the menus too, keeping the page from ever
    // resting. Neither needs it: it is turned ten times a second instead, and not at all while the page is hidden)
    Ticker.system.autoStart = false;
    Ticker.system.stop();
    setInterval(() => {
      if (!document.hidden) Ticker.system.update();
    }, 100);
    // (the fonts first, so the first damage number is not drawn in a fallback face; a slow load gives up after a moment)
    const fonts = Promise.all(['900 16px "Cinzel Decorative"', '700 16px "Alegreya Sans"', '16px "Press Start 2P"'].map((f) => document.fonts.load(f))).catch(() => {});
    const fontsIn = Promise.race([fonts, new Promise((ok) => setTimeout(ok, 2500))]);
    // (FIX-SPEED, docs/notes/fix-speed.md: a player with no save at all reads the title while the game's pictures are still on their way,
    //  not after them: a first visit fetches some 130 MB before a fight can be drawn, and the title needs none of it. Begin tapped early
    //  shows the loading card until they are in. A test page with a seed has no title)
    let fresh = false;
    try {
      fresh = localStorage.getItem('legends.meta') === null && !new URLSearchParams(toolsOn() ? location.search : '').get('seed');
    } catch {
      /* storage that cannot be read: the title waits its turn */
    }
    // (INTRO-SHADOW: the intro is fetched while the title is read, so it is in by Begin on all but the slowest connection)
    // (FIX-SPEED 2: and first: on a new player's line the film comes before the fight's pictures, which it needs none of, and they come
    //  while it plays; together, a player who had read the title waited ten seconds more on a 20 Mbps line. They start once the film is in
    //  or cannot be had, at Begin whatever the film does, or after eight seconds)
    let begun: () => void = () => undefined;
    const begin = new Promise<void>((ok) => (begun = ok));
    // (INTRO-AFTER: where the Fall opens the game the intro follows it, and is fetched while it is fought: `showFall`)
    const fallFirst = fresh && (toolsOn() ? new URLSearchParams(location.search).has('fall') : FALL_OPENS.on);
    // (ONE-SCORE: before the first tap, so that the opening's piece is the first music there is)
    if (fallFirst) steadyMusic(true, 'fall');
    const filmIn = fresh && !fallFirst ? Promise.race([warmIntro(), begin, new Promise((ok) => setTimeout(ok, 8000))]) : Promise.resolve();
    // (FIX-SPEED 2, docs/notes/fix-speed.md: the fighters' sheets are no longer all waited for here: the worn ruler's alone, and below,
    //  once the save and its run are read, the sheets the first screens draw (`firstSheets`); the rest come behind)
    const art = filmIn.then(() => Promise.all([loadRuler(rulerOf(settings().ruler).id).catch(() => undefined), loadBoardArt(), loadFx()]));
    // (FILM-WIRE-2: the intro follows Begin (a tap, so it plays with sound); once a save, never again: marked below, once there is one.
    //  It waits for the pictures to be done where the line is fast, two seconds at the most where it is slow: `openingRules.ts`)
    // (INTRO-AFTER: with the Fall first, the talk in the hall has this place, and hides the loading as the film did)
    const intro = fresh && !fallFirst && storyFilmsOn(false) ? introFilm({}) : undefined;
    const film = async (): Promise<void> => {
      begun();
      if (!intro && !fallFirst) return;
      const code = performance.getEntriesByType('resource').find((r) => /\/game\.js(\?|$)/.test(r.name)) as PerformanceResourceTiming | undefined;
      const wait = filmWait(code?.encodedBodySize ?? 0, code ? code.responseEnd - code.requestStart : 0);
      await Promise.race([art, new Promise((ok) => setTimeout(ok, wait))]);
      if (fallFirst) await this.fallEve();
      else await playStory(intro);
    };
    const title = fresh ? fontsIn.then(() => titleBeat()).then(film) : null;
    await Promise.all([art, fontsIn]);
    if (title) await title;
    this.world.sortableChildren = true;
    this.boardView.keep.push(this.fx.dimLayer, this.fx.root, this.weather.lights, this.kingField.root);
    // (FIXES-4: the effects lay their tile marks on the tiles' own ground, under the fighters)
    this.fx.groundAt = (u, v) => this.boardView.groundAt(u, v);
    this.fx.stamp = (u, v, look, strong) => this.life.stamp(u, v, look, strong);
    this.fx.groundRow = (d) => this.boardView.groundRow(d);
    this.boardView.root.addChild(...this.boardView.keep);
    this.world.addChild(this.boardView.root);
    this.boardView.renderer = this.app.renderer;
    this.chain = new ChainView(this.boardView, this.fx, this.boardView.root);
    this.ghost.anchor.set(0.5, 1);
    this.ghost.alpha = 0.85;
    this.ghost.visible = false;
    this.app.stage.addChild(this.world, this.weather.root, this.ghost);
    // (RELEASE-TRIM: the test page's flags, `?seed`, `?scenario`, `?duchess`, are the tools' alone: read only under automation, `toolHooks.ts`)
    const query = new URLSearchParams(toolsOn() ? location.search : '');
    const seed = Number(query.get('seed'));
    // (DUCHESS-EIDOLON: `?seventh`: the tools' way to see the seventh Eidolon while her switch is off)
    if (query.has('seventh')) SEVENTH.on = true;
    // (GUARDED-SAVES: a save that fails from here on is caught and told once; a save that cannot be read is kept aside, and the player
    // told, before the Keep begins afresh: `saveNotice.ts`)
    watchSaves();
    // (BEGIN-CRASH: the last page died under the player: written in the log that a problem report carries)
    const died = lastDeath();
    if (died) diagEvent('start', deathLine(died));
    let unreadable: string | null = null;
    this.meta = loadMeta((Date.now() % 100000) + 1, localStorage, (raw) => (unreadable = raw));
    this.herForm();
    // (FIX-SAVES: from here this page holds the keep: if another tab of the game writes a save, this one stops saving and says so,
    // rather than write its older keep back over it: `otherTab.ts`)
    watchOtherTab();
    // (KING-FIRST 4: the kings owned: an old save owns the three, its own and those it has won; the page's pickers read them)
    settleKings(this.meta, settings().ruler);
    setKingsHere(() => kingsOwned(this.meta));
    // (KING-FIRST 3b: a save from before the tree has its spellbook turned into its king's tree, once)
    convertOld(this.meta, settings().ruler);
    // (KING-FIRST 9: an old save is credited its known spells' first passives' casts, once)
    settleCasts(this.meta);
    if (unreadable !== null) await tellUnreadable(keepUnreadable(unreadable));
    // (FIX-SAVES 2: a keep kept aside as damaged that can be read now is offered back, never swapped in unasked: `asideKeepView.ts`)
    else await offerAsideKeep(this.meta);
    // (IPHONE-SAVES: the browser asked to keep the storage for good, and the player told where their progress may not be kept: an app's own
    // browser on an iPhone, storage that will not hold a write, or Safari not opened from the home screen; before a new save's first choice)
    await tellStorage();
    // (DUCHESS-TAPS: a tap on her by the panel counts on this meta)
    this.goat.metaOf = () => this.meta;
    // (FIX-SPEED 2: the awakened heroes' sheets come with the first screens' set and behind it, not all before the first screen)
    // (PAUSE-TIPS: a save's first load with the tutorials marks what it already has open as seen, so a veteran is not flooded)
    settleTutorials(this.meta);
    // (LONG-ROAD 3: a page's advice waits for a hero's reveal, for a notice owed or up (QUIET-NOTICES: a relic's reveal among them) and for
    // any card on the screen, so it never opens over another)
    bindTutorials(() => this.meta, () => saveMeta(this.meta), () => !!this.fall || revealing() || this.notices.due || this.cardUp() || this.eid.playing);
    // (nothing is said over an Eidolon's call or its landing: `callHoldRules.ts`)
    muteQuips(() => this.eid.playing || !!this.fall);
    // (FIRST-STEPS: a new save is guided through its first run and the camp; a save from before that has played past its first run is not.
    // The old bubbles it says better stay quiet while it is on, the rest wait until its run's steps are over, and none shows beside a mark)
    settleFirstSteps(this.meta);
    // (FILM-WIRE-2: a save from before the keep's films counts its keep's stage as told, so only a stage still to come plays)
    settleKeepFilm(this.meta, keepStage(castleRank(this.meta), castleTopRank()));
    saveMeta(this.meta);
    initQuips(this.meta.seed);
    // (a new save, or one after Start over, picks its first three heroes before anything else; an address with a seed is a test page and takes the first pack)
    // (THE FALL: before either, on a new save, the battle that opens the game: `theFall.ts`. The picks wait for its end, `endFall`)
    const falls = !seed && fallDue(this.meta) && (toolsOn() ? query.has('fall') : FALL_OPENS.on);
    let firstSession = false;
    steadyMusic(falls, 'fall');
    if (falls) {
      // (INTRO-AFTER: the intro film is not here but at its end, `endFall`)
      if (!title) await titleBeat();
      saveMeta(this.meta);
      this.wearFall(true);
      // (FALL-EVE: the talk in the hall before it: a new player has just had it, as the page loaded; none for one who closed the game in a later wave)
      if (!title && fallWave(this.fall!.kept) === 1) await this.fallEve();
    } else firstSession = await this.choose(seed, !!title);
    // (KEEP-EVE: a new save arrives at its own keep: the talk, then the camp, where its first run waits. The tools' new saves go straight to the board as before)
    const arrives = firstSession && (!toolsOn() || query.has('fall'));
    if (arrives) await this.keepEve();
    // (KING-FIRST: the Spell Lectern's refund, told once)
    if (this.meta.lecternPaid) {
      toastLines([lecternLine(this.meta.lecternPaid)]);
      delete this.meta.lecternPaid;
      saveMeta(this.meta);
    }
    // (a save from before the summoning stones was given a few, once: it says so)
    if (this.meta.stoneGift) {
      toastStones(this.meta.stoneGift);
      delete this.meta.stoneGift;
      saveMeta(this.meta);
    }
    // (KEPT-RELICS 4: a save that had gear was paid back for it as it loaded: its card, once)
    if (this.meta.gearGone) {
      const g = this.meta.gearGone;
      delete this.meta.gearGone;
      saveMeta(this.meta);
      showGearGone(this.meta, g, () => this.home.openReliquary(), () => (saveMeta(this.meta), this.tellTowerGone()));
    } else this.tellTowerGone();
    // (RELEASE-TRIM: a save that played the Assault, now withdrawn, was paid back as it loaded: it says so once, and the stored battle of a
    // storming left under way is dropped from the browser, `assaultGone.ts`)
    if (this.meta.assaultGone) {
      toastLines([assaultGoneLine(this.meta.assaultGone)]);
      delete this.meta.assaultGone;
      saveMeta(this.meta);
      try {
        indexedDB.deleteDatabase('legends.assault');
      } catch {
        // (no store to drop: a private window)
      }
    }
    // (a spire climb saved by an older version is closed and paid)
    // (FIX-SAVES 2: the old modes' slots are emptied only once the keep that holds their pay is written. They were emptied first, so with
    // the storage full a page closed before a save went in lost that one-time pay. A slot still there is read again at the next start,
    // and paid then; it is never paid twice, because it goes the moment the keep with its pay is safe: `onceSaved`)
    const oldSlots = heldSlots(localStorage, [OLD_CLIMB_KEY, OLD_STAND_KEY, OLD_CALAMITY_KEY, ...OLD_CALAMITY_HINTS]);
    const closed = migrateOldClimb(this.meta, oldSlots.store);
    if (closed) saveMeta(this.meta);
    // (STAND-GONE: a run left in the Last Stand's slot is paid as its end paid and the slot emptied; what the save was settled with is said
    // once, if anything was paid: `standGone.ts`)
    const standGone = settleStandSlot(this.meta, oldSlots.store, this.meta.standGone);
    if (standGone) {
      const g = standGone;
      if (g.crowns || g.stones || g.badges || g.waves) toastLines([standGoneLine(g)]);
      delete this.meta.standGone;
      saveMeta(this.meta);
    }
    // (CALAMITY-GONE: a run left in the Calamity's slot is paid as giving it up paid, and the slot emptied; what the save was settled with
    // is said once, if anything was paid: `calamityGone.ts`)
    const calamityGone = settleCalamitySlot(this.meta, oldSlots.store, this.meta.calamityGone);
    if (calamityGone) {
      if (calamityPaid(calamityGone)) toastLines([calamityGoneLine(calamityGone)]);
      delete this.meta.calamityGone;
      saveMeta(this.meta);
    }
    if (oldSlots.held.length) {
      onceSaved('legends.meta', oldSlots.empty);
      saveMeta(this.meta);
    }
    // (TRIAL-GONE: a trial run left in the run slot is ended and the slot emptied; what the save was settled with is said once, `trialGone.ts`)
    const trialGone = settleTrialSlot(localStorage, this.meta.trialGone);
    if (trialGone) {
      toastLines([trialGoneLine(trialGone)]);
      delete this.meta.trialGone;
      saveMeta(this.meta);
    }
    // (DUCHESS-EIDOLON: her bought costumes are being painted again on her: said once to one who owns any)
    const anew = costumesAnew(this.meta, entitledHere);
    if (anew) {
      toastLines([anew]);
      saveMeta(this.meta);
    }
    // (a fresh page with no saved run shows the first army's board behind the home screen)
    // (GUARDED-SAVES: a damaged run save is kept aside and the player told, as the meta's is; the Keep goes on without that run)
    // (LIVES-KEPT: a run whose last fight was lost as the page closed has ended: recorded, and the camp says so)
    const fallen = seed ? [] : settleFallen(this.meta, localStorage);
    if (fallen.length) saveMeta(this.meta);
    let runRaw: string | null = null;
    let savedRun = seed ? null : loadRun(localStorage, (raw) => (runRaw = raw));
    // (FIX-SAVES: a run that reads but cannot lay its board is a damaged one too: its board is laid below as the game starts, and a throw
    // there stopped the game at its loading screen on every visit)
    if (savedRun && !runLays(savedRun)) {
      runRaw = rawOf(RUN_KEY);
      savedRun = null;
    }
    this.run = falls ? fallRun(fallWave(this.fall!.kept)) : savedRun || armyRun(seed || (Date.now() % 100000) + 1, ARMIES[0].id, this.meta.party, this.meta.castle);
    // (FIX-SAVES 2: the loaded run's heroes stand where they were left; from here every save of the run on the screen keeps their places)
    this.takeSpots();
    spotsFor = (run) => (run === this.run ? Object.fromEntries([...this.placed].filter(([id]) => run.squad.includes(Number(id)))) : undefined);
    if (runRaw !== null) await tellUnreadable(setAside(runRaw, RUN_KEY), 'run');
    // (FIRST-HOUR-2 B: the board laid here is a new save's guided run, played without passing `startRun`: a run made fresh, not loaded, is
    //  marked for the first runs' easier hiring as `startRun` marks one)
    if (!seed && this.run.mode?.kind === 'army' && this.run.easyStart === undefined && this.run.summons === 0 && this.run.roster.length === 0 && easyStartFor(this.meta)) this.run.easyStart = true;
    // (IPHONE-SAVES 2: the keep, and a run at its deploy, written as the page is hidden or put away: iOS gives no beforeunload, and a
    // Safari tab in the background may be thrown away and loaded again from what was saved. `flushRules.ts`)
    const flush = (): void => {
      const plan = flushPlan({ started: true, phase: this.b?.phase ?? 'deploy', runSaved: runSavedHere(this.run) });
      if (plan.meta) saveMeta(this.meta);
      if (plan.run) saveRun(this.run);
    };
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
    addEventListener('pagehide', flush);
    // Explicit seeded previews leave ordinary and already-saved runs on their original maps.
    const scenario = query.get('scenario');
    if (seed && isScenario(scenario) && this.run.mode?.kind === 'army') this.run.mode.scenario = scenario;
    this.syncPool();
    this.gacha = new Gacha(
      this.meta,
      () => {
      this.syncPool();
      // (a pull can earn an achievement too)
      // (FIX-PAID: a look, not a settled fight: `checkRun`)
      noteAchievements(checkRun(this.meta, this.run));
      saveMeta(this.meta);
      // (FIX-SAVES: only a run the storage already holds: the board behind the home screen is a run never begun, and writing it here
      // had the camp offer to carry on a run the player had not started)
      if (runSavedHere(this.run)) saveRun(this.run);
      this.refresh();
      this.home.refresh();
    },
    );
    this.home = new Home(this.meta, {
      hasRun: () => {
        const r = loadRun();
        return !!r && !r.over;
      },
      runInfo: () => {
        const r = loadRun();
        if (!r || r.over) return null;
        return { stage: r.stage, gold: r.gold, army: armyOfRun(r)?.id, label: campRunLabel(r), ...(r.fell ? { lost: true } : hasLives(r) ? { lives: livesLeft(r) } : {}) };
      },
      onContinue: () => this.resume(),
      // (an army starts from wave 1 once its party is picked)
      onArmy: (id, tier, auto) => {
        const runSeed = seed && isScenario(scenario) ? seed : clockSeed();
        // (PARTY-LINE 2: the March orders are no longer chosen (the War Council's Plan is gone); a march once any order is open takes the
        //  default orders, `defaultPicks`: the Chapel's Vigil. An auto replay marches plain)
        const marching = !auto && marchChoice(this.meta, id, tier);
        this.party.open('start', () => {
          const picks = defaultPicks(this.meta);
          const next = armyRun(runSeed, id, this.meta.party, this.meta.castle, tier);
          if (seed && isScenario(scenario) && next.mode?.kind === 'army') next.mode.scenario = scenario;
          if (marching) {
            const orders = ordersOf(picks, next.seed);
            if (orders) next.orders = orders;
          }
          // (FIX-PAID: an auto replay marches plain, but the Chapel's Vigil is the castle's, not an order chosen: its runs keep it)
          const kept = withVigil(next.orders, this.meta);
          if (kept) next.orders = kept;
          this.startRun(next);
          if (auto) this.beginAuto({ army: id, tier }, auto);
        }, { army: id, tier }, () => {
          // (WAR-TABLE-BACK: Back goes to the war table, the camp looked at in view, not the home screen's Battle tab)
          this.home.open();
          this.home.openArmies(undefined, { centre: id });
        }, this.costOf({ kind: 'army', army: id }, armyById(id)!.waves.length));
      },
      onParty: () =>
        this.party.open('edit', () => {
          // (a run going on draws from the new party from now on)
          this.syncPool();
          if (loadRun()) saveRun(this.run);
          this.home.open();
        }),
      // (CASTLE-GATES: summoning opens with the Summoning Sanctum)
      onRecruit: () => (featureOpen(this.meta, 'summoning') ? this.gacha.open() : this.home.shutCard('summoning')),
      onSummon: (n, play) => this.gacha.summon(n, (got) => play(got)),
      onDaily: () => {
        if (dailyInProgress(loadRun(), todayKey())) return this.resume();
        // (the start card names the boss and the land; a tap on Fight! starts the run, the first of the date counting)
        // (FIX-RUNS: the daily shares the armies' save slot: with a run going its Fight! asks first, as the army page's does)
        const going = loadRun();
        const leave = going && !going.over ? campRunLabel(going) : null;
        // (FIX-LATE-GAME: the day the card showed is the day that starts, though midnight pass while it is read: its boss, its heroes, its record)
        const date = todayKey();
        showDailyStart(this.meta, date, (auto) => {
          this.startRun(startDaily(this.meta, date));
          if (auto) this.beginAuto({ daily: date }, auto);
        }, () => this.home.open(), leave);
      },
      onScene: () => this.syncScene(),
      onWatchScene: (id) => void this.playScene(id),
      // (QUEST-BATTLES: a quest battle from the log, a giver's card or a replay; and the one saved part-way, if any)
      onQuestBattle: (id, auto) => this.openQuestBattle(id, auto),
      // (EIDOLON-CHAINS: a chain's prologue, played over the home screen whatever the Cinematics setting: it is the chain's sense)
      onStory: (scene) => this.scenes.play(scene, this.players()),
      questSaved: () => {
        const r = loadSlot('quest');
        return r?.mode?.kind === 'quest' ? r.mode.quest : null;
      },
      // (the Nemesis War: the Warchief's Muster, from the Dark Council's board; a Muster saved part-way carries on)
      onMuster: () => this.openMuster(),
      musterSaved: () => !!loadSlot('muster'),
      slotLives: (kind) => {
        const r = loadSlot(kind);
        return r && hasLives(r) ? livesLeft(r) : null;
      },
      // (LONG-ROAD: the road's page, from its signpost on the Overlook; and the road stage a run saved on it stands on)
      onRoad: () => this.openRoad(),
      roadSaved: () => {
        const r = loadSlot('road');
        return r ? roadStageOf(r) : null;
      },
      // (DEPTH-BUILD: a bond scene due plays when the camp or the castle opens, one at a time)
      onOpened: () => {
        // (QUIET-NOTICES: what was owed in a run shows now, a beat after the camp settles)
        this.notices.pump();
        // (LONG-ROAD: the road opened at 15 army stars is owed here, once, so it is told on the main menus and never in a run)
        if (roadNoticeDue(this.meta)) {
          saveMeta(this.meta);
          this.notices.owe(oweRoad);
        }
        // (FILM-WIRE-2: every army beaten and the ending never played (a save past all nine before it came, or the last clear in Auto): its
        // card with Watch, once)
        if (storyFilmsOn(!!this.auto) && endingDue(clearedCount(this.meta), this.meta)) {
          markFilm(this.meta, 'the-ending');
          saveMeta(this.meta);
          this.notices.owe(oweEnding);
        }
        // (LONG-ROAD 3: a Unique whose feat was done outside a fight's end is given as the camp opens, its reveal played once: Gravesong for a
        // save that has its legend, won at the road's sixth waystone on 0.757.0 or found while the gear was kept)
        if (KEPT_RELICS.on && settleKept(this.meta).length) {
          saveMeta(this.meta);
          this.notices.owe(oweRelics);
        }
        if (!this.scenesOn()) return;
        const id = bondScenesDue(this.meta, (x) => seenScene(this.meta, x))[0];
        const sc = id ? SCENES[id] : undefined;
        if (sc) void this.queueScene(sc.moment);
        // (the Nemesis War, phase 3: an Avenger's Vengeance plays its scene, once a pair. OWNER-LIST B: neither it nor the War's end while
        // the War is off, `NEMESIS`: they wait in the save for its return)
        const pair = NEMESIS.on ? this.meta.war?.vengeance?.[0] : undefined;
        if (pair) {
          this.meta.war!.vengeance = this.meta.war!.vengeance!.slice(1);
          if (!this.meta.war!.vengeance.length) delete this.meta.war!.vengeance;
          saveMeta(this.meta);
          void this.queueScene({ kind: 'vengeance', pair });
        }
        // (the Assault, phase 5: the War is over, and its end plays once, the next time the camp opens)
        if (NEMESIS.on && this.meta.war?.end) void this.queueScene({ kind: 'warEnd' });
      },
      onBuilt: (site) => {
        // (FILM-WIRE-2: a build that lifts the keep a stage owes its film first, once ever a stage: the film, then the
        // Castle's map as the film ends on it, then the building's card)
        const stage = keepStage(castleRank(this.meta), castleTopRank());
        const keepFilm = keepGrowsFilm(stage, this.meta.keepFilm);
        if (stage > (this.meta.keepFilm ?? 0)) {
          this.meta.keepFilm = stage;
          saveMeta(this.meta);
          if (keepFilm && storyFilmsOn(!!this.auto)) this.notices.owe((q) => oweKeepFilm(q, stage));
        }
        // (a Mage Tower level teaches its spells the moment it stands)
        const learnt = grantSpells(this.meta);
        if (learnt.length) saveMeta(this.meta);
        // (CASTLE-GATES: a building that opens a feature has its own card the first time it stands)
        const gate = gateOfSite(site);
        // (FIRST-HOUR-3: the Sanctum on a new save puts the first summon in hand)
        if (gate?.feature === 'summoning' && sanctumStones(this.meta)) saveMeta(this.meta);
        // (QUIET-NOTICES: the building stands now, whatever the player is doing; only its card waits for the main menus: never in a run.
        //  A popup, no cinematic: UI batch 1. The spells a tower level taught are one card, which names the tier, in place of the tower's own.)
        this.notices.owe((q) => {
          if (gate && siteLevel(this.meta.castle, site) === 1) oweGate(q, gate.feature);
          else oweBuilt(q, site, siteLevel(this.meta.castle, site, site === 'chapel'), learnt.length > 0);
          oweSpells(q, learnt);
        });
        // (SECOND-HOUR: in a run its card waits for the camp, the owner's rule; that it stands is said now, in the line the run's news has)
        if (!this.homeUp) {
          const mine = spellsOfMine({ kind: 'spells', tiers: tiersOf(learnt) }, this.kingSpells());
          toastLines([builtLine(siteName(site), site, siteLevel(this.meta.castle, site, site === 'chapel'), mine?.tiers.reduce((k, t) => k + t.spells.length, 0) ?? 0)]);
        }
      },
    });
    this.bindCoach();
    this.party = new Party(this.meta, () => this.home.open(), (then) => this.home.openReliquary(then));
    bindSpellbook(this.meta, () => {
      saveMeta(this.meta);
      this.home.refresh();
    }, () => settings().ruler);
    // (KING-SPELLS batch 2: the loadout follows the ruler's school, on load and whenever the ruler is changed)
    let school = '';
    const fit = () => {
      // (COSMETICS: the ruler held, a bought one no longer held reads as the default; a bought ruler leads a free ruler's school)
      const ruler = rulerOf(settings().ruler).id;
      if (school === ruler && this.meta.spellbook.school === schoolOf(ruler).id) return;
      school = ruler;
      // (SPELL-SLOTS: a new school fills no more slots than the save has open)
      fitSchool(this.meta.spellbook, school, spellSlots(this.meta));
      saveMeta(this.meta);
    };
    fit();
    onSettings(fit);
    this.wire();
    // (FIX-SPEED 2: what the first screens draw is in before the board behind the camp is built: the run's own set, the party, and the
    //  camp's foes below)
    await this.ready(this.firstSheets(), 'Preparing the keep…');
    try {
      this.buildBattle();
    } catch (err) {
      // (FIX-SAVES: the loaded run's board could not be drawn (`runLays` tries the fight's rules; this is the picture). The game does not
      // stop at its loading screen for it: the run is a damaged one, kept aside, and the board behind the camp is a fresh run's)
      if (!savedRun) throw err;
      console.warn('the saved run could not be drawn', err);
      noteFault(err, 'the saved run’s board');
      const raw = rawOf(RUN_KEY);
      const kept = raw !== null && setAside(raw, RUN_KEY);
      this.run = armyRun((Date.now() % 100000) + 1, ARMIES[0].id, this.meta.party, this.meta.castle);
      this.syncPool();
      this.placed.clear();
      await this.ready(this.runSheets(), 'Preparing the keep…');
      this.buildBattle();
      void tellUnreadable(kept, 'run');
    }
    // (the game opens on the castle, unless a seed is given in the address)
    // (UX-FIXES: ... except a new save's first session, which starts on wave 1 of the first army: the run is saved, and Home is one tap away)
    // (UX-FIXES: the home screen's opening tells the unlock cards held back during a run)
    const homeOpen = this.home.open.bind(this.home);
    this.home.open = (...a: Parameters<Home['open']>) => {
      homeOpen(...a);
      if (this.heldReveals.length) setTimeout(() => this.flushReveals(), 400);
      this.notices.pump();
    };
    // (FREEZE-FIX: a page loaded again after its graphics context was lost goes straight back to where the player was: the run's wave)
    const resume = sessionStorage.getItem(CTX_RESUME);
    sessionStorage.removeItem(CTX_RESUME);
    // (KEEP-EVE: closed before its first run was written, a save that waits for the word to march has that run still)
    if (firstSession || (this.meta.firstMarch && !savedRun && !falls && !seed)) saveRun(this.run);
    if (!(firstSession && !arrives) && !falls && !seed && !(resume === 'run' && loadRun())) this.home.open(closed ?? undefined);
    for (const r of fallen) this.notices.owe((q) => oweFallen(q, campRunLabel(r)));
    // (a fault in one frame's drawing or sound is logged and the next frame goes on: Pixi's ticker stops for good when a
    // listener throws, which froze fights mid-way)
    this.app.ticker.add((tk) => {
      this.loop.frameAt = performance.now();
      // (the frame is well only once its drawing, below, has run too)
      let ok = false;
      try {
        this.frame(tk.deltaMS, tk.elapsedMS);
        ok = true;
      } catch (err) {
        noteFault(err, 'the frame');
        if (this.loop.faults++ < 3) console.error(err);
      }
      this.frameOk = ok;
    });
    // (WAVE-DELAY: the drawing itself is guarded the same way. Pixi's own listener was not: a drawing that threw stopped the loop for
    // good, with the canvas cleared, and the owner was left with the fight's rows up and no battlefield. A fault is counted, the loop
    // goes on, and the watch below cures what does not go away: `loopRules.ts`)
    this.app.ticker.remove(this.app.render, this.app);
    this.app.ticker.add(
      () => {
        try {
          // (INTRO-AFTER: not under a film, which covers it: half a minute of pictures nobody saw were kept for its end, and held the page there)
          if (!filmPlaying()) this.app.render();
          if (this.frameOk) this.loopWell();
        } catch (err) {
          // (a frame at fault whose drawing faults too is one fault, not two)
          if (!this.frameOk) return;
          noteFault(err, 'the drawing');
          if (this.loop.faults++ < 3) console.error('a fault in the drawing', err);
        }
      },
      undefined,
      UPDATE_PRIORITY.LOW,
    );
    setInterval(() => this.watchLoop(), 1000);
    // (a page shown again has had no frames while it was hidden: that is not a stopped loop)
    document.addEventListener('visibilitychange', () => (this.loop.frameAt = performance.now()));
    // (PAUSE-TIPS: a fight whose page is hidden (the phone locked, another app) is paused, and stays paused on return until Resume is
    // tapped. Not an auto-replay's: it carries on by itself when the page is back, as it always has)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && !this.auto && !this.fall) this.pauseFight('player', false);
    });
    // (WAVE-DELAY: each picture handed to the graphics card is timed for the stops' log (`diag.ts`): a stop then says how many went
    // up in it and how long that took. Two clock reads a picture; a fault here leaves the renderer as it was)
    try {
      const gl = (this.app.renderer as unknown as { gl?: WebGL2RenderingContext }).gl;
      if (gl) {
        for (const name of ['texImage2D', 'texSubImage2D'] as const) {
          const real = (gl[name] as (...a: unknown[]) => void).bind(gl);
          (gl as unknown as Record<string, unknown>)[name] = (...a: unknown[]): void => {
            const t0 = performance.now();
            real(...a);
            diagStep('pictures to the graphics card', performance.now() - t0);
          };
        }
      }
    } catch {
      /* (untimed) */
    }
    // (FREEZE-FIX: a phone short of graphics memory takes the picture away; Pixi puts it back when the browser gives it back. Both are
    // logged, so a report of a frozen picture can be told from a fight that stopped. A context not given back within a few seconds
    // would leave the picture dead for good: the page is loaded again, into the same run and wave: `contextRules.ts`)
    let lostAt: number | null = null;
    this.app.canvas.addEventListener('webglcontextlost', () => {
      lostAt ??= performance.now();
      console.warn('the graphics context was lost');
      // (CAMP-REST 2: the effect atlases' copies in memory, given back while the card had them)
      wakeLost();
    });
    this.app.canvas.addEventListener('webglcontextrestored', () => {
      lostAt = null;
      console.warn('the graphics context was restored');
    });
    setInterval(() => {
      if (lostAt === null) return;
      const last = Number(sessionStorage.getItem(CTX_RELOADED) ?? NaN);
      if (!ctxReload(performance.now() - lostAt, this.b.phase, Number.isFinite(last) ? Date.now() - last : null)) return;
      console.warn('the graphics context was not given back: the page is loaded again');
      // (the run as it was saved when this wave began comes back)
      sessionStorage.setItem(CTX_RELOADED, String(Date.now()));
      sessionStorage.setItem(CTX_RESUME, this.homeUp ? 'home' : 'run');
      location.reload();
    }, 1000);
    // (COOL-RUN: the board is drawn at 60 frames a second at the most, never the screen's 120; 30 on the battery saver, 12 paused or
    // covered by a screen of its own outside a fight, none while the page is hidden. Pixi's own cap is not used: it counts whole
    // milliseconds and so drops every other frame of a 60 Hz screen held to 60. The gate is `coolRules.ts`; the battle's clock is
    // the frames' real time, so a fight plays out the same at any rate)
    this.app.ticker.maxFPS = 0;
    const tick = this.app.ticker.update.bind(this.app.ticker);
    this.app.ticker.update = (now = performance.now()) => {
      const fps = this.stageRate();
      // (PHONE-PACE: none at all behind a new game's king's pick and chapel: the lost battle's last board was drawn there unseen, sixty times a second)
      //  (the loop is at rest, not stopped: the watch that starts a dead loop again, and in the end the page, must see it turn)
      if (!fps) {
        this.loop.frameAt = now;
        return void this.gate.reset();
      }
      if (!this.gate.pass(now, fps)) return;
      this.coolCount(now, fps);
      tick(now);
    };
    // (and the resolution follows the battery saver, the player's or the automatic one)
    onSettings(() => {
      const res = stageRes(devicePixelRatio, saverOn());
      if (this.app.renderer.resolution !== res) this.app.renderer.resize(this.app.screen.width, this.app.screen.height, res);
      this.app.canvas.style.imageRendering = stageRendering(devicePixelRatio, res);
    });
    this.app.canvas.style.imageRendering = stageRendering(devicePixelRatio, this.app.renderer.resolution);
    watchBattery();
    // (ALIVE: the page's own CSS life, the menus' sheen and glints, rests on a battery saver too)
    const lowPower = (on: boolean) => document.documentElement.classList.toggle('lowPower', on);
    lowPower(saverOn());
    onSettings(() => lowPower(saverOn()));
    // (COSMETICS: Duchess's battle sheet is dressed again when her costume changes)
    let costume = settings().duchessHat;
    onSettings((s) => {
      if (s.duchessHat === costume) return;
      costume = s.duchessHat;
      redressDuchess();
    });
    // (and when the store's word on what is owned changes: a costume bought, restored or refunded)
    window.addEventListener(OWNED_CHANGED, () => redressDuchess());
    // (DEV-PAGE: the Developer page's grants and Unlock all Eidolons, for testing; saved and shown at once)
    const devSaved = (line: string): string => {
      saveMeta(this.meta);
      this.syncPool();
      this.refresh();
      this.home.refresh();
      return line;
    };
    onDevGrant((what, n) => devSaved(devGrant(this.meta, what, n)));
    onStoryAgain({ here: () => this.homeUp, fall: () => this.fallAgain(), intro: () => void (introFilm({}) && playStory(introFilm({})!)) });
    onDevEidolons(() => devSaved(unlockAllEidolons(this.meta)));
    window.addEventListener('resize', () => this.layout());
    this.watchTopHud();
    // (the home screen covers the board, so the board is not drawn while it is up: the canvas cost nothing but heat and battery behind it)
    const home = $('home');
    const sync = () => {
      this.homeUp = !home.hidden;
      this.syncRunes();
      this.syncScene();
      this.app.stage.renderable = !this.homeUp;
      this.goat.show(!this.homeUp);
      // (FIX-SPEED: the runes' band rests its own clock under the home screen)
      this.runeFloat.rest(this.homeUp);
      // (and the sky's life its animations, which ran unseen there: `pixel.css`)
      $('sky').classList.toggle('rest', this.homeUp);
      // (a board that is not in a fight stops its ticker under the home screen; coming back starts it again)
      if (!this.homeUp) this.app.ticker.start();
      // (an earned deploy helper is told on the deploy screen the player comes back to: DEPLOY-ZOOM)
      if (!this.homeUp && this.b.phase === 'deploy' && !this.auto) this.tellUnlocks();
      // (only under the home screen: a quest battle begun from the home screen just after a run was won used to find its ticker stopped
      //  here, the old fight's 'won' still on the board, and its fight never moved; EIDOLON-CHAINS)
      else if (this.homeUp && this.b.phase !== 'fight') {
        // (KEEP-LEAN: the board is left for the camp, its loop stopped with no frame of its own: the sheets no fight now draws are let go
        //  here, `texReady.ts`)
        readyStep(this.app.renderer, false, false, false);
        this.app.ticker.stop();
      }
      if (this.homeUp && this.b.phase !== 'fight') easeNext([]);
      this.restSoon();
    };
    // (UPDATE-READY: a new version's worker that has taken over is offered as a reload, on the home screen only: `updateReady.ts`)
    watchFetching();
    watchUpdate(() => ({
      home: this.homeUp,
      fighting: this.b.phase === 'fight',
      covered: openScreens().length > 0 || !!document.querySelector('.omVeil, #hmSheet:not([hidden]), #hmSub:not([hidden]), #settings:not([hidden]), #gacha:not([hidden]), #result:not([hidden])'),
    }));
    // (the tips on the home screen are still looked after, a few times a second; and the new version's card, when one is waiting)
    setInterval(() => {
      if (!this.homeUp || document.hidden) return;
      offerUpdate();
    }, 250);
    new MutationObserver(sync).observe(home, { attributes: true, attributeFilter: ['hidden'] });
    sync();
    // (the camp's pictures are in before the loading screen goes, so the first look at the home screen is never an empty field; a slow load gives up after a moment)
    if (this.home.isOpen) await Promise.race([campArtReady().then(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))), new Promise((ok) => setTimeout(ok, 2500))]).catch(() => undefined);
    this.loadCard = $('loading');
    this.loadCard.remove();
    this.booted = true;
    gameIsUp();
    if (firstSession && !arrives) this.marchFilm();
    this.loadRest();
    if (falls) this.showFall();
    toolHook('__game', this);
    toolHook('__sheets', () => ({ misses: sheetMisses.n, last: sheetMisses.last, behind: behindLeft(), readying: !!this.readying }));
    toolHook('__screens', openScreens);
    // (PHONE-BACK: the phone's Back and Escape close the topmost thing open, else go to the Battle tab, else open the place's own leave or
    // pause control; they never leave the game, `phoneBack.ts`)
    // (POPUP-GUARD: a run is going anywhere but on the home screen: a deploy, a fight, a result)
    guardRuns(() => !this.home.isOpen);
    initPhoneBack({
      place: () => {
        if (this.fall) return { place: 'other' };
        if (this.home.isOpen) return { place: 'home', tab: this.home.currentTab };
        if (this.b.phase === 'deploy') return { place: 'deploy' };
        if (this.b.phase === 'fight') return { place: 'fight' };
        return { place: 'other' };
      },
      battleTab: () => this.home.show('battle'),
      // (a deploy's Home, which keeps the run to carry on; a fight's Settings, its one menu)
      pause: (p) => {
        if (p === 'deploy') $('homeBtn').click();
        else openSettings();
      },
    });
    // (REMINDERS: not of the borrowed keep of a new game's first fight)
    startReminders(() => (this.fall ? null : this.meta));
    // (REPORT: where a problem report says the player is)
    onReportPlace(() => {
      if (this.fall) return `the first fight of a new game, wave ${this.run.stage}, ${this.b.phase}`;
      if (this.home.isOpen) return `the home screen, ${this.home.currentTab} tab`;
      return `${campRunLabel(this.run)}, ${this.b.phase}, ×${this.speed}${this.auto ? ', auto-replay' : ''}`;
    });
    // (the toasts' queue, for the screenshot tools to raise one: `tools/sweep-1110/toasts.mjs`; the game never calls it from here)
    toolHook('__toastLines', toastLines);
    // (POPUP-GUARD: two cards the game raises, for the check to raise at will: `tools/popup-guard/check.mjs`; the game never calls it from here)
    toolHook('__popups', {
      piece: () => {
        const p = pieceInfo(CHAINS[0].parts[0].piece.id);
        if (p) showPieceCard(p);
      },
    });
    // (the movement toolkit's sim functions, for the screenshot tools to stage its moves in a real fight: `tools/spells/shots.mjs`; the game never calls it from here)
    toolHook('__toolkit', toolkit);
    // (BLENDER-FX: the king's spells' own cast, for `tools/blender-fx/shots.mjs` to stage each spell in a real fight; the game never calls it from here)
    toolHook('__castSpell', castSpell);
    // (KING-FIRST 8: a level-up moment on demand, for `tools/king-first/shots8.mjs`; the game shows it only after a wave)
    toolHook('__kingMoment', (from: number, to: number) => showKingMoment(levelMoment(from, to), settings().ruler));
    // (BLENDER-FX: what the effect atlases hold now, for the memory measure: `tools/blender-fx/memory.mjs`)
    toolHook('__bfxMem', bfxMem);
    toolHook('__rest', restState);
    toolHook('__eases', () => easesLeft(this.swingers));
    toolHook('__atlases', restSources);
    // (KEEP-LEAN: the recording tool reads which large kept sheets a fight drew, and starts each content clean)
    toolHook('__kept', { state: () => keptState(this.app.renderer), forget: keptForget, predicted: () => [...this.keptPredicted()], heroes: ALL_HEROES, spells: Object.keys(SPELLS) });
    // (RUN-GEAR: bringing a run's finds home, for `tools/run-gear/shots.mjs` to stage a result card's Found row)
    toolHook('__settleFinds', settleFinds);
    // (the screenshot tool draws the wave card's lines from given moments)
    toolHook('__waveNotes', (m: WaveMoments) => drawWaveNotes($('waveNotes'), waveNotes(m), []));
    // (a hero's first awakening has its cinematic)
    this.goat.onMend = () => this.goatMends();
    DUCHESS_LOOK.of = () => duchessLook(this.meta);
    this.goat.onLuckyBleat = (effect) => this.handleDuchessLuckyBleat(effect);
    onAwakened((kind, step) => {
      if (step === 1) void this.queueScene({ kind: 'awaken', hero: kind });
    });
  }

  /** The game's name, a line of its story, and the intro film: before a new save's first choice, once. `shown`: the page had them as it loaded. */
  private async opening(shown: boolean): Promise<void> {
    // (FIRST-HOUR-2: the game's name and a line of its story come first)
    // (a save that is there but has no king yet has them here; a new player has just had both, as the page loaded)
    if (!shown) await titleBeat();
    const film = storyFilmsOn(false) ? introFilm(this.meta) : undefined;
    if (!film) return;
    markFilm(this.meta, film.name);
    saveMeta(this.meta);
    if (!shown) await playStory(film);
  }

  /** A new save's choices: its king, the opening scene, its first three heroes. True when this is a save's first session. `fell`: the Fall's
   *  dark, lifted once the king's pick stands under it. */
  private async choose(seed: number, titled: boolean, fell?: () => void): Promise<boolean> {
    let firstSession = false;
    // (KING-FIRST 4: a new save chooses its king first of all; a test page with a seed takes the Iron Stag)
    if (needsKing(this.meta)) {
      if (seed) {
        chooseKing(this.meta, 'iron_stag');
        setSetting('ruler', 'iron_stag');
      } else {
        // (FIRST-HOUR-2: the game's name and a line of its story come first)
        // (a save that is there but has no king yet has them here; a new player has just had both, above)
        if (!fell) await this.opening(titled);
        const picked = pickKing(this.meta);
        fell?.();
        await picked;
      }
      saveMeta(this.meta);
    }
    if (needsStarter(this.meta)) {
      // (UX-FIXES: a new save goes from the pick straight to wave 1's deploy: the opening is the one title sequence, so the Orc Warband's
      // own intro film is marked seen and not played again behind it; the Scenes list still has it)
      firstSession = !seed;
      // (the opening cinematic comes next, before the heroes' pick: the player has no heroes yet, so a fixed trio plays it; a test page with a
      // seed has none. KING-FIRST 4: it plays after the king is chosen, with that king: the stand-in for the keep's attack, which the owner
      // will make later)
      if (!seed) await this.playDue({ kind: 'starter' }, { party: [...(SCENES.opening.trio ?? [])] });
      if (seed) pickStarter(this.meta, 0);
      else {
        // (FIX-SPEED 2: the packs' heroes are in before they are offered)
        await this.ready(STARTER_HEROES.flatMap((k) => heroSheets(k, 0)), 'Preparing the keep…');
        await chooseStarter(this.meta);
      }
      if (firstSession) markSeen(this.meta, `intro:${ARMIES[0].id}`);
      saveMeta(this.meta);
    }
    return firstSession;
  }

  /* ------------------------------------------------------------- THE FALL */

  /** The battle that opens the game (docs/notes/the-fall.md), while it is on: the player's own save, put by, and the run that was on the board. */
  private fall: { kept: Meta; run: Run | undefined; first: boolean; view?: FallView; over?: boolean } | null = null;

  /** The page puts on the borrowed save: the same object, its contents changed, as every screen holds it. Nothing but the player's own is written. */
  private wearFall(first: boolean): void {
    const kept = structuredClone(this.meta);
    this.fall = { kept, run: this.run, first };
    holdSavesTo(kept);
    // (nothing explained by a card: only the marks teach here)
    this.dress({ ...fallMeta(), tutorials: TUTORIALS.map((t) => t.id) });
    void loadRuler(FALL_KING);
  }
  private dress(m: Meta): void {
    for (const k of Object.keys(this.meta)) delete (this.meta as unknown as Record<string, unknown>)[k];
    Object.assign(this.meta, m);
  }

  /** FALL-EVE: the king and his four in the hall, before the first wave: who they are and what is at the gate (`sim/fallScene.ts`). It is the
   *  fight's sense, so it plays whatever the Cinematics setting says (and, on a new player's first load, before there is a save to read); a scene that fails never keeps the fight from starting. */
  private async fallEve(): Promise<void> {
    // (BEGIN-CRASH: a page that died in this talk goes straight to the fight the next time, or a phone that cannot play it would never get past it)
    if (lastDeath()?.doing === IN_TALK) return;
    nowDoing(IN_TALK);
    await this.scenes.play(FALL_EVE, { party: FALL_PARTY }).catch(() => undefined);
    nowDoing('the first battle opening');
  }

  /** KEEP-EVE: the ruler and the three just called, at their own keep (`sim/keepScene.ts`). Marked first, so a game closed in it opens at the camp with the
   *  first run still waiting. */
  private async keepEve(): Promise<void> {
    this.meta.firstMarch = true;
    saveMeta(this.meta);
    await this.scenes.play(keepEve(this.meta.party), this.players()).catch(() => undefined);
  }

  /** INTRO-AFTER: the intro film, if a save has yet to see it: it follows the Fall. */
  private introAfter(m: Meta): ReturnType<typeof introFilm> {
    return storyFilmsOn(false) ? introFilm(m) : undefined;
  }

  /** Its marks and lines, once the board is up. */
  private showFall(): void {
    if (!this.fall) return;
    this.setSpeed(1);
    if (this.fall.first && this.introAfter(this.fall.kept)) void warmIntro();
    if (this.run.stage === FALL_WAVES) fallHorn(this.meta);
    document.body.dataset.fall = String(this.run.stage);
    this.fall.view = new FallView({
      battle: () => this.b,
      run: () => this.run,
      tiles: () => this.coachBox(this.deployBox()),
      unit: (id) => this.coachBox(this.spriteBox(id)),
      horn: () => this.eid.horn.root,
      placeAll: () => this.fallPlace(),
      begin: () => {
        this.fallHelps = true;
        this.begin();
        this.fallHelps = false;
      },
      blow: () => this.eid.blowFor(FALL_EIDOLON),
      busy: () => !!this.readying || this.homeUp || $('home').classList.contains('handoff') || !!this.intro || this.eid.playing || !!this.ultm.queue.current || this.chain.active || this.sceneHold > 0,
      covered: () => !!document.querySelector('.bmLayer:not([hidden]) .bmCut, .umSlash'),
      skip: () => void this.endFall(false),
    });
  }

  /** Every hero left on the bench set out: a twin merged first. */
  private fallHelps = false;
  private fallPlace(): void {
    if (this.b.phase !== 'deploy') return;
    const was = this.fallHelps;
    this.fallHelps = true;
    const two = this.run.roster.filter((h) => h.kind === FALL_TWIN);
    if (two.length > 1) {
      const on = two.find((h) => this.run.squad.includes(h.id)) ?? two[0];
      this.mergeHeroes(two.find((h) => h !== on)!.id, on.id);
    }
    if (this.run.roster.some((h) => !this.run.squad.includes(h.id))) this.autoArrange(true);
    this.fallHelps = was;
  }

  /** A fall in the last stand is felt: the fight slows, the camera leans to the one who fell, the strip says who. */
  private fallBeat = 0;
  private fallPace(dt: number): number {
    if (this.fallBeat <= 0) return 1;
    this.fallBeat -= dt;
    return 0.28;
  }
  /** QUICK-PACE: the lost first fight runs at ×1's pace but where it was timed to be read: while a deed is asked of the player, and in its last
   *  stand, it keeps the fight's own clock. (The share of the speed it runs at.) */
  private fallCalm(): number {
    const s = this.b.fall;
    return s && (s.ask || s.risen !== undefined) ? 1 / paceOf(1) : 1;
  }
  private fallMoments(b: Battle, events: readonly BattleEvent[]): void {
    const s = b.fall!;
    if (s.risen === undefined || !this.fall?.view) return;
    const own = b.units.filter((u) => u.side === 'hero' && u.owner === undefined && !UNITS[u.def].summon);
    for (const e of events) {
      if (e.kind !== 'hit' || !e.killed) continue;
      const who = own.find((u) => u.id === e.to);
      // (one a life raises is up again in a moment)
      if (!who || reviveIn(b, who) !== null) continue;
      const up = own.filter((u) => u.alive);
      const sp = this.sprites.get(who.id);
      this.fallBeat = up.length ? FALL_BEAT.FALL : FALL_BEAT.LAST;
      // (the camera leans to the one who fell; with one left, it is that one who is looked at)
      if (sp && up.length !== 1 && !reducedMotion()) this.push = { x: sp.x, y: sp.y - sp.tall * 0.4, zoom: 1.22, ms: this.fallBeat + 500, left: this.fallBeat + 500 };
      play(up.length ? 'gateHit' : 'keepFall');
      if (up.length === 1) this.fall.view.tell(FALL_WORDS.alone(heroName(up[0].def)), 3200);
      else if (up.length) this.fall.view.tell(FALL_WORDS.down(heroName(who.def)), 1700);
      else this.fall.view.tell(FALL_WORDS.taken, 6000);
    }
  }

  /** A wave of it over: on to the next, or the end. No card, no pay. */
  private fallWaveOver(): void {
    const f = this.fall!;
    if (f.over) return;
    if (this.run.stage >= FALL_WAVES || this.b.phase === 'lost') return void this.endFall(true);
    this.run.stage++;
    if (this.run.stage === 2) fallTwin(this.run);
    if (this.run.stage === FALL_WAVES) fallHorn(this.meta);
    document.body.dataset.fall = String(this.run.stage);
    if (this.run.stage === 2) this.gateShot = true;
    // (closed from here, it opens at this wave)
    if (f.first) {
      f.kept.fall = { ...f.kept.fall, wave: this.run.stage };
      saveMeta(f.kept);
    }
    this.newBattle();
    // ("They have found the gate": it is looked at, then the heroes again)
    if (this.gateShot) {
      play('gateHit');
      this.lookAtGate();
    } else play('gateBreak');
    this.gateShot = false;
  }
  private gateShot = false;
  private lookAtGate(): void {
    if (reducedMotion() || this.b.phase !== 'deploy') return;
    const [x, y] = at(GATE_U, 0, tileAt(this.b.board, GATE_U, 0)!.h);
    this.destinationReveal = { armed: false, left: 2300, x, y: y - 30, zoom: 2.2 / this.scale };
  }

  /** Its end, seen through or skipped: the dark, the words, the game's name; then the player's own save again, and their first choices (or the camp). */
  private async endFall(full: boolean): Promise<void> {
    const f = this.fall;
    if (!f || f.over) return;
    f.over = true;
    if (full) await new Promise((ok) => setTimeout(ok, 900));
    const film = f.first ? this.introAfter(f.kept) : undefined;
    const end = await fallEnding(full, !!film);
    // (a fight skipped in its middle stands still under what follows, till its board is gone)
    this.sceneHold++;
    f.view?.close();
    delete document.body.dataset.fall;
    this.eid.fightOver();
    this.ultm.clear();
    endFight();
    if (f.first) {
      // (seen through, on the player's own save: it is still put by while the film plays, so the lost board under it is never settled as theirs)
      fallOver(f.kept);
      // (INTRO-AFTER, the owner: "the intro scene should come after this losing battle so it feels like moving on from this lost keep into the one we control")
      if (film) markFilm(f.kept, film.name);
      saveMeta(f.kept);
      if (film) await playStory(film, true);
    }
    this.dress(f.kept);
    holdSavesTo(null);
    if (f.first) {
      await this.choose(0, true, end.clear);
      this.run = armyRun((Date.now() % 100000) + 1, ARMIES[0].id, this.meta.party, this.meta.castle);
      if (easyStartFor(this.meta)) this.run.easyStart = true;
    } else this.run = f.run!;
    this.syncPool();
    this.takeSpots();
    if (f.first) {
      saveRun(this.run);
      await this.keepEve();
    }
    this.setSpeed(settings().speed as 1 | 2 | 3);
    // (the Fall is on until its lost board is gone: put off sooner, that board was settled under the king's pick as the player's own loss, with pay)
    this.fall = null;
    this.sceneHold--;
    this.newBattle();
    // (KEEP-EVE: the player's own camp, their first run waiting in it: nothing marches until they say so)
    this.home.open();
    if (!f.first) end.clear();
    // (ONE-SCORE: the one piece plays through the film, the first choices and the talk, and gives way to the camp's own)
    steadyMusic(false, 'fall');
  }

  /** Played again from Settings, at the camp. */
  private fallAgain(): void {
    if (this.fall || !this.homeUp) return;
    this.wearFall(false);
    steadyMusic(true, 'fall');
    this.run = fallRun(1);
    this.syncPool();
    this.placed.clear();
    void this.fallEve().then(() => this.home.leave(() => {
      this.newBattle();
      this.showFall();
    }));
  }

  /* -------------------------------------------------------------- the fight */

  /** SWING-READY: the sheets of the fighters on the board, with their views from behind. */
  private swingers: string[] = [];
  private keptAsked = 0;
  /** KEEP-LEAN: the large kept sheets this fight is predicted to draw (`keptNeedsData.ts`): every hero of the run, on the field or the
   *  bench (any can be swapped in), the king's castable spells, the board's foes and the run's army. */
  private keptPredicted(run: Run | undefined = this.run): Set<string> {
    const heroes = new Set<string>(run?.roster.map((h) => h.kind) ?? []);
    for (const u of this.b?.units ?? []) heroes.add(u.def);
    const spells = this.fall ? [FALL_SPELL] : featureOpen(this.meta, 'spells') ? kingCastList(this.meta, settings().ruler) : [];
    const army = run?.mode?.kind === 'army' ? run.mode.army : undefined;
    return predictKept(KEPT_NEEDS, { heroes: [...heroes], spells, army });
  }

  private restTimer: ReturnType<typeof setTimeout> | undefined;
  /** CAMP-REST: the home screen came up or was left. Left, what the next fight needs wakes at once (the War Council or the board is next); up for a
   *  while with no fight behind it, what the next fight will not use rests (looked at again while it stays up: an atlas may still have
   *  been loading). `campRestRules.ts`. */
  private restSoon(): void {
    clearTimeout(this.restTimer);
    if (!this.homeUp) return wakeArt(this.keptPredicted());
    holdWake();
    this.restTimer = setTimeout(() => {
      if (this.homeUp && this.b.phase !== 'fight') this.restAtCamp();
      this.restSoon();
    }, REST_AFTER_MS);
  }

  private restAtCamp(): void {
    // (SWING-READY: a picture that came decoded after the board was left)
    easeNext([]);
    // (every run that could be carried on from here: the one Continue takes up, and the other modes' own)
    const runs = [loadRun(), loadSlot('quest'), loadSlot('muster'), loadSlot('road')].filter((r): r is Run => !!r && !r.over);
    const needs = new Set(runs.flatMap((r) => [...this.keptPredicted(r)]));
    lightenArt(restable(), this.app.renderer.uid);
    restArt(restsAtCamp(restable().filter((id) => !shutArt(id)), needs, runs.length > 0));
    restFighters(this.app.renderer);
    if (!runs.length) restBfx();
  }

  /** A fresh fight for the run's stage, with the squad back where it stood (or on the first free tiles). */
  /* ------------------------------------------------------------ FIX-SPEED 2: a run's pictures before its fight (docs/notes/fix-speed.md) */

  /** The loading card, kept once the game is up: it is shown again while a run's pictures come in. */
  private loadCard: HTMLElement | null = null;
  private booted = false;
  /** The run whose board waits on its pictures now, if any (a newer ask takes its place). */
  private readying: Run | null = null;

  /** A hero kind's awakening step, for the sheets it wears. */
  private stepOf = (kind: string): number => awakenedOf(this.meta, kind);

  /** Every sheet the run on the board can draw (`fightSheetRules.ts`). */
  private runSheets(run: Run = this.run): string[] {
    return fightSheets(run, this.stepOf);
  }

  /** What the first screens draw: the run behind the camp, the party, and the foes of the army the camp looks down on (its crew and boss). */
  private firstSheets(): string[] {
    const m = this.meta;
    const camp = armyFoes(this.home.campArmy()).map((k) => UNITS[k]?.sheet).filter((x): x is string => !!x);
    return [...new Set([...this.runSheets(), ...m.party.flatMap((k) => heroSheets(k, this.stepOf(k))), ...camp])];
  }

  /** The rest of the game's sheets, behind the game, in the order a player is likely to want them: the heroes owned, the armies open
   *  from the newest back, then everything else; the other rulers last of all. */
  private loadRest(): void {
    const m = this.meta;
    const armies = [...ARMIES.filter((a) => armyUnlocked(m, a.id)).reverse(), ...ARMIES.filter((a) => !armyUnlocked(m, a.id))];
    loadBehind([...m.unlocked.flatMap((k) => heroSheets(k, this.stepOf(k))), ...armies.flatMap((a) => armyFoes(a).map((k) => UNITS[k]?.sheet).filter((x): x is string => !!x)), ...allSheets()]);
    // (what is left once every sheet is in, a step at a time and never while a fight or a draw is under way: the pages that drew with
    //  what was there drawn again, the portraits' boxes found, and the other rulers fetched one by one)
    const after: (() => unknown)[] = [() => this.home.refresh(), () => warmPortraits(), ...RULERS.map((r) => () => loadRuler(r.id).catch(() => undefined))];
    let stepping = false;
    const watch = setInterval(() => {
      const busy = this.b?.phase === 'fight' || revealing() || !$('gacha').hidden;
      // (nothing comes behind while a fight or a draw is under way, so the game in hand has the thread to itself)
      behindPace(busy);
      if (behindLeft() || busy || stepping) return;
      const next = after.shift();
      if (!next) return clearInterval(watch);
      stepping = true;
      void Promise.resolve(next()).finally(() => (stepping = false));
    }, 500);
  }

  /** Wait for these sheets, the loading card up with `line` and how far along it is while they come. A set that will not come (the line
   *  dropped) asks: Try again, or (with `back`) Back, which settles false. True at once when they are all in. */
  private async ready(ids: readonly string[], line: string, back?: () => void): Promise<boolean> {
    if (sheetsIn(ids)) return true;
    const card = this.loadCard ?? document.getElementById('loading');
    const put = !!card && !card.isConnected;
    const words = card?.querySelector<HTMLElement>('.ldLine');
    const bar = card?.querySelector<HTMLElement>('.ldBar i');
    const was = words?.textContent ?? '';
    if (card && put) document.body.append(card);
    if (words) words.textContent = line;
    card?.setAttribute('aria-label', line.replace('…', ''));
    this.sceneHold++;
    try {
      for (;;) {
        try {
          await needSheets(ids, {
            progress: (done, of) => {
              if (!bar || !of) return;
              bar.style.animation = 'none';
              bar.style.width = `${Math.round((100 * done) / of)}%`;
            },
          });
          return true;
        } catch {
          if (!(await this.askAgain(!!back))) {
            back?.();
            return false;
          }
        }
      }
    } finally {
      this.sceneHold--;
      if (bar) {
        bar.style.animation = '';
        bar.style.width = '';
      }
      if (words) words.textContent = was;
      if (card && put) card.remove();
    }
  }

  /** The pictures would not come: a standard card that asks. True: try again. */
  private askAgain(canBack: boolean): Promise<boolean> {
    return new Promise((done) => {
      const menu = ornateMenu({ id: 'sheetsFail', kind: 'card', eyebrow: 'The road is cut', title: 'The pictures did not arrive', label: 'The pictures did not arrive' });
      menu.root.style.zIndex = '40';
      menuNote(menu.body, 'The game could not fetch what this battle needs. Check your connection, then try again.');
      const answer = (again: boolean) => {
        menu.close();
        done(again);
      };
      menuFoot(menu, { primary: { label: 'Try again', onClick: () => answer(true) }, ...(canBack ? { back: { word: 'back', onClick: () => answer(false) } } : {}) });
    });
  }

  /** A new board for the run. FIX-SPEED 2: no fighter is made before every sheet the run can draw is in. They nearly always are (the
   *  rest of the game's sheets come in behind the menus); if not, the loading card says "Readying the battlefield…" until they are, and
   *  the board is built then. A set that cannot come offers Try again or Back, to the camp. */
  /** Which of her forms the board draws: the small one until she has come in, in her own story (`GREAT`). */
  private herForm(): void {
    GREAT.shown = !!this.meta && boundOf(this.meta).includes('duchess');
  }

  private newBattle(): void {
    this.herForm();
    const run = this.run;
    if (!this.booted || sheetsIn(this.runSheets(run))) {
      this.readying = null;
      return this.buildBattle();
    }
    this.readying = run;
    void this.ready(this.runSheets(run), 'Readying the battlefield…', () => this.home.open()).then((ok) => {
      // (a newer run was asked for meanwhile, or the player went back: this one is not built)
      if (!ok || this.readying !== run || this.run !== run) return;
      this.readying = null;
      this.buildBattle();
      this.refresh();
    });
  }

  private buildBattle(): void {
    // (a fight left running behind the home screen and never finished (a new run begun from the camp) is over: its battle music
    // goes with it, so the new board has the deployment's music, not the old battle's)
    if (this.b?.phase === 'fight') endFight();
    // (a walk to the new section still going is over: the heroes are placed where it was taking them)
    this.chain.finish();
    this.walking.clear();
    // (MARCH-STAYS: the party marched here: the picture on the screen now, for the camera to ease from, below)
    const marchView = this.marchedFrom && this.marchedFrom === this.b && !reducedMotion() ? { k: this.scale * this.zoom, baseX: this.baseX, baseY: this.baseY } : null;
    // (WAVE-START: and after a march the page is measured now, before anything of the deploy is written to it: measured where the deploy
    //  is laid out, below, everything written since had the whole page laid out afresh in the middle of this frame)
    const seen = marchView ? this.measurePage() : undefined;
    // (Duchess the goat may join one fight in a thousand: the test page's `?duchess=1` always brings her, `duchessFight.ts`)
    diagMark('the next board built');
    // (LAST-WAVE RETRY: an army's last wave opens: the run is kept with itself as it stands, for the one more try)
    if (keepLastWave(this.run)) saveRun(this.run);
    this.b = startStage(this.run, this.duchessWish());
    // (KEEP-LEAN: a new fight: the large kept sheets it can draw are kept, the rest let go on the quiet frames before it: `texReady.ts`)
    keptFight(this.keptPredicted());
    // (MARCH-STAYS: a duel's crowd stands in the board's own layer, which the build below empties: it is put away here, not on the
    // next frame, or this frame's pose for it faulted on sprites already gone and the rest of the hand-over's frame was lost)
    if (this.duelShow.on) this.duelShow.clear();
    hideDuchessCard();
    // (QUEST-POSSIBLE: a taken quest that bars spells or ultimates holds that Auto switch off for a fight it would count for, and says why)
    const run0 = this.run;
    const holds = autoHolds(this.meta, { mode: run0.mode?.kind, army: run0.mode?.kind === 'army' ? run0.mode.army : undefined, tier: tierOfRun(run0), stage: run0.stage });
    const told = holdLines(holds).filter((l) => !holdLines(this.autoHeld).includes(l));
    this.autoHeld = holds;
    if (told.length && !this.auto) toastLines(told);
    // (an army's section may lie turned on the long map: everything is drawn and tapped through its frame)
    const section = chainOf(this.run)?.[this.run.stage - 1];
    setFrame(section ? frameOf(section, section) : undefined);
    this.settled = false;
    this.heldGone = false;
    this.endWait = 0;
    this.lossScened = false;
    this.heartsBurned = 0;
    this.passing = null;
    $('result').classList.remove('passing', 'leaving');
    // (CLOSE-SCREENS: the last fight's card is closed; the new fight's comes up when it ends)
    this.closeResult();
    this.resultDone = false;
    this.placeSquad();
    this.acc = 0;
    this.chosen = null;
    this.spell = null;
    this.buildSpells();
    this.goat.newFight();
    // (a fight she fights in: she is on the board, not at the page's edge)
    if (onTheField(this.b)) this.goat.stayAway();
    // (the speed picked stays on from wave to wave)
    this.setSpeed(this.speed);
    this.fx.clear();
    diagTimed('the board laid', () => this.boardView.build(this.b.board, { boss: !!waveArmyOf(this.run) && isBossRun(this.run) }, section?.rot ?? 0));
    diagTimed('the field\'s life', () => this.life.build(this.b.board, weatherOf(this.b.board)));
    this.syncChain();
    setBackdrop(this.b.board.area);
    this.weather.resize(this.app.screen.width, this.app.screen.height);
    // (LIVING-FIELDS: a clear day's own motes drift over every battlefield, not only an army's road: `ambientOf`)
    this.weather.set(weatherOf(this.b.board), this.b.board.area, this.boardView.litSpots(), true);
    showTwistBanner(this.run.buff?.twist);
    this.showTheme();
    diagTimed('the fighters made', () => this.syncSprites(true));
    // (a new wave's deploy: the camera frames the board afresh, whatever the player did with it last wave; it starts at the usual view and
    // eases in on the placement rows, DEPLOY-ZOOM)
    this.manualCam = false;
    this.zoom = this.tzoom = 1;
    diagTimed('the page laid out', () => this.layout(seen));
    // (MARCH-STAYS: the deploy's layout cut the camera to its own framing in one frame (the bench and the Fight button take the lower
    // page, the board is fitted afresh): after a march the camera starts instead from the very picture that was on the screen, and
    // the deploy's own eases carry it to the placement rows. No work is added: three numbers. Reduced motion keeps the cut)
    if (marchView && this.b.phase === 'deploy') {
      const v = sameView(marchView, this.scale, this.safe);
      this.zoom = v.zoom;
      this.cx = v.cx;
      this.cy = v.cy;
      this.place();
    }
    this.revealDestination();
    this.openingDeploy = !!marchView;
    try {
      diagTimed('the page refreshed (bench, portraits)', () => this.refresh());
    } finally {
      this.openingDeploy = false;
    }
    // (a fight's cinematics come before the boss's own card: an army's first march, Mythic opened, the daily's boss ...)
    const due = this.setupMoments().filter((m) => this.scenesOn() && dueScene(this.meta, m));
    if (due.length) void Promise.all(due.map((m) => this.queueScene(m))).then(() => this.startIntro(true));
    else {
      if (this.setsOut) this.marchFilm();
      this.startIntro();
    }
    this.setsOut = false;
    this.queueTaunts();
    this.queueDuel();
  }

  /** The Nemesis War, phase 4: a challenge on this wave (`duel.ts`): its cut-in queued with the taunts, in the place of the same nemesis's own (CALLOUT-ONCE: a foe calls out once a wave), its card when the screen is free.
   *  None under auto-replay. A card still up from a wave before is put away without answering it. */
  private queueDuel(): void {
    this.duelWait = null;
    const card = this.duelCard;
    this.duelCard = null;
    card?.close();
    document.body.classList.toggle('inDuel', !!this.b.duel);
    if (this.auto || this.b.phase !== 'deploy' || this.b.duel) return;
    const o = duelOffer(this.run);
    const s = o && offerSnap(this.run, o);
    if (!o || !s) return;
    this.duelWait = o;
    this.taunts.add([duelTaunt(o, s, this.run.seed)], settings().nemesisCut);
  }

  /** The challenge's card (`duelView.ts`), once its cut-in has played. */
  private openDuel(): void {
    const o = this.duelWait;
    const s = o && offerSnap(this.run, o);
    if (!o || !s || this.duelCard) return;
    this.taunts.clear();
    this.duelCard = openDuelCard(o, s, contenders(this.run), (id) => this.answerDuel(o, id));
  }

  /** The player's answer: a champion (Accept: the duel's fight begins at once) or none (Refuse: the wave as usual, the nemesis Mocking). */
  private answerDuel(o: DuelOffer, heroId: number | null): void {
    if (this.duelWait !== o || this.b.phase !== 'deploy') return;
    this.duelWait = null;
    this.duelCard = null;
    const s = offerSnap(this.run, o);
    if (heroId === null) {
      refuseDuel(this.run, o);
      saveRun(this.run);
      if (s) toastLines([`${s.name} is Mocking: +5% attack for the rest of the run`]);
      // (the wave's fight is made again with the nemesis Mocking, the squad put back where it stood)
      diagMark('the next board built');
    this.b = startStage(this.run, this.duchessWish());
    // (KEEP-LEAN: a new fight: the large kept sheets it can draw are kept, the rest let go on the quiet frames before it: `texReady.ts`)
    keptFight(this.keptPredicted());
      this.placeSquad();
      const section = chainOf(this.run)?.[this.run.stage - 1];
      this.boardView.build(this.b.board, { boss: !!waveArmyOf(this.run) && isBossRun(this.run) }, section?.rot ?? 0);
    this.life.build(this.b.board, weatherOf(this.b.board));
      this.syncChain();
      this.syncSprites(true);
      this.layout();
      this.refresh();
      return;
    }
    const h = heroOf(this.run, heroId);
    if (!h) return;
    acceptDuel(this.run, o, heroId);
    saveRun(this.run);
    // (DUEL-SHOW: the rest of the party as placed and the rest of the wave watch from outside the ring)
    const before = this.b.units.slice();
    // (the duel's own fight: the wave's board with the two in its middle ring, `startDuel`)
    // (HALL-OF-HEROES: the champion fights without the Hall, `withoutHall`)
    this.b = startDuel(this.run, o, heroId, withoutHall(this.meta, this.boostFor(h)));
    const section = chainOf(this.run)?.[this.run.stage - 1];
    this.boardView.build(this.b.board, { boss: !!waveArmyOf(this.run) && isBossRun(this.run) }, section?.rot ?? 0);
    this.life.build(this.b.board, weatherOf(this.b.board));
    this.boardView.ring(this.b.duel!);
    document.body.classList.add('inDuel');
    this.syncChain();
    this.syncSprites(true);
    this.layout();
    this.refresh();
    this.begin();
    this.duelShow.start(this.b, before);
  }

  /** A duel lost or run out of time (`duel.ts`): the War reads it (the nemesis's deed, its escape), the run takes its outcome (the champion
   *  at half, the nemesis a Might stronger, or gone from the wave), and the wave's own fight is set up. A duel won is settled as the wave. */
  private endDuel(): void {
    const b = this.b;
    const note = noteWar(this.meta, this.run, b, this.nemTally, false, this.run.stage, todayKey());
    settleDuelRun(this.run, b);
    saveMeta(this.meta);
    saveRun(this.run);
    toastLines(note.council ?? []);
    this.newBattle();
  }

  /** The Nemesis War, phase 3: the cut-ins of the nemeses this wave brings that the run has not met yet (none under auto-replay). */
  private queueTaunts(): void {
    this.taunts.clear();
    // (OWNER-LIST B: no nemesis stands in a wave while the War is off, `NEMESIS`)
    const rn = NEMESIS.on ? this.run.nemesis : undefined;
    if (rn?.members.some((x) => x.trophies?.length)) warmGearTextures();
    if (!rn || this.auto || this.b.phase !== 'deploy') return;
    const shown = this.taunted.get(this.run.seed) ?? new Set<number>();
    this.taunted.set(this.run.seed, shown);
    const field = [...new Set([...this.run.roster.map((h) => h.kind), ...this.b.units.filter((u) => u.side === 'hero' && u.owner === undefined).map((u) => u.def)])];
    const snaps = wavesTaunts(rn, this.run.stage, shown);
    this.taunts.onOpen = (t) => void shown.add(t.id);
    // (a first meeting, once played, is kept on the nemesis: later ones follow the setting)
    this.taunts.onShown = (t) => {
      if (!t.first || !this.meta.war) return;
      markTaunted(this.meta.war, t.id);
      saveMeta(this.meta);
    };
    this.taunts.add(snaps.map((s) => tauntFor(s, field, this.run.seed)), settings().nemesisCut);
  }

  /** The squad onto the deploy rows, each where it stood last when it still can. */
  private placeSquad(): void {
    for (const [id, at] of this.squadOnto(this.b))
      if (at) this.placed.set(String(id), at);
      else setSquad(this.run, id, false);
  }

  /** Set the squad down on `b`'s deploy rows (`squadTiles`, `marchStayRules.ts`): the tile each took, null for one with nowhere. */
  private squadOnto(b: Battle): Map<number, [number, number] | null> {
    const ids = this.run.squad.filter((id) => heroOf(this.run, id));
    // (a spot from the last fight may be a boulder or a foe's now: a floor's twist can change the deploy rows)
    // (a mirror's clone standing in for its original takes the original's spot: ONE-OF-EACH)
    const wish = (id: number) => {
      const h = heroOf(this.run, id)!;
      return this.placed.get(String(id)) ?? (h.standsFor !== undefined ? this.placed.get(String(h.standsFor)) : undefined);
    };
    return squadTiles(
      ids,
      wish,
      (id, at) => canPlace(b, heroOf(this.run, id)!.kind, at[0], at[1], id),
      () => this.freeTile(b),
      (id, at) => !!place(b, heroOf(this.run, id)!.kind, at[0], at[1], id, this.boostFor(heroOf(this.run, id)!)),
    );
  }

  /** An event's card has closed over a deploy (MID-EVENTS): when its choice changed the next fight (a boon, a curse on the foes, a twist), the fight
   *  is made again with it and the squad put back, so the choice counts in this fight (the deploy was made before the card opened). The camera,
   *  the intro and the cinematics are left alone. */
  private afterEvent(buffWas: string, rebuild = false): void {
    // (GUEST-HERO: a guest bought at the cart steps onto the board at once, beside the five)
    if (this.b.phase === 'deploy' && this.run.squad.some((id) => !this.b.units.some((u) => u.side === 'hero' && u.tag === id))) {
      this.placeSquad();
      this.syncSprites();
    }
    if ((!rebuild && JSON.stringify(this.run.buff ?? null) === buffWas) || this.b.phase !== 'deploy') return;
    diagMark('the next board built');
    this.b = startStage(this.run, this.duchessWish());
    // (KEEP-LEAN: a new fight: the large kept sheets it can draw are kept, the rest let go on the quiet frames before it: `texReady.ts`)
    keptFight(this.keptPredicted());
    this.placeSquad();
    const section = chainOf(this.run)?.[this.run.stage - 1];
    this.boardView.build(this.b.board, { boss: !!waveArmyOf(this.run) && isBossRun(this.run) }, section?.rot ?? 0);
    this.life.build(this.b.board, weatherOf(this.b.board));
    this.syncChain();
    showTwistBanner(this.run.buff?.twist);
    this.syncSprites(true);
    this.layout();
  }

  /** Whether this page's fights may bring Duchess: rolled on the seed, or always (never) on the test page's `?duchess=1` (`?duchess=0`). */
  private duchessWish(): DuchessWish {
    const q = new URLSearchParams(toolsOn() ? location.search : '').get('duchess');
    return q === '1' ? 'always' : q === '0' ? 'never' : 'roll';
  }

  /** The moments that bring a cinematic as this fight is set up, in the order they play. */
  private setupMoments(): Moment[] {
    const run = this.run;
    const out: Moment[] = [];
    const mode = run.mode?.kind;
    // (an army's first march on the keep, CINE-001: on its first wave, once a save; an army already cleared before this scene existed is not introduced)
    if (run.mode?.kind === 'army' && run.stage === 1 && !seenScene(this.meta, `clear:${run.mode.army}`)) out.push({ kind: 'armyIntro', army: run.mode.army });
    if (mode === 'army' && tierOfRun(run) >= TIERS.length - 1) out.push({ kind: 'mythic' });
    if (mode === 'daily' && isBossRun(run)) out.push({ kind: 'dailyBoss' });
    return out;
  }

  /** Whether cinematics play now: not in an auto-replay, and not switched off (the Settings switch, once it exists). */
  private scenesOn(): boolean {
    return !this.auto && settings().cinematics;
  }

  /** How many cinematics are queued or playing: the fight is held for them (the renderer waits; the simulation is not touched, so it plays out the same). */
  private sceneHold = 0;
  private sceneChain: Promise<void> = Promise.resolve();

  /** Queue the cinematic due at a moment, if there is one: they play one after another, and the returned promise is done when this one is. */
  private queueScene(moment: Moment, party?: readonly string[]): Promise<void> {
    const players = party ? { ...this.players(), party: [...party] } : undefined;
    const id = dueScene(this.meta, moment);
    if (!id || this.auto) return this.sceneChain;
    // (UNLOCK-ONCE: with cinematics off, a film that opened something still has its end card, alone: it is the one thing that tells it)
    if (!this.scenesOn() && !SCENES[id]?.reveal) return this.sceneChain;
    this.sceneHold++;
    this.sceneChain = this.sceneChain
      .then(() => this.playDue(moment, players))
      .catch(() => undefined)
      .then(() => void this.sceneHold--);
    return this.sceneChain;
  }

  /** Duchess has wandered on to the field: the first time, her cinematic, then her card. */
  private greetDuchess(): void {
    void this.queueScene({ kind: 'duchessJoins' }).then(() => showDuchessCard(() => $('panel').getBoundingClientRect().top));
  }

  /** A set's Last Oath goes off: its fuller cut-in the first time, a short one after, with the five who cast it. */
  playComboMega(setId: string): Promise<void> {
    const set = comboById(setId);
    if (!set) return this.sceneChain;
    hideQuip();
    const first = dueScene(this.meta, { kind: 'combo', set: setId });
    return this.queueScene(first ? { kind: 'combo', set: setId } : { kind: 'comboCut', set: setId }, set.heroes);
  }

  /** DUCHESS-EIDOLON: where she stands on the page to be beside a fighter (its feet, a step to the right), or null when it is not on the board. */
  private besideOf(id: number, off = 24): { x: number; y: number } | null {
    const s = this.sprites.get(id);
    if (!s) return null;
    const k = this.world.scale.x;
    const feet = this.world.x + s.x * k;
    const y = this.world.y + s.y * k + 5;
    // (kept whole on the screen beside one who is on it; off the screen with one the camera has left)
    const seen = feet > 0 && feet < innerWidth;
    return { x: seen ? Math.max(20, Math.min(innerWidth - 20, feet + off)) : feet + off, y };
  }

  /** Tapped in a fight, once: she goes to the hero worst hurt, and a tenth of its health is mended as she reaches it. False when nobody is hurt. */
  private goatMends(): boolean {
    const hurt = this.b?.phase === 'fight' ? worstHurt(this.b) : undefined;
    if (!hurt) return false;
    const b = this.b;
    this.goat.goTo({ kind: 'mend', at: () => this.besideOf(hurt.id), walkMs: 1100, stayMs: 1600, arrive: () => void (this.b === b && goatMend(b, hurt.id)) });
    this.meta.duchessLucky = true;
    saveMeta(this.meta);
    return true;
  }

  /** A hero has fallen for good: she walks out and stands beside it until the fight ends. Looks only; not where she is on the field herself. */
  private goatVigil(): void {
    const b = this.b;
    if (!SEVENTH.on || this.goat.out || onTheField(b) || this.eid.playing) return;
    const down = fallenForGood(b);
    if (down) this.goat.goTo({ kind: 'vigil', at: () => this.besideOf(down.id, 34), walkMs: 2600, stayMs: Infinity, over: () => down.alive });
  }

  /** Tactical Lucky Bleat effect triggered once per battle when Duchess is tapped during combat. */
  private handleDuchessLuckyBleat(effect: LuckyBleatEffect): void {
    if (!this.b || this.b.phase !== 'fight') return;
    this.meta.duchessLucky = true;
    saveMeta(this.meta);
    if (effect.kind === 'startle') {
      const target = bleatStartle(this.b, effect.durationMs);
      if (!target) return;
      const sb = this.spriteBox(target.id);
      const anchor: Anchor = sb ? { x: sb.x + sb.w / 2, y: sb.y } : { x: 48, y: 320 };
      showQuip(anchor, effect.text, { who: UNITS[target.def]?.name ?? 'Foe', hold: 2000 });
    } else if (effect.kind === 'cabbage') {
      const b = this.b;
      const tile = bleatCabbage(b, effect.healPercent);
      this.fx.cabbage(b, tile[0], tile[1]);
      const panel = document.getElementById('panel');
      const r = panel?.getBoundingClientRect();
      const anchor: Anchor = r ? { x: 32, y: r.top - 20 } : { x: 32, y: 320 };
      showQuip(anchor, 'Duchess kicks a cabbage onto the field: the first to reach it heals 10%', { goat: true, hold: 2200 });
    }
  }

  /** The heroes that play a cinematic: the party. */
  private players(): { party: string[] } {
    return { party: this.meta.party };
  }

  /** The cinematic due at a moment, if the save has not seen it: marked seen as it begins (a closed page does not bring it back), then played. */
  private async playDue(moment: Moment, players = this.players()): Promise<void> {
    const id = dueScene(this.meta, moment);
    if (!id) return;
    // (with the Cinematics setting off it is still marked seen, so the Scenes list can play it; it just does not start by itself)
    markSeen(this.meta, id);
    saveMeta(this.meta);
    // (FILM-WIRE-2, ARMY-BROKEN-FILMS: an army's first clear plays its film in place of its old scene, when the film is in, whatever the
    // Cinematics setting says (it governs the painted scenes); the scene's reveal brings it here with the setting off too)
    const broken = storyFilmsOn(!!this.auto) ? armyBrokenFilm(id) : undefined;
    if (broken) await playStory(broken);
    else if (settings().cinematics) await this.scenes.play(this.filmFor(id), players);
    // (REVEAL: a film that revealed something ends on its card, played through or skipped; with cinematics off the card comes alone,
    // UNLOCK-ONCE: it is the only thing that tells the player)
    await this.endCard(id);
  }

  /** The end cards shown this session, by key (REVEAL): an unlock whose film's card was shown is not told again. */
  private revealed = new Set<string>();

  /** UNLOCK-ONCE (`sim/unlockTell.ts`): tell an unlock whose film did not play (seen already, or the unlock came another way) with the
   *  film's own end card, unless this session has shown it. Resolves `true` when the player took the card's button. */
  private async tellUnlock(r: Reveal, mayGo = true): Promise<boolean> {
    if (!tellsByCard(unlockOfReveal(r))) return false;
    const card = revealCard(r, this.meta);
    if (!card || this.revealed.has(card.key)) return false;
    // (UX-FIXES: an unlock card never lands over a wave result in the middle of a run: it waits for the home screen and shows then)
    if (!this.home.isOpen && $('home').hidden && !this.run.over && !this.run.cleared) {
      this.heldReveals.push([r, mayGo]);
      return false;
    }
    this.revealed.add(card.key);
    const to = card.go?.to;
    const go = mayGo && to && this.home.isOpen ? () => this.revealGo(to) : undefined;
    return showEndCard(card, go);
  }

  /** ROAD-BOONS: a road mid-boss's pick of three Boons (`roadBoons.ts`), once the result card and every other card are gone (never over
   *  another card); a Boon taken is on the next board at once (its stage set up again, as an event's buff is). */
  private offerBoonsWhenClear(): void {
    const go = (): void => {
      if (!this.run.boons?.length) return;
      // (FIX-RUNS: only ever over a deploy: a fight begun while another card was still up used to get the pick in its middle; the offer
      // stays on the run and the next deploy looks for it again, `boonPickNow`)
      const now = boonPickNow({ phase: this.b.phase, campUp: this.homeUp || !$('home').hidden, resultUp: !$('result').hidden, cardUp: this.cardUp() });
      if (now === 'later') return;
      if (now === 'wait') return void setTimeout(go, 300);
      const buffWas = JSON.stringify(this.run.buff ?? null);
      openBoonPick(this.run, this.meta, (took) => {
        saveRun(this.run);
        saveMeta(this.meta);
        if (took) this.afterEvent(buffWas, true);
        this.refresh();
      });
    };
    go();
  }

  /** UX-FIXES: a road event's card waits until the wave result card is gone, so two cards never fight for focus. */
  private openEventWhenClear(open: () => void): void {
    // (FIX-SPEED 2: any hero an event's card offers (a guest, a hire) is fetched ahead of the queue as the card is raised)
    const offered = new Set<string>();
    JSON.stringify(this.run.event ?? null, (_, v) => (typeof v === 'string' && ALL_HEROES.includes(v) ? (offered.add(v), v) : v));
    if (offered.size) loadBehind([...offered].flatMap((k) => heroSheets(k, this.stepOf(k))), true);
    const go = () => ($('result').hidden && !document.querySelector('.rvCard, .unlock') ? open() : setTimeout(go, 300));
    go();
  }

  /** Unlock cards held back while a run was going (UX-FIXES): told, one at a time, once the home screen is open. */
  private heldReveals: [Reveal, boolean][] = [];
  private flushReveals(): void {
    const held = this.heldReveals.splice(0);
    void held.reduce((p, [r, go]) => p.then(() => this.tellUnlock(r, go).then(() => undefined)), Promise.resolve());
  }

  /** A film's end card, if it revealed something (REVEAL, `sim/sceneReveal.ts`): its button goes there only from the home screen (never
   *  out of a fight or its result, nor out of the Scenes list's replay, `mayGo` false); elsewhere it says where, with Continue. */
  private async endCard(id: string, mayGo = true): Promise<void> {
    const card = revealOf(id, this.meta);
    if (!card || !tellsByCard(unlockOfReveal(SCENES[id].reveal!))) return;
    this.revealed.add(card.key);
    // (FIRST-HOUR-4: the army a clear opens is a line on the clear's own result card, under the film: no card between them)
    if (SCENES[id].reveal!.kind === 'nextArmy' && !this.auto && !this.homeUp && this.armyDone()) return;
    const to = card.go?.to;
    const go = mayGo && to && this.home.isOpen ? () => this.revealGo(to) : undefined;
    await showEndCard(card, go);
  }

  /** Where an end card's button goes (REVEAL). */
  private revealGo(to: RevealGo): void {
    if (to.to === 'armies') return this.home.openArmies(to.army);
    if (to.to === 'heroes') return this.home.goTo({ to: 'heroes', hero: to.hero });
    this.home.show(to.to);
  }

  /** Every cinematic's id, and the frames of one worth a screenshot (previews: `tools/cinematics/shots.mjs`). */
  sceneIds(): string[] {
    return [...SCENE_ORDER];
  }

  sceneFrames(id: string): [number, number, number][] {
    // (the frames of the scene as it is played: cut into shots by the director, CINE-001)
    const sc = SCENES[id] ?? this.filmOf(id);
    return sc ? previewFrames(direct(sc, { calm: matchMedia('(prefers-reduced-motion: reduce)').matches })) : [];
  }

  /** A scene by id as it plays: the War's end is built from the save's own ending (its warchief, its hold's land); any other is as written. */
  private filmFor(id: string): string | Scene {
    const chief = this.chiefForm;
    if (id === `form:${WARCHIEF_FORM.boss}` && chief) return warchiefForm(chief.name, chief.look, chief.area);
    const end = this.meta.war?.end;
    return id === WAR_END_SCENE ? warEndScene(end, end ? armyById(end.army)?.area : undefined) : id;
  }

  /** A film made on the spot, by a preview key (CINE-001; for the Scenes previews and the screenshots): `quest:<battle>` and
   *  `questAfter:<battle>` (its story before and after, with its first cast), `chain:<id>` (an Eidolon chain's prologue), `arrive:<boss>` (a boss's entrance). */
  private filmOf(key: string): Scene | null {
    const [kind, arg = ''] = key.split(':');
    if (kind === 'quest' || kind === 'questAfter') {
      const qb = questBattleById(arg);
      if (!qb) return null;
      const cast = qb.cast.map((x) => x.heroes[0]);
      return kind === 'quest' ? qb.before(cast) : qb.after(cast);
    }
    if (kind === 'chain') return chainById(arg)?.prologue ?? null;
    if (kind === 'arrive' && UNITS[arg]) return arrivalScene(arg, UNITS[arg].name, titleOf(arg), 'volcano');
    return null;
  }

  /** The heroes earned in play since the last result was closed: each has its reveal, once, before the game goes on. */
  private earned: string[] = [];
  private async revealEarned(): Promise<void> {
    for (const kind of this.earned.splice(0)) {
      await this.playDue({ kind: 'earned', hero: kind });
      // (then its first-time reveal, as every hero has the first time it is seen)
      await queueReveal(this.meta, kind);
    }
    // (KEPT-RELICS: a Unique's feat done (Karnok beaten, the Undead Legion on Legendary, all nine armies), and every relic won or ranked up
    // since (a chest's shards, a first clear's): each plays its reveal, once)
    if (KEPT_RELICS.on) {
      settleKept(this.meta);
      if (unseen(this.meta).length) {
        await revealRelics(this.meta);
        saveMeta(this.meta);
      }
    }
  }

  /** CASTLE-GATES: the king's seal shows while the fight (or its deploy) carries relics. (RELIC-PULSE: a relic acting shows nothing on
   *  the board, only the seal's pulse and count: `relicSeal.ts`.) */
  private showSeal(b: Battle): void {
    const carries = !!b.keptRelics && (b.phase === 'deploy' || b.phase === 'fight') && !this.homeUp;
    this.seal.show(b, carries);
  }

  /** LIVING-FIELDS: lay the land's traps and hazards or not, whatever the set's switch says (`sim/fieldTraps.ts`; for previews and the
   *  screenshots: `__game.fieldHazards(true)`, then start a run). Nothing in the game calls it. */
  fieldHazards(on: boolean): void {
    FIELD_HAZARDS.on = on;
  }

  /** LAND-IDENTITY: lay a land's own terrain thicker or not, whatever its switch says (`sim/landTerrain.ts`: the mire floods; for
   *  previews and the screenshots: `__game.landTerrain(true)`, then start a run). Nothing in the game calls it. */
  landTerrain(on: boolean): void {
    LAND_TERRAIN.on = on;
  }

  /** Show a weather on this board whatever the fight rolled (for previews and the screenshots: `__game.previewWeather('rain')`). */
  previewWeather(w: Weather): void {
    this.weather.set(w, this.b.board.area, this.boardView.litSpots());
  }

  /** Play a cinematic by id (the Scenes list, and previews: `__game.playScene('opening')`). */
  playScene(id: string): Promise<unknown> {
    // (a Last Oath is played by its set's five, however it is started)
    const mo = SCENES[id]?.moment;
    const five = mo && (mo.kind === 'combo' || mo.kind === 'comboCut') ? comboById(mo.set)?.heroes : undefined;
    // (FILM-WIRE-2: an army's first-clear scene replays as its film, when the film is in; then its end card, as at the moment)
    const broken = armyBrokenFilm(id);
    if (broken) return playFilm(broken).then(async (e) => (await this.endCard(id, false), e));
    const film = SCENES[id] ? id : this.filmOf(id);
    if (!film) return Promise.resolve('skipped');
    return this.scenes.play(typeof film === 'string' ? this.filmFor(film) : film, five ? { ...this.players(), party: [...five] } : this.players()).then(async (e) => {
      // (REVEAL: a replay ends on its card too, with Continue only)
      if (SCENES[id]) await this.endCard(id, false);
      return e;
    });
  }

  /** The long map behind this wave's section (an army run's; any other run has none). Finished waves are baked, with no animation: this is also how a run resumed from a save comes up. */
  private syncChain(): void {
    const c = chainOf(this.run);
    if (c && this.run.stage <= c.length) this.chain.sync(c, this.run.stage - 1);
    else this.chain.clear();
  }

  /** A wave of an army is won: the next section's columns fall onto the edge of this one, and the heroes still standing walk across into their formation, while the recap is up. */
  private startWalk(wave: number): void {
    const c = chainOf(this.run);
    if (!c || wave >= c.length || this.run.stage !== wave + 1) return;
    const next = c[wave];
    // (MARCH-STAYS: the fallen of the squad march too: they are back for the next wave, and rise where they fell to walk in with the
    // party, where they used to lie on the old section and appear at the deploy: `marches`)
    const heroes = this.b.units.filter((u) => marches({ side: u.side, summon: !!UNITS[u.def].summon, tag: u.tag }, this.run.squad));
    // (and after a duel the rest of the party, who watched from beside the ring and are not in the duel's battle: they walk on with
    // the champion from where they stood)
    if (this.b.duel && this.duelShow.battle === this.b) heroes.push(...this.duelShow.marchOff().filter((w) => marches({ side: w.side, summon: false, tag: w.tag }, this.run.squad) && !heroes.some((h) => h.tag === w.tag)));
    // (the whole squad's formation moves over, so the fallen keep their places for the next fight)
    const spots = this.run.squad.flatMap((id) => {
      const at = this.placed.get(String(id));
      return at ? [{ id: String(id), u: at[0], v: at[1] }] : [];
    });
    const goals = transferFormation(next.board, spots);
    for (const [id, at] of goals) this.placed.set(id, at);
    // (MARCH-STAYS: the next fight rehearsed, with the squad set down on it as the deploy will set it: the fight's own board has
    // traps, a flood and foes the section's plain board has not, and a hero whose tile one of them took stood there and then jumped
    // to a free tile at the hand-over. Each walks to the tile it will really take. Nothing of the run is changed by the rehearsal)
    let rehearsal: Battle | null = null;
    try {
      rehearsal = startStage(this.run, 'never');
      for (const [id, at] of this.squadOnto(rehearsal))
        if (at) {
          this.placed.set(String(id), at);
          goals.set(String(id), at);
        }
    } catch (err) {
      console.error('a fault in the next fight\'s rehearsal; the march goes to the section\'s own tiles', err);
    }
    const walkers = heroes.flatMap((unit) => {
      const goal = goals.get(String(unit.tag));
      return goal ? [{ unit, goal, risen: !unit.alive }] : [];
    });
    this.walking = new Set(walkers.map((w) => w.unit.id));
    this.marchedFrom = this.b;
    // (the finished fight's fallen are still drawn, where the old section lies against the new one)
    setFrame(frameOf(c[wave - 1], next));
    // (and the camera stays on the same ground, which has moved in the world against the new section)
    const lie = against(c[wave - 1], next);
    const [dx, dy] = rawAt(lie.u, lie.v, 0);
    this.cx += dx;
    this.cy += dy;
    this.tx += dx;
    this.ty += dy;
    this.held = null;
    this.bbox = { x0: this.bbox.x0 + dx, x1: this.bbox.x1 + dx, y0: this.bbox.y0 + dy, y1: this.bbox.y1 + dy };
    diagMark('the march begun');
    document.body.dataset.move = '1';
    this.chain.begin(c, wave - 1, walkers, () => {
      delete document.body.dataset.move;
      this.revealDestination(next);
    });
    // (MARCH-STUTTER: the next fight's own board (the rehearsal's: its traps, its flood, its foes' ground) painted ahead through the march
    // and the stand, a few columns a frame, so the deploy's build finds them painted and on the graphics card: the section's board the
    // march builds lacks them, and they were painted and handed over in the deploy's first frame)
    // (MARCH-STUTTER 2: and its tiles made ahead too, a slice a frame once the section walked off is drawn: the deploy takes them for its
    // board when the fight's own is the same (`BoardView.prebuild`, `takePrebuilt`); the fight itself is made afresh as it always was)
    if (rehearsal) {
      const look = { boss: !!waveArmyOf(this.run) && isBossRun(this.run) };
      this.boardView.prewarm(rehearsal.board, look, next.rot);
      this.boardView.prebuild(rehearsal.board, look, next.rot);
      // (and the next wave's foes' sheets (a boss's among them, drawn for the first time in the deploy's first frame) kept ready, so they go
      // to the graphics card on the stand's still frames; the deploy's own fighters take them over: `syncSprites`)
      const foes = rehearsal.units.filter((u) => u.side === 'foe' && UNITS[u.def]).map((u) => formOf(UNITS[u.def], 1));
      keepGroup('next', boardSources(fighterSheets(foes, rearView, hasSheet)));
    }
    this.survey = false;
  }

  /** MARCH-STAYS: the finished fight the party marched away from (null with no march since the last fighters were made). While the
   *  battle on the page is still this one, the marchers stay on the stage and the host on show is the section they marched to. */
  private marchedFrom: Battle | null = null;

  /** Whether the camera is standing back to see the whole map. */
  private survey = false;

  /** Stand the camera back to see the whole road so far (or come back to the wave). */
  overview(on = true): void {
    this.survey = on;
    if (!on) this.focus();
  }

  /** BOSS-ENTRANCE (`bossEntranceRules.ts`): a boss's wave brings its entrance, once the march has handed over and the screen is quiet:
   *  the full one (the walk out of the far rim, the flex, the shake, the title card) the first time a save meets the boss, the short one
   *  (the card and a shake) after, as Settings' "Boss entrances" says; the boss of a run's last wave walks in with the full one every time
   *  (OWNER-LIST A). An army's story film for its first boss still plays first, and the
   *  short version follows it. None under auto-replay. Looks only: the battle is never touched, and the deploy waits under it. */
  private startIntro(sceneJustPlayed = false): void {
    const key = `${this.run.seed}:${this.run.stage}`;
    // (THE FALL: only the one who raised them walks in)
    if (this.fall && this.run.stage < FALL_WAVES) return;
    // (a boss gets the entrance)
    // (OWNER-LIST A: the boss of the run's last wave, whatever its kind (a pack's alpha, a bone captain), walks in every time)
    const finalDef = finalBossOf(waveArmyOf(this.run)?.waves, this.run.stage);
    const boss =
      (finalDef ? this.b.units.find((u) => u.side === 'foe' && u.def === finalDef) : undefined) ??
      this.b.units.find((u) => u.side === 'foe' && isBoss(u.def));
    if (!boss || this.introduced.has(key) || this.auto) return;
    this.introduced.add(key);
    // (QUEST-BATTLES: a quest battle's boss is a name and title of its own, on a boss's look)
    const qb = questBattleOfRun(this.run);
    const named = qb?.boss && boss.def === questBossOf(qb) ? qb.boss : undefined;
    const card0 = named ? `quest:${qb!.id}` : cardKey(boss.def);
    const firstCard = cardDue(this.meta, card0);
    markCard(this.meta, card0);
    if (firstCard) this.goat.react('boss');
    // (CINE-1110: an army's first boss, met for the first time, has its own film first; the short entrance follows it)
    const firstOf = !named ? firstBossArmy(boss.def) : undefined;
    const firstMoment: Moment | undefined = firstOf ? { kind: 'armyBoss', army: firstOf } : undefined;
    if (firstMoment && dueScene(this.meta, firstMoment)) {
      if (!sceneJustPlayed && this.scenesOn()) {
        saveMeta(this.meta);
        void this.queueScene(firstMoment);
        return;
      }
      markSeen(this.meta, `boss:${firstOf}`);
    }
    const ek = entranceKey({ def: boss.def, quest: named ? qb!.id : undefined, nemesis: boss.nem?.id });
    // (FILM-WIRE-2, WARLORD-FILMS: an army's warlord met for the first time has his film first, with entrances not off (not in Auto);
    // marked as it starts, so a skip or a closed page does not bring it back. The short entrance follows it; with reduced motion its card
    // offers it, and the full entrance follows)
    const wf =
      !sceneJustPlayed && storyFilmsOn(!!this.auto) && settings().bossEntrance !== 'off'
        ? warlordFilm({ def: boss.def, named: !!named, nemesis: !!boss.nem, met: hasMet(this.meta.entrances, ek) }, this.meta)
        : undefined;
    if (wf) {
      markFilm(this.meta, wf.name);
      saveMeta(this.meta);
      const b = this.b;
      this.sceneHold++;
      this.sceneChain = this.sceneChain
        .then(() => playStory(wf))
        .catch(() => 'none' as const)
        .then((how) => {
          this.sceneHold--;
          if (this.b !== b || b.phase !== 'deploy') return;
          this.introduced.delete(key);
          this.startIntro(how === 'played');
        });
      return;
    }
    const mode = entranceMode(settings().bossEntrance, hasMet(this.meta.entrances, ek), sceneJustPlayed, !!finalDef && boss.def === finalDef);
    if (mode === 'none') {
      saveMeta(this.meta);
      // (entrances off: with cinematics on, the film villain's entrance of before (CINE-001))
      if (!sceneJustPlayed && this.scenesOn() && firstCard) {
        const film = arrivalScene(boss.def, named ? named.name : UNITS[boss.def].name, named ? named.title : titleOf(boss.def), this.b.board.area);
        this.sceneHold++;
        this.sceneChain = this.sceneChain.then(() => this.scenes.play(film, this.players())).catch(() => undefined).then(() => void this.sceneHold--);
      }
      return;
    }
    this.meta.entrances = withMet(this.meta.entrances, ek);
    saveMeta(this.meta);
    const def = UNITS[boss.def];
    const words = bossWords(boss.def);
    // (DEPTH-BUILD: the boss's weakness, once learnt in full or read with the Library's Archive; a Scouted march knows it)
    const scouted = this.run.orders?.mod === 'scouted';
    const known = WEAKNESS[boss.def] ? knownClues(boss.def, scouted ? { clues: 3, marks: [] } : this.meta.weak?.[boss.def], roomOpen(this.run.castle, 'archive')) : null;
    const card: EntranceCard = {
      name: boss.nem ? boss.nem.name : named ? named.name : def.name,
      epithet: named ? named.title : words?.epithet ?? titleOf(boss.def),
      // (DUCHESS-EIDOLON: the Unmourned has one question, and has asked it)
      quote: qb?.id === 'oldRoad' ? '' : words?.quote ?? '',
      eyebrow: boss.nem ? `Nemesis ${boss.nem.rank}` : qb && trialOfBattle(qb.id) ? 'Eidolon trial' : named ? 'Quest battle' : 'Boss',
      ...(known?.full && known.lines[2] ? { weak: known.lines[2] } : {}),
    };
    // (BOSS-INTRO-FACES: the boss's painting, faint behind the card's words: its cine painting, else the sprite's figure)
    const info = sheetInfo(def.sheet);
    card.art = bossFigure(boss.def, 'bossIntroArt') ?? wholeFigure(def.sheet, viewW() * 0.8, viewH() * 0.3, !!info && !info.facesRight);
    const it = { t: 0, wait: 0, boss, mode, card, started: false, tl: timeline(mode), lastT: -1, geo: null, artReady: false };
    this.intro = it;
    // (the landing blow's rendered clip is asked for now, and the entrance waits for it)
    this.fx.warmBossImpact();
    // (the painting is decoded off the main thread before the entrance begins: decoded as the card is first laid, it was a long frame)
    // (and the war banner the words lie on, BOSS-ENTRANCE-BANNER)
    void Promise.all([card.art instanceof HTMLImageElement ? card.art.decode().catch(() => undefined) : undefined, warmBanner()]).then(() => void (it.artReady = true));
  }

  /** BOSS-ENTRANCE: the board's shade under the title card (the land darkens a little; the boss stands lit over it). */
  private entranceShade = darkLayer();

  /** BOSS-ENTRANCE, each frame of the page's clock: waits for the hand-over to be quiet, then plays its beats: the camera, the boss's
   *  walk and flex as a staged pose of its sprite, the dust, crack and shake at the impact, the card, the music. */
  private stepIntro(dt: number): void {
    const it = this.intro!;
    const b = this.b;
    const s = this.sprites.get(it.boss.id);
    // (FREEZE-FIX: no entrance outlives its deploy, its boss, or its deadline)
    if (b.phase !== 'deploy' || !b.units.includes(it.boss) || it.wait + it.t > ENTRANCE.LIMIT_MS) return this.endIntro();
    const reduced = reducedMotion() || !settings().shake;
    if (!it.started) {
      it.wait += Math.min(dt, 250);
      // (hidden on its tile until it walks out: it has not come yet)
      if (s && it.mode === 'full') s.stage = { x: s.x, y: s.y, z: depth(it.boss.u, it.boss.v) + 5, alpha: 0, row: 'idle', p: 0, face: -1 };
      const held = this.sceneHold > 0 || this.eid.sheetOpen || !!document.querySelector('.omVeil:not(#resultCard), #cutscene:not([hidden]), #events:not([hidden])');
      // (MARCH-STAYS, MARCH-STUTTER: only once the march has handed over and the screen is at rest, (texReady) every kept sheet, the
      // boss's among them, is on the graphics card, handed over on those still frames, and the card's painting is decoded; a long wait
      // begins it anyway)
      const settled = (quiet(this.stillFrames) && !readyPending(this.app.renderer) && it.artReady && this.fx.bossImpactReady()) || it.wait > 4000;
      if (!s || !mayBegin({ marching: this.chain.active, quiet: settled, held })) return;
      this.beginEntrance(s, reduced);
    }
    const g = it.geo!;
    const tl = it.tl;
    it.lastT = it.t;
    it.t += Math.min(dt, 100);
    if (it.t >= tl.end) return this.endIntro();
    const t = it.t;
    // (the boss: hidden, walking out of the rim, flexing, then standing on its tile)
    const k = walkAt(tl, t, reduced);
    const p = walkPoint(g.entry, g.tile, k);
    const flex = flexAt(tl, t);
    const walking = tl.mode === 'full' && !reduced && t >= tl.walkAt && k < 1;
    s!.stage = {
      x: p.x, y: p.y, z: walking ? 1e7 - 10 : depth(it.boss.u, it.boss.v) + 5, alpha: bossAlpha(tl, t, reduced),
      row: flex !== null ? 'attack2' : walking ? 'walk' : 'idle', p: flex !== null ? flex : walking ? ((t - tl.walkAt) / 900) % 1 : ((t / 1100) % 1),
      face: walking ? g.walkFace : g.flexFace,
    };
    // (the camera: on the party, panning to the far edge, following the boss, held on it)
    const cam = camAt(tl, t, { party: g.party, entry: g.entry, tile: g.tile, reduced, startZoom: g.startZoom });
    this.cx = this.tx = cam.x;
    this.cy = this.ty = cam.y;
    this.zoom = this.tzoom = cam.zoom;
    // (the impact: dust and a crack under it, a little shake, the boss track and its sting; the heroes brace)
    if (it.lastT < tl.impact && t >= tl.impact) {
      if (!reduced) this.fx.bossImpact(g.tile.x, g.tile.y);
      else this.fx.puffAt(g.tile.x, g.tile.y, 'sand', 1.4);
      play(tl.mode === 'full' ? 'sceneBoss' : 'boom');
      if (tl.mode === 'full') {
        duck(false, 'bossDrone');
        bossArrives();
      }
    }
    const jolt = shakeAt(tl, t, reduced, it.lastT);
    if (jolt) this.fx.rumble(jolt);
    this.fx.step(dt);
    // (the impact's dust and crack are a show's beat, on the show's own layer)
    this.fx.stepMoment(dt);
    this.entranceView.frame(barsAt(tl, t), cardAt(tl, t));
    // (the land darkens a little under the card; the boss stands over it)
    const dark = darkAt(tl, t);
    if (this.entranceShade.destroyed) this.entranceShade = darkLayer();
    const sh = this.entranceShade;
    if (dark > 0.002) {
      if (sh.parent !== this.boardView.root) this.boardView.root.addChild(sh);
      sh.zIndex = 1e7;
      sh.alpha = dark;
      s!.stage!.z = 1e7 + 1;
    } else if (sh.parent) sh.parent.removeChild(sh);
  }

  /** BOSS-ENTRANCE: the entrance begins: where it comes from and goes, the camera's start, the card, the drone. */
  private beginEntrance(s: UnitSprite, reduced: boolean): void {
    const it = this.intro!;
    const b = this.b;
    const boss = it.boss;
    const h = tileAt(b.board, boss.u, boss.v)?.h ?? 0;
    const [tx, ty] = at(boss.u, boss.v, h);
    const e = entryTile(boss.u, boss.v);
    const [ex, ey] = at(e.u, e.v, tileAt(b.board, boss.u, 0)?.h ?? h);
    const heroes = b.units.filter((u) => u.side === 'hero' && u.alive && u.owner === undefined).map((u) => this.sprites.get(u.id)).filter((x): x is UnitSprite => !!x);
    const party = heroes.length ? { x: heroes.reduce((n, x) => n + x.x, 0) / heroes.length, y: heroes.reduce((n, x) => n + x.y, 0) / heroes.length } : { x: this.cx, y: this.cy };
    const { lo, hi } = this.camLimits();
    const room = { w: this.safe.w, h: this.safe.h, base: this.scale, lo, hi };
    const tile = { x: tx, y: ty };
    const entry = { x: ex, y: ey };
    it.tl = timeline(it.mode === 'full' ? 'full' : 'short', panMs(party, entry, room));
    it.geo = { party, entry, tile, startZoom: this.zoom, walkFace: faceTo(entry, tile, -1), flexFace: faceTo(tile, party, -1) };
    it.started = true;
    // (FIX-RUNS: a merge made as the boss's scene comes in: its plate stood over the scene to the end)
    clearRises();
    // (a nemesis speaks with its own taunt: the one its cut-in would have shown is taken for the card, and not shown again)
    if (boss.nem) {
      const own = this.taunts.takeTaunt(boss.nem.id);
      if (own) it.card = { ...it.card, quote: own.line };
    }
    this.entranceView.open(it.card, it.mode !== 'full', reduced);
    if (it.mode === 'full') {
      duck(true, 'bossDrone');
      play('earthRumble');
    }
    s.stage = null;
  }

  /** BOSS-ENTRANCE, after the fighters have been drawn: the heroes brace (a step back on their tiles), and the wave's other foes step aside
   *  as the boss passes them. Looks only. */
  private entranceNudge(): void {
    const it = this.intro;
    if (!it?.started || !it.geo) return;
    const tl = it.tl;
    const brace = braceAt(tl, it.t);
    const k = walkAt(tl, it.t, reducedMotion());
    const at0 = walkPoint(it.geo.entry, it.geo.tile, k);
    for (const sp of this.sprites.values()) {
      const u = sp.unit;
      // (no health bars over anyone through it: a scene, not a fight)
      sp.cine = true;
      if (!u.alive || u.id === it.boss.id) continue;
      if (u.side === 'hero' && brace > 0) sp.root.y += 4 * brace;
      else if (u.side === 'foe' && tl.mode === 'full' && k < 1) sp.root.x += asideAt({ x: sp.x, y: sp.y }, at0);
    }
  }

  /** FIX-RUNS: whether a boss's scene is about to begin: the bench and the board take no finger until it does. */
  private bossComing(on: boolean): void {
    if (on === this.bossWaits) return;
    this.bossWaits = on;
    document.body.classList.toggle('bossComing', on);
  }
  private bossWaits = false;

  /** The entrance goes (its end, a tap, or its deadline): the card and bars, the shade and the drone go, the boss stands on its tile, and the
   *  camera returns to the deploy's framing. */
  private endIntro(): void {
    const it = this.intro;
    if (!it) return;
    this.intro = null;
    const s = this.sprites.get(it.boss.id);
    if (s) s.stage = null;
    for (const sp of this.sprites.values()) sp.cine = false;
    this.entranceView.close();
    if (this.entranceShade.parent && !this.entranceShade.destroyed) this.entranceShade.parent.removeChild(this.entranceShade);
    duck(false, 'bossDrone');
    // (skipped before the name landed: the boss track still comes in)
    if (it.started && it.mode === 'full' && it.lastT < it.tl.impact) bossArrives();
    this.zoom = this.tzoom = 1;
    this.focus();
  }

  /** The boss's name and health across the top, during the fight (none once it has fallen). */
  private refreshBossBar(): void {
    const bar = $('bossBar');
    // (phase 4: in a duel the bar is the nemesis's, with the seconds left)
    const duel = this.b.duel;
    const boss = duel ? this.b.units.find((u) => u.id === duel.nem) : this.b.units.find((u) => u.side === 'foe' && (u.size ?? 1) > 1);
    const show = this.b.phase === 'fight' && !!boss?.alive;
    if (bar.hidden === show) {
      bar.hidden = !show;
      // (COMBAT-HUD: the bar is placed under the spell row as it is drawn now, before the quip is set clear of it)
      if (show) {
        bar.querySelector('b')!.textContent = boss!.nem?.name ?? this.questBossName(boss!.def) ?? UNITS[boss!.def].name;
        this.placeTopHud();
        reclearQuip();
      }
    }
    if (!boss || !show) return;
    // (the Nemesis War: a boss that is a nemesis goes by its own name)
    bar.querySelector('b')!.textContent = duel ? duelBar(boss.nem?.name ?? UNITS[boss.def].name, (this.b.timeLimit ?? DUEL_MS) - this.b.t) : boss.nem?.name ?? this.questBossName(boss.def) ?? UNITS[boss.def].name;
    (bar.querySelector('span') as HTMLElement).style.width = `${(boss.hp / boss.maxHp) * 100}%`;
  }

  /** The first free standable tile on the heroes' rows, front row first. */
  private freeTile(b = this.b): [number, number] | null {
    for (let v = 0; v < b.board.d; v++)
      for (let u = 0; u < b.board.w; u++) if (isDeployTile(v, b.board.d) && standable(tileAt(b.board, u, v)) && !unitAt(b, u, v)) return [u, v];
    return null;
  }

  /** FIX-RUNS: heroes on the bench who could stand on the board now (`waitingOnBench`). */
  private benchWaiting(): number {
    if (this.b.phase !== 'deploy' || this.auto || !this.freeTile()) return 0;
    const own = this.run.squad.flatMap((id) => heroOf(this.run, id) ?? []).filter((h) => !h.guest).map((h) => h.kind);
    const benched = this.run.roster.filter((h) => !h.guest && !this.onBoard(String(h.id)) && canJoin(this.run, h.id)).map((h) => h.kind);
    return waitingOnBench(benched, own, squadLimit(this.run));
  }
  /** FIX-RUNS: Fight! tapped with a hero left on the bench and room for it: the first tap draws the eye to the bench, the next fights. True
   *  when this tap was the first. */
  private askBench(): boolean {
    const n = this.benchWaiting();
    if (!n || this.intro || this.duelWait || this.questBlock()) return false;
    if (this.benchAsked?.b === this.b && this.benchAsked.n === n) return false;
    this.benchAsked = { b: this.b, n };
    play('block');
    const line = $('benchLine');
    for (const e of [line, ...document.querySelectorAll('#bench .card:not(.placed):not(.twinOn)')]) {
      e.classList.remove('look');
      void (e as HTMLElement).offsetWidth;
      e.classList.add('look');
    }
    return true;
  }
  private benchAsked: { b: Battle; n: number } | null = null;

  private begin(): void {
    // (FIX-SPEED 2: a hero who joined since the board was built (a guest from the cart) has its sheets in before the fight begins; they
    //  were asked for as the offer was made, so this rarely waits. Back leaves the player on the deploy screen)
    if (!sheetsIn(this.runSheets())) {
      void this.ready(this.runSheets(), 'Readying the battlefield…', () => undefined).then((ok) => ok && this.begin());
      return;
    }
    // (BOSS-ENTRANCE: the fight never begins under an entrance: it goes first)
    if (this.intro) this.endIntro();
    // (THE FALL: nobody is left behind, so nobody can fight it short)
    if (this.fall) this.fallPlace();
    // (the Nemesis War, phase 4: a challenge waiting for its answer is answered first)
    if (this.duelWait && this.b.phase === 'deploy') return this.openDuel();
    // (QUEST-BATTLES: a quest battle begins only with its required cast on the board, and its rule kept)
    if (this.questBlock()) return void this.refresh();
    diagMark('a fight begun');
    // (RUNE-FLOAT-END: a drop still hanging as a fight begins was never called up to the row: it goes)
    this.runeFloat.dropAll();
    // (the party's tactic picked for this mode or army, Advance together when none: docs/notes/tactics.md)
    setTactic(this.b, pickedTactic(this.meta.tactics, this.run.mode));
    // (FORMATIONS-FIT: the shape picked is read first, so heroes set out in it stand in it)
    setFormations(this.b, autoPlaceOpen(this.meta), pickedFormation(this.meta.formations, this.run.mode));
    if (!fight(this.b)) return;
    // (STAMINA: the wave's price, taken once however often it is opened again; a run is never stopped for want of it)
    if (chargeWave(this.meta, slotOf(this.run.mode), this.run.seed, roadStageOf(this.run), Date.now())) saveMeta(this.meta);
    // (FIX-FINGERS: a fight that ended with a spell half aimed left the aim's slow pace (or, with Pause while aiming, its stop) behind:
    // the pace is stepped only while a fight is on, so the next fight opened slowed or stopped until it eased back. Each fight begins at its own pace)
    this.aimPace = 1;
    coach.event('fight');
    if (this.fall && !this.fallHelps) fallDid(this.fall.kept, 'fight');
    // (EIDOLONS: the fight may call the chosen Eidolon when the War Horn is full; a mid-boss wave's boss counts as an elite, and an Eidolon
    // in its own trial as a great being, EIDOLON-TRIAL)
    const qbNow = questBattleOfRun(this.run);
    // (phase 4: a duel has no War Horn: the king stays out of it)
    if (!this.b.duel) this.eid.arm(this.b, midBossWave(this.run, this.run.stage), (qbNow && trialOfBattle(qbNow.id)?.chain) || false, onTheField(this.b));
    // (KING-FIRST 3b: the king's tree: its ranks, Enhancements and passives, and the passives' starting mana)
    armKing(this.b, { ...kingFxOf(this.meta, settings().ruler), pass: passivesOf(this.meta, settings().ruler) });
    // (the ultimates: tapped by the player, or on their own with Auto on, or under auto-replay)
    this.setAutoOn(this.b);
    this.showAuto();
    this.hud.plain = !!this.fall;
    this.hud.build(this.b);
    this.ultm.clear();
    this.ultm.warm(this.b);
    this.evolved = new Set();
    this.endIntro();
    this.taunts.clear();
    newQuipScene();
    // (the opening threat belongs to a new fight)
    // (DUEL-SHOW: not in a duel: its crowd does the shouting)
    if (!this.b.duel) foeThreatens(this.b.units.filter((u) => u.side === 'foe' && !UNITS[u.def].summon).length, (i) => this.anchorOfFoe(i));
    this.stats = startStats(this.b.units);
    // (RUN-TALLY: a copy, so the panel reads the run before this fight however the recap changes as it ends)
    this.runBefore = JSON.parse(JSON.stringify(recapOf(this.run).heroes)) as Record<string, Partial<Tally>>;
    this.nemTally = startNemesisTally();
    this.ultsFired = [];
    // (the music: the battle's one track, the same for every wave of an army or a daily, `battleMusic.ts`)
    startFight(trackOfRun(this.run));
    startSynergies(countTraits(kindsOf(this.b.units)), this.b.combo, duoCombosOf(kindsOf(this.b.units)));
    this.chosen = null;
    this.boardView.clearMarks();
    this.refreshBossBar();
    // (the fight's opening framing; from here a drag or a pinch makes the camera the player's for a few seconds after the last touch
    // (BATTLE-POLISH). The follow eases out from the deploy's close view rather than jumping, unless motion is reduced: DEPLOY-ZOOM)
    this.manualCam = false;
    this.camTouchAt = this.camFreedAt = null;
    this.lastBlow.clear();
    this.lastUlt.clear();
    const was = { cx: this.cx, cy: this.cy, zoom: this.zoom };
    this.layout();
    if (!reducedMotion()) {
      Object.assign(this, was);
      this.clampCam();
      this.place();
    }
    this.refresh();
    reclearQuip();
    // (FIRST-HOUR-2: the cards over this fight, counted afresh)
    this.fightCards = [];
  }

  /** Where to point a speech bubble at a hero of this kind on the board: above the head of one of their sprites (page pixels), or null. */
  private anchorOfKind(kind: string): Anchor | null {
    const u = this.b.units.find((x) => x.side === 'hero' && x.def === kind && x.owner === undefined);
    const s = u && this.sprites.get(u.id);
    if (!s || !s.root.visible || this.homeUp) return null;
    const box = s.root.getBounds();
    const r = this.app.canvas.getBoundingClientRect();
    const k = r.width / this.app.screen.width;
    return { x: r.left + ((box.minX + box.maxX) / 2) * k, y: r.top + box.minY * k };
  }

  /** The heroes' lines in a fight: one casting an ultimate (now and then), one falling under a quarter of their health (once each). Not while a Last Oath is going off or its cut-in is up. */
  private sayMoments(events: BattleEvent[]): void {
    if (this.sceneHold > 0 || events.some((e) => e.kind === 'comboCast')) return;
    for (const k of ultimatesCast(this.b, events)) heroSays(k, 'ultimate', () => this.anchorOfKind(k));
    for (const u of closeCalls(this.b, events)) heroSays(u.def, 'lowHp', () => this.anchorOfKind(u.def));
  }

  /** The result's dry line under the numbers (picked from the run's seed, so a given fight always says the same thing). */
  private showJoke(won: boolean): void {
    const line = Rng.from(this.run.seed, this.run.stage, won ? 1 : 2, 0x7e3).pick(won ? RESULT_WIN : RESULT_LOSS);
    const e = $('joke');
    e.textContent = line;
    e.hidden = false;
  }

  /** Where to point a speech bubble at the `i`th living foe (by its order in the fight), or null. */
  private anchorOfFoe(i: number): Anchor | null {
    const foes = this.b.units.filter((x) => x.side === 'foe' && x.alive && !UNITS[x.def].summon);
    const u = foes[i % Math.max(1, foes.length)];
    const s = u && this.sprites.get(u.id);
    if (!s || !s.root.visible || this.homeUp) return null;
    const box = s.root.getBounds();
    const r = this.app.canvas.getBoundingClientRect();
    const k = r.width / this.app.screen.width;
    return { x: r.left + ((box.minX + box.maxX) / 2) * k, y: r.top + box.minY * k };
  }

  /** The home screen is up over the board (nothing of the board is seen, so a board not in a fight is left alone). */
  private homeUp = false;
  /** QUIET-NOTICES (`notices.ts`): spells unlocked, a building finished, a gate's first stand, owed and shown on the main menus only. */
  private notices = new Notices({
    screen: () => {
      const menus = this.homeUp && !$('home').hidden;
      return { menus, cardUp: this.cardUp(), coachUp: coach.showing };
    },
    still: (n) => {
      const news = stillNews(n, { cast: Object.values(this.meta.king?.casts ?? {}).some((c) => (c ?? 0) > 0), learnt: (id) => Object.values(this.meta.king?.trees ?? {}).some((t) => !!t?.nodes[id]) });
      // (FIX-FIRST-HOUR: and only the spells this save's kings can learn)
      return news?.kind === 'spells' ? spellsOfMine(news, this.kingSpells()) : news;
    },
    show: (n, done) => {
      // (a bubble from the camp under it goes: a card is up)
      hideQuip();
      if (n.kind === 'spells') {
        // (FIX-FIRST-HOUR: only the spells this save's kings can learn; a tier that taught none of theirs has no card)
        const mine = spellsOfMine(n, this.kingSpells());
        return mine ? showSpellTier(mine, () => this.home.openGate('spells'), done) : done();
      }
      if (n.kind === 'gate') return this.home.gateBuilt(n.feature, done);
      // (LONG-ROAD: the road has opened; "See the road" opens its page)
      // (LIVES-KEPT: a run ended with its page closed)
      if (n.kind === 'fallen') return void showFallen(n.label, done);
      // (a piece of a chain found under an auto-replay)
      if (n.kind === 'found') {
        const piece = eidolonChainOf(n.chain)?.parts[n.part]?.piece;
        return piece ? this.showPartDone({ chain: n.chain, part: n.part, piece }, done) : done();
      }
      if (n.kind === 'road') return void showRoadOpen(() => this.openRoad(), done);
      // (LONG-ROAD 3: a relic given as the camp opened (a Unique's feat, Gravesong's for an old save): its reveal, in its turn)
      if (n.kind === 'relics') return void revealRelics(this.meta).then(() => (saveMeta(this.meta), this.home.refresh()), () => undefined).finally(done);
      // (LONG-ROAD 5: the waystones a run walked straight on past, and what each paid)
      if (n.kind === 'waystones') return void showWaystones(n.pays, done);
      // (FILM-WIRE-2: the keep's film, then the Castle's map where it ends; the building's card follows as the next notice)
      if (n.kind === 'keepFilm') {
        const film = keepGrowsFilm(n.stage, n.stage - 1);
        return void playStory(film).then(() => this.home.keepFilmEnd()).finally(done);
      }
      // (FILM-WIRE-2: the ending's card for a save past all nine before it came: Watch plays the ruler's cut)
      if (n.kind === 'ending') {
        const film = endingFilm(rulerOf(settings().ruler).id);
        return void (film ? offerFilm(film) : Promise.resolve()).finally(done);
      }
      showBuilt(n.site, n.level, done);
    },
  });
  /** The spells the kings held can learn. */
  private kingSpells(): Set<string> {
    return new Set((this.meta.king?.owned ?? [settings().ruler]).flatMap((r) => schoolOf(r).spells));
  }
  /** A card, sheet, film, reveal or Settings is up over the page (the coach's own cards aside): QUIET-NOTICES' hold, and (LONG-ROAD 3) the
   *  advice tips', so nothing opens over another card. */
  private cardUp(): boolean {
    const coachSel = COACH_IDS.map((id) => `:not(#${id})`).join('');
    return !!document.querySelector(
      `.omVeil:not(#resultCard)${coachSel}, .rvCard, .unlock, .earnedArrival, .chestShow, .dsVeil, #kingMoment, #events:not([hidden]), #cutscene:not([hidden]), #party:not([hidden]), #settings:not([hidden]), #revealHost:not(:empty), #hmSheet:not([hidden]), #gacha:not([hidden])`,
    );
  }

  /** COOL-RUN: the gate that holds the board's loop to its rate (`stageRate`), and the second of frames being counted for the cool watch. */
  private gate = new FrameGate();
  private coolSec = { from: 0, frames: 0, worst: 0, last: 0 };

  /** The frames a second the board is drawn at now (`coolRules.ts`). */
  private stageRate(): number {
    // (PHONE-PACE: a scene covers the whole of it too, a fight's own while it holds the fight: two full pictures were drawn a frame through every talk)
    const scene = !(document.getElementById('cutscene')?.hidden ?? true) && (this.b.phase !== 'fight' || this.sceneHold > 0);
    const still = scene || (this.b.phase !== 'fight' && openScreens().length > 0 && !document.body.hasAttribute('data-move'));
    const behind = !!(document.getElementById('kingPick') ?? document.getElementById('starter'));
    return stageFps({ hidden: document.hidden, behind, paused: !!this.paused, still, saver: saverOn() });
  }

  /** Each second of frames drawn at the full rate goes to the cool watch (`cool.ts`): a phone held long under it runs cooler. */
  private coolCount(now: number, fps: number): void {
    const c = this.coolSec;
    const gap = c.last ? now - c.last : 0;
    c.last = now;
    if (fps !== FPS.full || this.homeUp) {
      c.from = 0;
      return;
    }
    if (!c.from) Object.assign(c, { from: now, frames: 0, worst: 0 });
    c.frames++;
    c.worst = Math.max(c.worst, gap);
    if (now - c.from < 1000) return;
    coolFrames(c.frames, c.worst);
    c.from = 0;
  }

  /** WAVE-DELAY (`loopRules.ts`): the loop as the watch sees it: when a frame last began, the frames or drawings at fault in a row,
   *  the times it was started again, whether the board was built afresh for this trouble, and when it last ran well. */
  private loop = { frameAt: performance.now(), faults: 0, restarts: 0, rebuilt: false, wellSince: 0 };
  private watchedAt = performance.now();
  private frameOk = true;
  /** A frame ran to its end: after a few seconds of that the trouble is over. */
  private loopWell(): void {
    const l = this.loop;
    if (l.faults) l.wellSince = 0;
    l.faults = 0;
    if (!l.restarts && !l.rebuilt) return;
    if (!l.wellSince) l.wellSince = l.frameAt;
    else if (l.frameAt - l.wellSince > 5000) Object.assign(l, { restarts: 0, rebuilt: false, wellSince: 0 });
  }
  /** Once a second, from a timer of its own: start a stopped loop again, build the board afresh if its drawing keeps faulting, load
   *  the page again if neither cures it. Each is written to the stops' log, with what was found. */
  private watchLoop(): void {
    const l = this.loop;
    const now = performance.now();
    // (a watch that came late itself means the whole page was held, by a board being built or a sheet decoded: the loop had no
    //  chance to turn, and has not stopped)
    const late = now - this.watchedAt > 1600;
    this.watchedAt = now;
    if (late) l.frameAt = now;
    // (the game stops its own loop under the home screen outside a fight: that one is at rest, not stopped)
    const running = !(this.homeUp && this.b.phase !== 'fight');
    const cure = loopCure({ running, hidden: document.hidden, sinceFrame: now - l.frameAt, faults: l.faults, restarts: l.restarts, rebuilt: l.rebuilt, paused: !!this.paused });
    if (cure === 'none') return;
    const b = this.b;
    const found = `phase ${b.phase}, t ${b.t}, ${l.faults} faults in a row, started again ${l.restarts} times, context ${(this.app.renderer as unknown as { gl?: WebGL2RenderingContext }).gl?.isContextLost() ? 'lost' : 'there'}`;
    if (cure === 'restart') {
      l.restarts++;
      l.frameAt = performance.now();
      diagEvent(b.phase, `the picture's loop had stopped and was started again (${found})`);
      this.app.ticker.stop();
      this.app.ticker.start();
      return;
    }
    if (cure === 'rebuild') {
      l.rebuilt = true;
      l.faults = 0;
      diagEvent(b.phase, `the drawing kept faulting: the board was built afresh, nothing kept (${found})`);
      this.guard('the board built afresh', () => {
        this.ultm.clear();
        this.eid.clear();
        this.boardView.forget();
        const section = chainOf(this.run)?.[this.run.stage - 1];
        // (MARCH-STAYS: between two waves the host on show is the section the party marched to, not the finished fight's board (the
        // run has moved on a stage): that section is what is built afresh, with the party left standing on it. It built the old
        // board in the new one's place: `hostOnShow`)
        if (section && hostOnShow({ marched: this.marchedFrom === b, hasNext: true }) === 'next section') this.boardView.build(section.board, { boss: !!section.boss }, section.rot);
        else {
          this.boardView.build(b.board, { boss: !!waveArmyOf(this.run) && isBossRun(this.run) }, section?.rot ?? 0);
          this.life.build(b.board, weatherOf(b.board));
        }
        this.syncChain();
        this.syncSprites(true);
        this.layout();
      });
      return;
    }
    // (loaded again only where nothing of a wave can be lost, and not straight after another reload)
    const last = Number(sessionStorage.getItem(CTX_RELOADED) ?? NaN);
    if (!reloadSafe(b.phase) || (Number.isFinite(last) && Date.now() - last < CTX.AGAIN_MS)) {
      l.faults = 0;
      l.restarts = 0;
      return;
    }
    diagEvent(b.phase, `the picture could not be cured: the page was loaded again (${found})`);
    sessionStorage.setItem(CTX_RELOADED, String(Date.now()));
    sessionStorage.setItem(CTX_RESUME, 'run');
    location.reload();
  }

  /** FREEZE-FIX: a part of the frame that may fault without taking the rest of the frame with it (the page's ticker catches a frame's
   *  fault, but what came after it in the frame is then never reached: a show's fault every frame would hold the fight for good). The
   *  fault is logged, a few times at most for each part, and `drop` puts the part away. */
  private faults = new Map<string, number>();
  private guard(what: string, fn: () => void, drop?: () => void): void {
    try {
      fn();
    } catch (err) {
      noteFault(err, what);
      const n = (this.faults.get(what) ?? 0) + 1;
      this.faults.set(what, n);
      if (n <= 3) console.error(`a fault in ${what}; it is dropped and the fight goes on`, err);
      try {
        drop?.();
      } catch {
        /* (nothing more to do for it) */
      }
    }
  }

  /** FREEZE-FIX, the belt: a fight that is over must reach its result. If it has been over for `WAVE_END.BELT_MS` and nothing the
   *  player can act on is up, the flow is pushed on: the shows are cleared and the fight is settled as it would have been, so the
   *  wave's result is never lost. What was pending is logged: this should never be needed. */
  private warmedFor: Battle | null = null;
  private warmedAs = '';
  private clockShown = '';
  private overFor = 0;
  /** The board dimmed and "Paused" over it while a hero's stats hold the fight. */
  private inspectShown = false;
  private showInspectPause(on: boolean): void {
    if (on === this.inspectShown) return;
    this.inspectShown = on;
    document.body.classList.toggle('inspectPaused', on);
  }

  /** The paused board's shade: a dark layer over the board and every fighter, the picked hero lifted over it (lit, its ring and chevron
   *  bright). Looks only; laid each frame while paused, after the fighters have taken their depths. HERO-LIFT: the veil under a lifted
   *  hero too, between waves as in a fight, darker as the hero rises (`veilAt`). */
  private pauseShade = darkLayer();
  private shadePause(): void {
    // (a board's build destroys what hangs on its root and is not kept: a shade destroyed under it is made again, never drawn dead)
    if (this.pauseShade.destroyed) this.pauseShade = darkLayer();
    const sh = this.pauseShade;
    const lifting = this.lift !== null && this.liftShown;
    if (!this.inspectShown && !lifting) {
      if (sh.parent) sh.parent.removeChild(sh);
      return;
    }
    if (sh.parent !== this.boardView.root) this.boardView.root.addChild(sh);
    sh.zIndex = 1e7;
    sh.alpha = this.inspectShown ? PAUSE_SHADE : 0;
    sh.visible = true;
    const s = this.hud.picked !== null ? this.sprites.get(this.hud.picked) : undefined;
    if (s) s.root.zIndex = 1e7 + 1;
  }

  /** HERO-LIFT (`heroLiftRules.ts`): the hero being inspected, lifted out of the board (its sprite's id), or none. */
  private lift: Lift | null = null;
  /** Whether the lift was laid this frame (its sprite there and seen). */
  private liftShown = false;
  /** The scale the lifted hero was last laid at, over its board size. */
  private liftK = 1;
  /** The stats panel's top (client px), read now and then while a hero is lifted, not every frame. */
  private liftRoom: { at: number; top: number; id: number } | null = null;

  /** HERO-LIFT: who should be lifted now: the hero the stats panel shows in a fight, or the hero chosen between waves; none on the march,
   *  while a hero is dragged, or under a show. */
  private liftWanted(inspected: string | null): number | null {
    const b = this.b;
    if (this.chain.active || this.drag?.moved) return null;
    if (b.phase === 'fight') return this.inspectShown && this.hud.picked !== null ? this.hud.picked : null;
    if (b.phase !== 'deploy' || inspected === null) return null;
    for (const [id, s] of this.sprites) if (s.unit.side === 'hero' && s.unit.alive && String(s.unit.tag) === inspected && !this.walking.has(id)) return id;
    return null;
  }

  /** HERO-LIFT: open, move to another or close the lift as the one wanted changes; a closing one snaps back before it is let go. */
  private stepLift(want: number | null): void {
    const now = performance.now();
    const reduced = reducedMotion();
    const l = this.lift;
    if (want !== null && (!l || l.id !== want || l.out !== null)) {
      // (another hero picked straight from one lifted: the first is dropped back at once, the new one rises)
      if (l && l.id !== want) this.dropLift();
      if (!this.lift || this.lift.out !== null || this.lift.id !== want) this.lift = openLift(want, now);
    } else if (want === null && l && l.out === null) this.lift = closeLift(l, now, reduced);
    if (this.lift && this.lift.out !== null && liftAt(this.lift, now, reduced).done) this.dropLift();
    document.body.classList.toggle('heroLift', !!this.lift && this.lift.out === null);
    for (const [id, s] of this.sprites) s.lifted = this.lift?.id === id;
  }

  /** Let the lifted hero go: its sprite is drawn on its tile again from the next frame (its own `update` puts it back). */
  private dropLift(): void {
    const s = this.lift ? this.sprites.get(this.lift.id) : undefined;
    if (s) s.lifted = false;
    this.lift = null;
    this.liftRoom = null;
  }

  /** HERO-LIFT: close the lift from a tap on the board (the veil, the lifted hero or any other): the stats panel closes with it. */
  private closeLifted(): void {
    if (this.b.phase === 'fight') this.hud.pick(null);
    else {
      this.chosen = null;
      this.lightChosen();
    }
  }

  /** HERO-LIFT: lay the lifted hero for this frame, after the camera: its sprite drawn from its tile to its hover over the stats panel,
   *  bigger, bobbing, above the veil. Looks only: the unit is never moved, and the sprite's own `update` puts it back each frame. */
  private layLift(): void {
    this.liftShown = false;
    this.liftK = 1;
    const l = this.lift;
    const s = l ? this.sprites.get(l.id) : undefined;
    if (!l || !s || !s.root.visible) return;
    const now = performance.now();
    const reduced = reducedMotion();
    const at = liftAt(l, now, reduced);
    const veil = veilAt(at.e, at.alpha, reduced, this.inspectShown ? PAUSE_SHADE : 0);
    this.pauseShade.alpha = veil;
    if (this.pauseShade.parent) this.pauseShade.visible = veil > 0.005;
    this.liftShown = true;
    if (at.e <= 0 && at.alpha >= 1) return;
    // (the panel's top, read a few times a second while lifted: the deploy's panel is laid a frame after the tap)
    if (!this.liftRoom || this.liftRoom.id !== l.id || now - this.liftRoom.at > 400) {
      const el = this.b.phase === 'fight' ? document.querySelector<HTMLElement>('#fightHud .fhLive') : this.inspect?.el;
      const r = el && el.offsetHeight > 0 ? el.getBoundingClientRect() : $('panel').getBoundingClientRect();
      this.liftRoom = { at: now, top: r.top, id: l.id };
    }
    const c = this.app.canvas.getBoundingClientRect();
    const k = c.width / this.app.screen.width;
    const root = s.root;
    const parent = root.parent ?? this.boardView.root;
    const feet = parent.toGlobal({ x: root.x, y: root.y });
    const tile = { x: c.left + feet.x * k, y: c.top + feet.y * k };
    const head = parent.toGlobal({ x: root.x, y: root.y - s.tall });
    const tallPx = Math.max(8, (feet.y - head.y) * k);
    const hover = hoverAt({ w: innerWidth, panelTop: this.liftRoom.top }, tallPx);
    const pose = liftPose(tile, hover, at.e, at.e > 0 ? bobAt(now - l.at, reduced) : 0);
    const p = parent.toLocal({ x: (pose.x - c.left) / k, y: (pose.y - c.top) / k });
    root.position.set(p.x, p.y);
    root.scale.set(root.scale.x * pose.scale);
    this.liftK = pose.scale;
    root.zIndex = 1e7 + 2;
    if (reduced) root.alpha *= at.alpha;
  }

  /** A king's spell was cast: the stats panel closes and the fight goes on. */
  private afterCast(): void {
    if (this.hud.picked !== null) this.hud.pick(pickAfterCast(this.hud.picked));
  }

  private waveEndBelt(dt: number, over: boolean): void {
    if (!over) return void (this.overFor = 0);
    this.overFor += Math.min(dt, 250);
    const shown = !$('result').hidden || openScreens().length > 0 || this.sceneHold > 0 || this.homeUp || !!this.resultDone;
    if (!waveEndStuck(this.overFor, shown)) return;
    console.warn('a fight was over and its result never came: the flow is pushed on', JSON.stringify({ settled: this.settled, endWait: Math.round(this.endWait), moment: this.ultm.queue.current?.name ?? null, waiting: this.ultm.queue.waiting, call: this.eid.playing, duel: this.duelShow.ending, sceneHold: this.sceneHold }));
    this.overFor = 0;
    this.ultm.clear();
    this.eid.clear();
    this.duelShow.clear();
    this.endWait = END_WAIT_MS;
    this.refresh();
  }

  private frame(dt: number, elapsed = dt): void {
    const b = this.b;
    if (this.homeUp && b.phase !== 'fight') {
      diagRest();
      // (MARCH-STUTTER: the board is left: the sheets kept on the graphics card for it may be taken back now)
      readyStep(this.app.renderer, false, false, false);
      this.app.ticker.stop();
      return;
    }
    // (WAVE-START: the bench of a deploy that opened on the last frame)
    if (this.oweBench)
      this.guard('the deploy\'s bench', () => {
        this.drawBench();
        this.lightChosen();
      });
    // (WAVE-DELAY: a gap of half a second or more since the last frame is kept for the Diagnostics page: `diag.ts`)
    diagFrame(b.phase);
    // (KING-FIRST 8: the king behind the rows, through the deploy and the fight; not in a duel or on the march)
    // (KING-DISC: through the march too, its disc gliding after the marching party)
    this.guard('the king on the field', () => this.kingField.frame(dt, b, this.fall ? FALL_KING : settings().ruler, kingShown({ phase: b.phase, duel: !!b.duel, home: this.homeUp, marching: this.chain.active, on: !!this.fall || settings().kingField !== false }), reducedMotion(), this.chain.partyFeet()));
    // (EIDOLON-EPIC: the king on his disc steps out of an Eidolon's call: he fades as it begins and comes back once it is over, so nothing
    // of his stands in a strike's frame)
    {
      // (FIX-RUNS: and he is seen through while he stands before a hero, or before the tile one is being set on: `kingHides`)
      const want = this.eid.playing ? 0 : this.kingInTheWay() ? KING_FADE : 1;
      const r = this.kingField.root;
      r.alpha = reducedMotion() ? want : r.alpha + (want - r.alpha) * Math.min(1, Math.min(dt, 250) / 220);
      if (Math.abs(r.alpha - want) < 0.01) r.alpha = want;
    }
    // (CASTLE-GATES: the king's seal, through the deploy and the fight)
    this.guard('the king\'s seal', () => this.showSeal(b));
    // (RUNE-FLOAT: the runes a hero wears circle it, through the deploy and the fight)
    this.guard('the runes\' orbits', () => this.orbitRunes());
    // (RUNE-FLOAT 2: the runes' row over the board drawn in this frame, never in one of its own)
    this.guard('the runes\' row', () => this.runeFloat.tick(performance.now()));
    // (PAUSE-TIPS: paused, nothing of the fight moves: no tick, no effect, no show, no camera; the picture is only drawn again. A fight
    // that is somehow over under the card lets the pause go)
    if (this.paused) {
      if (b.phase === 'fight') return;
      this.resumeFight();
    }
    // (WAVE-DELAY: the large sheets a fight draws from go to the graphics card ahead of it, one a frame: `texReady.ts`)
    // (MARCH-STUTTER: held there through a hand-over too, and handed over only on a still frame: no march, the camera at rest, the king's
    // disc arrived; never under the deploy's ease or the disc's glide, where the stop was seen)
    // (KEEP-LEAN: out of a fight, what it is predicted to draw is looked at again a few times a second, so a hero hired or swapped in,
    //  or a spell set, has its sheets handed over on the deploy's quiet frames, before the fight)
    if (b.phase !== 'fight' && performance.now() - this.keptAsked > 300) {
      this.keptAsked = performance.now();
      keptNeed(this.keptPredicted());
    }
    // (EIDOLON-JOIN: nor under a show: a wave won on an Eidolon's strike is no fight any more, and its blow is still on the screen)
    readyStep(this.app.renderer, b.phase === 'fight' || this.eid.playing || !!this.ultm.queue.current, true, quiet(this.stillFrames), this.eid.covered || ((b.phase === 'fight' || ((b.phase === 'deploy' || b.phase === 'won') && !this.chain.active)) && !this.eid.playing && !this.ultm.queue.current));
    // (WAVE-START: and as the party stands on its tiles before the deploy: the next foes' sheets, already decoded, went up in the deploy's
    //  first frame when the stand had too few still ones)
    // (SWING-READY: the eased frames of the first swings, a sheet at a time and never under a march or a show, but for a call's film,
    //  which covers the board)
    if (this.eid.covered || (!this.chain.active && !this.eid.playing && !this.ultm.queue.current)) easeNext(this.swingers);
    if (this.auto) this.autoTick(dt);
    // (an ultimate's moment (ULT-CUTIN) moves on in real time, whatever the fight's speed; it stands still while a scene or a sheet is up)
    // (DUEL-SHOW: a duel's show is dropped once the board is another fight's; through its walk-in the fight is held)
    if (this.duelShow.on && this.duelShow.battle !== b) this.duelShow.clear();
    const held = this.sceneHold > 0 || this.hud.holding || this.eid.sheetOpen || this.duelShow.holding;
    // (PAUSE-TIPS, FIRST-HOUR-4: a card due as a deploy opens, one at the most, once nothing else is over it; none is told over a fight)
    if (b.phase === 'deploy' && this.deployTipsFor !== b && !this.auto && !this.homeUp && !held && !this.intro) this.deployTips();
    // (EIDOLONS: the call's cinematic moves on in real time; it may outlast the fight its strike ended)
    // (FREEZE-FIX: no show outlives the fight. The owner's freeze was a wave's end waiting, 10 to 20 s or for good, on shows with
    // nothing left to strike: once the fight is over the call and the moment playing are cut to a second of aftermath at most, and
    // the result no longer waits for either. A fault in a show's own frame drops that show and the fight goes on)
    const over = b.phase !== 'fight' && b.phase !== 'deploy';
    this.guard('the Eidolon\'s call', () => {
      this.eid.see(b);
      if (over) this.eid.fightOver();
      this.eid.frame(dt, this.sceneHold > 0, !held && !this.ultm.queue.holdsBattle);
    }, () => this.eid.clear());
    this.guard('the ultimate\'s moment', () => {
      if (over) this.ultm.queue.fightOver();
      if (b.phase !== 'deploy') this.ultm.frame(b, dt, b.phase === 'fight' && !!held);
      else if (this.ultm.queue.current) this.ultm.clear();
    }, () => this.ultm.clear());
    this.waveEndBelt(dt, over);
    // (WAVE-DELAY: a wave with a march to come: the next section's columns are painted ahead, a tile a frame through the fight and the
    // rest hurried as it is won, so the march's build at the result has nothing left to paint)
    const warmKey = b.phase === 'won' ? 'won' : 'fight';
    if (warmNow(b.phase, b.t) && (this.warmedFor !== b || this.warmedAs !== warmKey)) {
      this.warmedFor = b;
      this.warmedAs = warmKey;
      const c = chainOf(this.run);
      if (c && this.run.stage < c.length) this.chain.prewarm(c, this.run.stage - 1, b.phase === 'fight');
    }
    // (ULT-EPIC 2: the speed button reads x1 while a show holds the fight to it, and the set speed again the moment it is over; the set
    // speed itself is never touched, so it comes back however the show ends)
    const showing = b.phase === 'fight' && (!!this.ultm.queue.current || this.eid.long);
    if (showing !== this.speedShown) {
      this.speedShown = showing;
      $('speed').textContent = `×${showing ? 1 : this.speed}`;
      if (showing) $('speed').dataset.show = '1';
      else delete $('speed').dataset.show;
    }
    // (BOSS-BIG: a boss's signature cut-in, the fight held for it alone in full)
    if (b.phase === 'fight') this.bossm.frame(dt, !!held);
    else this.bossm.clear();
    // (EIDOLON-EPIC: what a boss did while an Eidolon's call played is shown once the call is over; a fight that has ended drops it)
    if (b.phase !== 'fight') this.afterCall = [];
    else if (this.afterCall.length && !this.eid.playing) {
      const due = this.afterCall;
      this.afterCall = [];
      for (const e of due) {
        if (e.kind === 'phase' && b.units.some((u) => u.id === e.by && u.alive)) this.startPhase(e);
        else if (e.kind === 'bossSig') this.bossm.note(b, [e]);
        else if (e.kind === 'duchess') this.greetDuchess();
        else if (e.kind === 'climb') this.roadBeat(e.what);
        else if (e.kind === 'comboCast' && b.combo) void this.playComboMega(b.combo.id);
      }
    }
    // (the Nemesis War: a taunt cut-in plays over the deploy, after the boss's card or a scene has had the screen)
    if (b.phase === 'deploy') this.taunts.frame(dt, !!held || !!this.intro);
    else if (this.taunts.busy) this.taunts.clear();
    // (phase 4: the challenge's card, once its cut-in and anything else has had the screen)
    if (this.duelWait && b.phase === 'deploy' && !this.taunts.busy && !held && !this.intro && !this.duelCard) this.openDuel();
    if (b.phase !== 'fight') this.showInspectPause(false);
    if (b.phase === 'fight' && held) {
      // (a cinematic is up, or a skill's sheet is open (BATTLE-HUD): the fight is held where it is)
    } else if (b.phase === 'fight' && (this.ultm.queue.holdsBattle || this.eid.holds)) {
      // (an ultimate's moment holds the fight: through its opening nothing moves; then its effects play out on the held board)
      this.acc = 0;
      // (a boss's cut-in holds the board still too, so its marks fill with the windup's own time)
      if (this.ultm.queue.runsEffects) this.fx.step(Math.min(dt, 250) * this.ultm.queue.rate);
      this.hud.refresh(b);
    } else if (b.phase === 'fight') {
      // (a boss's fall slows the fight for a beat: `timeScale`)
      // (ULT-SHOW: an ultimate's full moment and an Eidolon's full call run at x1 whatever the speed; the short versions keep it)
      // (THUMB-HUD: a little slower while the spell fan is open or a spell is aimed, eased in and out; the renderer's clock only)
      this.aimPace = aimRate(this.aimPace, this.fan.aiming || !!this.spell, Math.min(dt, 250), settings().aimPause === true);
      // (ULT-BAR's companion: a hero's stats open, the fight waits for the player; the page's clock only, as the aim's pause)
      // (CASTLE-GATES: the king's seal's card holds the fight the same way)
      const inspecting = inspectPaused(b.phase, this.hud.picked, this.fan.aiming || !!this.spell, this.seal.isOpen);
      this.showInspectPause(inspecting);
      this.acc += inspecting ? 0 : Math.min(dt, 250) * momentSpeed(this.speed, !!this.ultm.queue.current || this.eid.long) * this.ultm.queue.rate * this.fx.timeScale() * this.aimPace * this.fallPace(dt) * this.fallCalm();
      // (EIDOLONS: the strike's one tick, let through on the cinematic's first blow)
      if (this.eid.wantsTick) this.acc = Math.max(this.acc, TICK_MS);
      this.setAutoOn(b);
      while (this.acc >= TICK_MS && b.phase === 'fight' && this.sceneHold === 0 && !this.ultm.queue.holdsBattle && !this.eid.holds) {
        this.acc -= TICK_MS;
        const born = b.units.length;
        // (ULT-SHOW: where everyone stood before the tick, for a showcase to start a moved foe from)
        const before = new Map(b.units.map((u) => [u.id, { u: u.u, v: u.v }]));
        const events = stepBattle(b);
        // (a hero's ultimate fired: its moment begins, and the fight is held from the next tick (the full setting))
        // (THE FALL: in its last stand an ultimate has the short banner, so the stand never drags)
        if (fullScene(settings().ultFull && this.b.fall?.risen === undefined, this.ultAutoOn()) && this.ultm.note(b, events, b.units.slice(born), before)) this.acc = 0;
        if (b.duel) this.duelShow.note(b, events);
        // (EIDOLON-EPIC: nothing covers an Eidolon's call: a boss's signature cut-in, its change of form, Duchess's card and
        // a combo's cut-in wait for the call to end: `callHoldRules.ts`)
        if (this.eid.playing) this.afterCall.push(...events.filter(waitsForCall));
        else if (b.fall?.risen === undefined) this.bossm.note(b, events);
        if (this.eid.noteEvents(b, events)) this.acc = 0;
        for (const e of events) if (e.kind === 'ultLapse') this.hud.lapse(e.by);
        this.hud.onEvents(b, events);
        tally(this.stats, events, b.units);
        tallyNemesis(this.nemTally, events, b.units, b.t);
        this.ultsFired.push(...ultsIn(events, b.units));
        this.guard('the effects', () => this.fx.show(b, events));
        this.kingField.events(events, b);
        this.seal.events(events);
        // (RUNE-FLOAT: where the last foe fell, for a dropped rune to pop out of)
        this.noteFoesDown(b);
        this.noteHeat(b, events);
        for (const e of events) if (e.kind === 'boom') this.boardView.removeBarrel(e.u, e.v);
        // (LIVING-FIELDS: a trap sprung or changed: its tile is painted again, and what stood on it goes if it is spent)
        for (const e of events) if (e.kind === 'fieldTrap' && (e.gone || e.what === 'cracked')) this.boardView.trapChanged(e.u, e.v, !!e.gone);
        this.life.events(b, events);
        // (TEN-LIVES: lives spent this tick: the run, the top bar and, for a whole party's fall, a line)
        if (b.lives) this.onLives(b, events);
        this.keepWave(b);
        // (a fighter a skill called up mid-fight has no sprite yet: make it, with its entrance)
        if (b.units.length !== this.sprites.size) this.syncSprites();
        playEvents(b, events, this.speed, paceOf(this.speed) * this.fallCalm());
        // (BUZZ: a hero's ultimate and a boss's fall, not in a fight still running behind the home screen)
        const felt = fightBuzz(events, b.units, this.bossesDown(b));
        if (felt && !this.homeUp) buzz(felt);
        // (the battle's music: on through a wave won with more to come or a fall a heart revives; the victory music at a battle won, the defeat sting at one lost)
        const end = events.find((e) => e.kind === 'end');
        // (LIVES-KEPT: the wave is lost for good: its saved run is marked now, not when the result shows two seconds on. A duel lost is not)
        if (end && !end.won && !b.duel) keepFall(this.run, localStorage);
        // (phase 4: a duel lost or run out of time has the wave still to fight: the battle music plays on)
        if (end) endWave(b.duel && !end.won ? 'none' : endOfFight(this.run, end.won));
        // (Duchess has wandered on: the first time, her cinematic (not in an auto-replay), then her card; and her bubbles as she fights)
        if (!this.eid.playing && events.some((e) => e.kind === 'duchess')) this.greetDuchess();
        this.goatVigil();
        // (DUCHESS-EIDOLON: the Old Road: a line as each thing first happens on the way up)
        for (const e of events) if (e.kind === 'climb' && !this.eid.playing) this.roadBeat(e.what);
        if (this.b.duchess) duchessFightSays(b, events, () => this.anchorOfKind('duchess'));
        for (const e of events) {
          if (e.kind === 'phase') {
            if (!this.eid.playing) this.startPhase(e);
          }
          // (a promotion the sim made: a hero's tier by level; the page's own merge calls `promoteHero` too)
          else if (e.kind === 'promote') this.promoteHero(e.to, e.grade);
        }
        // (a combo: the bar follows it; once its move has gone off, the codex knows it; the camera leans in when the effects ask)
        if (b.combo) {
          updateCombo(b.combo);
          const cast = events.find((e) => e.kind === 'comboCast');
          if (cast) {
            noteCombos(this.meta, b);
            // (and the Last Oath's cut-in, the fuller one the first time each set fires: the fight is held while it plays)
            if (!this.eid.playing) void this.playComboMega(b.combo.id);
          }
        }
        if (!this.auto) this.sayMoments(events);
        if (b.fall) this.fallMoments(b, events);
        const push = this.fx.takePush();
        if (push) this.push = { ...push, left: push.ms };
        // (Duchess has a view on a big blow or victory fanfare)
        if (events.some((e) => e.kind === 'hit' && e.heavy && e.dmg >= 90)) this.goat.react('bigHit');
        if (events.some((e) => e.kind === 'end' && e.won)) this.goat.victory();
        if (events.some((e) => e.kind === 'hit' || e.kind === 'heal')) this.refreshBench();
        // (EIDOLON-JOIN: a wave that ends on a film call's strike: the page behind it, its HUD away, is brought up to date a few frames on, not
        //  on the frame the board comes back on)
        if (b.phase !== 'fight') {
          if (this.eid.staged) this.oweRefresh = 4;
          else this.refresh();
        }
      }
      if (this.oweRefresh && !--this.oweRefresh) this.refresh();
      if (b.units.length !== this.sprites.size) this.hud.build(b);
      this.hud.refresh(b);
      // (BATTLE-POLISH: at x1 while an ultimate's full moment plays, and slowed through its slow beat)
      this.fx.beatPace = this.ultm.queue.current ? 1 : (paceOf(this.speed) / this.speed) * this.fallCalm();
      this.fx.step(Math.min(dt, 250) * momentSpeed(this.speed, !!this.ultm.queue.current) * this.ultm.queue.rate * this.aimPace * this.fallCalm());
      // (written when it changes: once a second, not once a frame)
      const clockNow = clock(b.t);
      if (clockNow !== this.clockShown) $('clock').textContent = this.clockShown = clockNow;
      this.refreshSpells();
    } else if (b.phase !== 'deploy') {
      // (the fallen finish falling after the end; the recap comes up once the wait is over)
      this.acc += dt;
      if (!this.ultm.queue.current || this.ultm.queue.runsEffects) this.fx.step(dt);
      // (DUEL-SHOW: a duel's crowd erupts and slumps before its outcome. FREEZE-FIX: nothing else is waited for: a call or a moment
      // still playing has a second left at most (above), and fades under the wait every fight's end has)
      if (this.endWait < this.endWaitFor() && !this.duelShow.ending) {
        this.endWait += dt;
        if (this.endWait >= this.endWaitFor()) this.refresh();
      }
    }
    if (this.intro) this.stepIntro(dt);
    // (FIX-RUNS: from the deploy's first frame to the scene's: it used to come in over a hand already hiring or merging, whose taps also put it
    // off. The wait is a moment (the screen at rest) and never more than the entrance's own deadline)
    this.bossComing(!!this.intro && !this.intro.started);
    // (MERGE-FLAIR: a merge's reaction plays between waves, when the effects' own clock is still)
    this.fx.stepFlairs(Math.min(dt, 250));
    this.stepPassing(dt);
    this.refreshBossBar();
    const isWon = b.phase === 'won' || (b.phase !== 'fight' && b.phase !== 'deploy' && !b.units.some((u) => u.side === 'foe' && u.alive));
    const t = b.phase === 'deploy' ? performance.now() : b.phase === 'fight' ? b.t - TICK_MS + this.acc : b.t + this.acc;
    // (ULT-SHOW: a showcase's stages, for the fighters made this frame too)
    if (b.phase !== 'deploy') this.ultm.stage();
    // (DUEL-SHOW: the walk-in's poses, the crowd, the bar)
    if (b.duel) this.duelShow.frame(dt, b);
    const inspected = !this.fall && this.inspect?.shown !== null ? deployShown(b.phase, this.chosen, !!this.drag?.moved) : null;
    for (const [id, s] of this.sprites) {
      if (this.walking.has(id)) s.root.visible = false;
      else {
        // (TEN-LIVES: the countdown over a fallen hero a life will raise)
        s.reviveIn = b.lives && b.phase === 'fight' ? reviveIn(b, s.unit) : null;
        // (HERO-LIVE-STATS: the hero the stats panel shows wears its ring; DEPLOY-INSPECT: on the deploy screen, the hero chosen)
        s.picked = b.phase === 'fight' ? this.hud.picked === id : inspected !== null && s.unit.side === 'hero' && String(s.unit.tag) === inspected;
        // (ULT-BAR: a full ultimate glows at the hero's feet, as its row is lit)
        s.ultFull = b.phase === 'fight' && s.unit.side === 'hero' && s.unit.alive && ultFull(s.unit);
        // (SPELL-AIM: struck by the spell being aimed)
        s.aim = this.aimHits.get(id) ?? null;
        s.update(b.board, t, b.phase !== 'deploy', isWon, this.endWait);
      }
    }
    // (BOSS-ENTRANCE: the heroes brace and the foes step aside)
    if (this.intro) this.entranceNudge();
    // (HERO-LIFT: the hero inspected rises out of the board; laid after the camera, below)
    this.stepLift(this.liftWanted(inspected));
    this.shadePause();
    // (MARCH-STAYS: stepped whether or not a march is on: once it is over the party stands, idling, where it arrived)
    // (FIX-RUNS: the march a little quicker than it was made, whatever the fight's speed: `MARCH_RATE`; the standing party idles at its own)
    this.chain.step(this.chain.active ? dt * MARCH_RATE : dt);
    if (this.chain.active) {
      const f = this.chain.focus();
      if (f) {
        this.tx = f.x;
        this.ty = f.y;
      }
      this.tzoom = 1;
      this.zoom = easeTo(this.zoom, 1, dt, EASE_ZOOM_MS);
    }
    if (this.destinationReveal) this.stepDestinationReveal(dt, elapsed);
    if (this.survey) this.standBack(dt);
    this.boardView.pump(quiet(this.stillFrames));
    this.boardView.step(dt);
    // (SPELL-AIM: while a spell is aimed, its light breathes and what it would strike is reckoned again now and then, the fighters walking in
    // and out of it; a cast's flash fades)
    const aiming = b.phase === 'fight' && ((!!this.spell && !!this.hover) || !!this.previewAll);
    if (aiming && performance.now() - this.aimAt > AIM_REFRESH_MS) this.refreshAim();
    if (!aiming && this.aimHits.size) this.markTiles();
    if (aiming || this.boardView.flashing) this.boardView.aimStep(performance.now(), reducedMotion());
    this.life.aimLift = aiming || this.boardView.flashing;
    this.life.step(dt, b, this.sprites);
    this.weather.step(dt);
    // (the camera eases to where it is sent, unless a finger is holding the board)
    if (this.phaseBoss && (!b.pause || b.phase !== 'fight')) this.endPhase();
    if (b.phase === 'deploy') this.deployEase(dt);
    // (BATTLE-POLISH: in a fight, a camera the player moved is let go a few seconds after their last touch, and the follow glides it back)
    if (b.phase === 'fight' && this.manualCam && this.camTouchAt !== null && !manualHeld(this.camTouchAt, performance.now(), !!this.drag?.pan || !!this.pinch || this.touches.size > 0)) {
      this.manualCam = false;
      this.camTouchAt = null;
      this.camFreedAt = performance.now();
    }
    if (b.phase === 'fight' && !this.intro && !this.destinationReveal) this.phaseBoss ? this.pushOnPhase() : (this.follow(dt), this.leanIn(dt));
    // (EIDOLON-RESTAGE: a call told as a film has a camera of its own for its blow, laid over the fight's, which stands still under it; its strike's numbers are
    //  its own too, and the air over the board (the weather) waits out its camera)
    const staged = this.eid.staged;
    this.fx.strikeQuiet = staged;
    this.weather.root.renderable = this.app.stage.scale.x === 1 && this.app.stage.x === 0;
    if (staged) {
      this.tx = this.cx;
      this.ty = this.cy;
      this.tzoom = this.zoom;
      this.camFreedAt = performance.now();
    }
    // (COMBAT-KING: a lost wave: the camera comes down to the king on its knees, framed in the room the loss card leaves above the bench)
    if ((b.phase === 'lost' || b.fall?.taken !== undefined) && this.kingField.root.visible) this.kneelShot();
    // (ULT-EPIC: the camera leans in on the hero through an ultimate's opening, and the follow takes it back to the view it held as it fires;
    // a camera the player has moved is left alone)
    const uf = b.phase === 'fight' && !this.manualCam ? this.ultm.focus : null;
    const us = uf && 'unit' in uf ? this.sprites.get(uf.unit) : undefined;
    // (ULT-CAMERA: once the casting has been seen the camera travels to where the effect lands, frames the whole of it for the strike and
    // holds it through the aftermath; the travel's own length is its ease, so it arrives just before the blow. When the show is over,
    // however it ended, the follow glides the camera back to the fight's frame)
    let shotEase = 0;
    if (uf && 'view' in uf) {
      this.tx = uf.view.cx;
      this.ty = uf.view.cy;
      this.tzoom = uf.view.zoom;
      shotEase = uf.ms;
    }
    // (a king's spell cast by hand: a glance at its target and back, never over a show or a camera the player moved)
    const glance = this.spellCam;
    if (glance) {
      glance.left -= dt;
      if (glance.left <= 0 || b.phase !== 'fight' || !spellGlance({ manual: this.manualCam, show: !!this.ultm.queue.current || this.eid.playing, reduced: reducedMotion() })) this.spellCam = null;
      else {
        this.tx = glance.view.cx;
        this.ty = glance.view.cy;
        this.tzoom = glance.view.zoom;
        shotEase = ULT_CAM.SPELL_EASE;
      }
    }
    const framed = shotEase > 0;
    if (this.camFramed && !framed && !this.manualCam) this.camFreedAt = performance.now();
    this.camFramed = framed;
    if (uf && 'unit' in uf && us) {
      this.tx = us.x;
      this.ty = us.y - us.tall * 0.5;
      this.tzoom = (this.held?.zoom ?? this.tzoom) * uf.zoom;
      // (ULT-EPIC 2: the hero sits just under the band that names it, never behind it, and never down under the hero rows: the camera's
      // point is the middle of the room the player sees, so the camera looks that much above the hero)
      if (uf.under !== undefined) {
        const r = this.app.canvas.getBoundingClientRect();
        const px = r.height / this.app.screen.height;
        const mid = r.top + (this.safe.y + this.safe.h / 2) * px;
        const low = r.top + (this.safe.y + this.safe.h) * px - 56;
        const down = Math.max(0, Math.min(uf.under, low) - mid);
        this.ty -= down / (px * this.scale * this.tzoom);
      }
    }
    if (!this.drag?.pan) {
      const f = b.phase === 'fight' && !this.intro;
      // (BATTLE-POLISH: gentler for a moment after a held camera is let go, so it glides back to the fight)
      const ease = shotEase > 0 ? { move: shotEase, zoom: shotEase } : returnEase(this.camFreedAt, performance.now(), { move: EASE_MOVE_MS, zoom: EASE_ZOOM_MS });
      this.cx = f ? easeTo(this.cx, this.tx, dt, ease.move) : this.cx + (this.tx - this.cx) * Math.min(1, dt / 220);
      this.cy = f ? easeTo(this.cy, this.ty, dt, ease.move) : this.cy + (this.ty - this.cy) * Math.min(1, dt / 220);
      if (f) this.zoom = easeTo(this.zoom, this.tzoom, dt, ease.zoom);
      this.clampCam();
    }
    if (!staged) this.easeSafe(dt);
    this.place();
    this.guard('the lifted hero', () => this.layLift());
    // (MARCH-STUTTER: whether this frame was a still one, for the work that waits for the screen to be at rest: `handOverRules.ts`)
    const k = this.scale * this.zoom;
    const last = this.lastCam;
    const still = stillFrame({ marching: this.chain.active, camPx: Math.hypot(this.cx - last.x, this.cy - last.y) * k, zoomStep: this.zoom - last.zoom, discSpeed: this.kingField.root.visible ? this.kingField.speed : 0 });
    this.stillFrames = stillRun(this.stillFrames, still);
    last.x = this.cx;
    last.y = this.cy;
    last.zoom = this.zoom;
  }

  /** MARCH-STUTTER: the camera as it stood at the end of the last frame, and how many still frames there have been in a row. */
  private lastCam = { x: 0, y: 0, zoom: 1 };
  private stillFrames = 0;

  private destinationReveal: { armed: boolean; left: number; x: number; y: number; zoom: number } | null = null;
  private destinationsSeen = new Set<string>();

  /** A short camera journey to the distant destination when its approach section first appears. */
  private revealDestination(section = chainOf(this.run)?.[this.run.stage - 1]): void {
    const board = section?.board;
    if (this.auto || !this.scenesOn() || !board?.landmark) { this.destinationReveal = null; return; }
    // (an army road's destination is its final arena: the camera looks it over when the arena itself is reached, not from the approach)
    if (board.tiles.some((t) => t.scene) && !board.pieces?.length) { this.destinationReveal = null; return; }
    // (LONG-ROAD 5: by the fights' seed, so each road stretch's big map has its own reveal; an army's is the run's own seed)
    const key = `${fightSeedOf(this.run)}:${this.run.mode?.kind === 'army' ? this.run.mode.scenario : ''}`;
    if (this.destinationsSeen.has(key)) return;
    this.destinationsSeen.add(key);
    if (!section) return;
    const box = landmarkBounds(board, frameOf(section, section));
    if (!box) return;
    this.bbox = { x0: Math.min(this.bbox.x0, box.x0), x1: Math.max(this.bbox.x1, box.x1), y0: Math.min(this.bbox.y0, box.y0), y1: Math.max(this.bbox.y1, box.y1) };
    this.destinationReveal = { armed: false, left: 3200, x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2, zoom: Math.min(2, this.safe.w / (box.x1 - box.x0 + 30) / this.scale, this.safe.h / (box.y1 - box.y0 + 30) / this.scale) };
  }

  private stepDestinationReveal(dt: number, elapsed: number): void {
    const reveal = this.destinationReveal!;
    if (!reveal.armed) {
      if (!this.boardView.sceneryReady) return;
      reveal.armed = true;
    }
    reveal.left -= elapsed;
    if (reveal.left <= 0 || this.drag?.pan) {
      this.destinationReveal = null;
      this.focus();
      return;
    }
    this.tx = reveal.x;
    this.ty = reveal.y;
    this.cx = easeTo(this.cx, reveal.x, elapsed, EASE_MOVE_MS);
    this.cy = easeTo(this.cy, reveal.y, elapsed, EASE_MOVE_MS);
    this.tzoom = reveal.zoom;
    this.zoom = easeTo(this.zoom, reveal.zoom, Math.max(dt, elapsed), EASE_ZOOM_MS);
  }

  /** A short camera push the effects asked for (an ultimate, a combo, a tier 3 promotion): the point, how much closer, and the ms left. */
  private push: { x: number; y: number; zoom: number; ms: number; left: number } | null = null;

  /** While a push lasts the camera leans in on its point (the fight camera's view is back when it ends); a manual pan pauses it as it does the follow. */
  private leanIn(dt: number): void {
    const p = this.push;
    if (!p) return;
    p.left -= dt;
    if (p.left <= 0 || this.manualCam || performance.now() < this.pausedUntil) {
      this.push = null;
      return;
    }
    this.tx = p.x;
    this.ty = p.y;
    this.tzoom = Math.min(this.tzoom * p.zoom, Math.max(this.minZoom(), 3 / this.scale));
  }

  /** The warchief whose form is changing (CINE-1110): his name, his look and the land, for his cut-in. */
  private chiefForm: { name: string; look: string; area: Area } | null = null;

  /** The boss changing form, while the fight is held: the banner is up and the camera is on it. */
  private phaseBoss: Unit | null = null;
  private phaseZoom = 1;

  /** A boss changes form (a sim event): the fight is held for a beat; the camera pushes in on the boss and a banner gives its line. */
  private startPhase(e: Extract<BattleEvent, { kind: 'phase' }>): void {
    const boss = this.b.units.find((u) => u.id === e.by);
    if (!boss) return;
    // (the boss's cut-in: the fight is held while it plays, brief and skippable)
    // (CINE-1110: any boss that changes form has its cut-in; a warchief on a look with no form of its own has the Warchief's, drawn as himself)
    const own = !!PHASE2[boss.def];
    this.chiefForm = own ? null : { name: boss.nem?.name ?? UNITS[boss.def].name, look: boss.def, area: this.b.board.area };
    void this.queueScene({ kind: 'bossForm', boss: own ? boss.def : WARCHIEF_FORM.boss });
    this.phaseBoss = boss;
    this.phaseZoom = Math.min(this.tzoom * 1.4, 3 / this.scale);
    const banner = $('phaseBanner');
    banner.querySelector('b')!.textContent = UNITS[boss.def].name.toUpperCase();
    banner.querySelector('span')!.textContent = `\u201c${e.line}\u201d`;
    // (a new element each time, so its entrance plays again)
    banner.replaceWith(banner.cloneNode(true));
    $('phaseBanner').hidden = false;
    play('boom');
  }

  /** The camera closes in on the changing boss. */
  private pushOnPhase(): void {
    // (the player's own camera stays where they put it)
    if (this.manualCam) return;
    const boss = this.phaseBoss!;
    const [x, y] = at(boss.u, boss.v, tileAt(this.b.board, boss.u, boss.v)?.h ?? 0);
    this.tx = x;
    this.ty = y;
    this.tzoom = this.phaseZoom;
  }

  /** The fight carries on: the banner goes and the camera lets the boss go. */
  private endPhase(): void {
    this.phaseBoss = null;
    $('phaseBanner').hidden = true;
  }

  /** Promote a fighter to `grade` with the whole show (the page's merge after a hire does this, and the sim's `promote` event). A sprite drawn as a lower grade is made again as the new one first. */
  promoteHero(unitId: number, grade: number): void {
    const u = this.b.units.find((x) => x.id === unitId);
    const old = this.sprites.get(unitId);
    if (!u || !old) return;
    if (old.shownGrade < grade) {
      u.grade = grade;
      old.root.destroy({ children: true });
      const s = new UnitSprite(u, awakenedOf(this.meta, u.def));
      this.sprites.set(unitId, s);
      this.boardView.root.addChild(s.root);
      s.update(this.b.board, performance.now(), this.b.phase !== 'deploy');
    }
    this.fx.promote(unitId, grade, this.b.phase !== 'fight');
  }

  /** The roster ids a merge has just made (they flash on the bench and, if placed, on the board). */
  private evolved = new Set<number>();

  /** One sprite per fighter on the board. */
  private syncSprites(all = false): void {
    if (all) {
      for (const s of this.sprites.values()) s.root.destroy({ children: true });
      this.sprites.clear();
    }
    // (MARCH-STAYS: the heroes who walked here and are standing on these very tiles)
    const walked = all && fightersTakeOver(this.marchedFrom, this.b) ? this.chain.standing() : new Set<number>();
    const ids = new Set(this.b.units.map((u) => u.id));
    for (const [id, s] of this.sprites)
      if (!ids.has(id)) {
        s.root.destroy({ children: true });
        this.sprites.delete(id);
      }
    for (const u of this.b.units)
      if (!this.sprites.has(u.id)) {
        const s = new UnitSprite(u, awakenedOf(this.meta, u.def));
        this.sprites.set(u.id, s);
        // (a merge's hero rises in light: the same promotion a sim `promote` event plays)
        if (u.tag !== undefined && this.evolved.has(u.tag)) {
          s.update(this.b.board, performance.now(), this.b.phase !== 'deploy');
          this.fx.promote(u.id, u.grade ?? 1, this.b.phase !== 'fight');
        }
        this.boardView.root.addChild(s.root);
        // (a hero set down on a tile puffs its dust)
        if (u.side === 'hero' && this.b.phase === 'deploy' && !(u.tag !== undefined && walked.has(u.tag))) this.fx.landing(this.b, u.u, u.v);
        else if (this.b.phase === 'fight') this.fx.summoned(this.b, u);
      }
    // (the Nemesis War: a nemesis's plate wears a skull while the hero it dreads stands on the field)
    for (const u of this.b.units) {
      const dread = u.nem ? dreadOf(u.nem.weak) : undefined;
      if (dread) this.sprites.get(u.id)?.setDread(this.b.units.some((h) => h.alive && h.side === 'hero' && h.owner === undefined && h.def === dread));
    }
    // (MARCH-STAYS: the party that marched here stood on the section until now: the next fight's fighters are made, on the same
    // tiles in this same frame, and only now do the marchers go. The finished fight's own fighters made again (the loop watch's
    // cure) are not the next fight's: `fightersTakeOver`)
    if (all && fightersTakeOver(this.marchedFrom, this.b)) {
      this.chain.release();
      this.marchedFrom = null;
    }
    // (EIDOLON-SMOOTH: the fighters' sheets, and their views from behind, are kept ready for the fight (`texReady.ts`): a fighter turning
    //  its back for the first time used to have that sheet handed to the graphics card in the middle of the fight)
    this.swingers = fighterSheets([...this.sprites.values()].map((s) => s.own), rearView, hasSheet);
    keepGroup('fighter', boardSources(this.swingers));
    // (MARCH-STUTTER 2: the next wave's foes' sheets kept ahead of it (`startWalk`) are the fighters' own now)
    if (all) keepGroup('next', new Map());
  }

  /* -------------------------------------------------------------- the camera */

  private baseX = 0;
  private baseY = 0;
  /** The world point at the middle of the board's room, and where it is heading. */
  private cx = 0;
  private cy = 0;
  private tx = 0;
  private ty = 0;
  private area = { x: 0, y: 0, w: 1, h: 1 };
  /** CAM-SAFE (`render/safeRectRules.ts`, `camSafe.ts`): the room the player really sees, in column px: the canvas less every part of the
   *  page over it (the top bar, the spell row, the boss's bar, the combo bar, the tactic button, the bench or hero rows, and any cover
   *  registered later). The camera centres and frames in it; `safeTo` is the room as last measured, which `safe` eases to. The board's
   *  own scale is still fitted to `area`, so the board is the same size as before. */
  private safe = { x: 0, y: 0, w: 1, h: 1 };
  private safeTo: Rect = { x0: 0, y0: 0, x1: 1, y1: 1 };
  /** The camera's zoom on the boss during its card (1 otherwise). */
  private zoom = 1;
  /** Where the zoom is heading, the view the follow camera is holding (its dead zone), and when it may follow again after a manual move. */
  private tzoom = 1;
  private held: View | null = null;
  /** SMART-CAMERA: how long a closer view has been wanted (ms of the page's frames, `steadyZoom`). */
  private closerFor = 0;
  private pausedUntil = 0;
  /** The player has panned or zoomed the camera (FIGHT-FIXES, `fightCam.ts`): the follow, the effects' pushes and a resize leave it where
   *  they put it; in a deploy until the fight's start frames the board afresh, in a fight for `HOLD_MS` after the last touch (BATTLE-POLISH). */
  private manualCam = false;
  /** BATTLE-POLISH (`followCamRules.ts`): in a fight, a moved camera is the player's for a few seconds after their last touch (`camTouchAt`,
   *  real ms), then the follow glides it back (`camFreedAt`); and when each fighter was last in a blow and last cast its ultimate (battle ms),
   *  for its heat. */
  private camTouchAt: number | null = null;
  private camFreedAt: number | null = null;
  private lastBlow = new Map<number, number>();
  private lastUlt = new Map<number, number>();
  /** The fingers down on the board, and a pinch under way: the fingers' spread and the zoom it began at. */
  private touches = new Map<number, { x: number; y: number }>();
  private pinch: { d0: number; z0: number; mx: number; my: number } | null = null;
  private bbox = { x0: 0, x1: 0, y0: 0, y1: 0 };
  /** BIGGER-BOARD: the board's tiles alone (`layout`). */
  /** BATTLE-VISTA: the corners of the board's top surface (world px), which the land's painting's plateau is laid under. */
  private surface: Plateau = { left: [0, 0], top: [0, 0], right: [0, 0], bottom: [0, 0] };
  private tileBox = { x0: 0, x1: 0, y0: 0, y1: 0 };

  /** ULT-CAMERA: a show's frame (or a spell's glance) had the camera last frame, so its end is seen and the follow glides back; and the
   *  glance of a king's spell cast by hand (its view and the ms it has left). */
  private camFramed = false;
  private spellCam: { view: View; left: number } | null = null;

  /** ULT-CAMERA: the room a show's camera frames in: the safe rectangle and the follow's own zoom limits. */
  private camRoom(): Room {
    const lo = this.minZoom();
    return { w: this.safe.w, h: this.safe.h, base: this.scale, lo, hi: Math.max(lo, Math.min(FOLLOW_IN, 3 / this.scale)) };
  }

  /** ULT-CAMERA: a king's spell was cast by hand on a tile: a quick ease to frame its target and what it touches, and back (no dim, no
   *  slowdown). Not for a spell over the whole field, which has no one place to look at. */
  private glanceAt(id: SpellId, u: number, v: number): void {
    if (SPELLS[id].target !== 'tile') return;
    const ground = (x: number, y: number): Spot | null => {
      const t = tileAt(this.b.board, x, y);
      if (!t) return null;
      const [wx, wy] = at(x, y, t.h);
      return { x: wx, y: wy, tall: 0 };
    };
    const target = ground(u, v);
    if (!target) return;
    const tiles = spellTiles(this.b.board, id, u, v).map((p) => ground(p.u, p.v)).filter((x): x is Spot => !!x);
    const view = spellView(target, tiles, null, this.camRoom(), this.held?.zoom ?? this.tzoom);
    if (view) this.spellCam = { view, left: ULT_CAM.SPELL_MS };
  }

  /** The fight camera: frame the living fighters, zoomed in as far as fits, holding still for small moves. A manual pan pauses it for a few seconds. */
  private follow(dt: number): void {
    if (this.manualCam || performance.now() < this.pausedUntil) return;
    // (BATTLE-POLISH: the heat-weighted middle of the fighters in combat, zoomed out to keep every fight in view; `followCamRules.ts`)
    const b = this.b;
    const alive = b.units.filter((u) => u.alive);
    const foesOf = { hero: new Set<number>(), foe: new Set<number>() };
    for (const u of alive) (u.side === 'hero' ? foesOf.foe : foesOf.hero).add(tileKey(Math.round(u.u), Math.round(u.v)));
    // (SMART-CAMERA: what the picture held a moment ago counts for more, so the camera does not swing between two fights)
    const seen = this.held;
    const hw = seen ? this.safe.w / 2 / (this.scale * seen.zoom) : 0;
    const hh = seen ? this.safe.h / 2 / (this.scale * seen.zoom) : 0;
    const spots: SideSpot[] = [];
    for (const u of alive) {
      const s = this.sprites.get(u.id);
      if (!s) continue;
      // (in a duel the two are the fight from the first step of their walk-in)
      const engaged = !!b.duel || engagedAt(u.u, u.v, u.side === 'hero' ? foesOf.hero : foesOf.foe);
      const blow = this.lastBlow.get(u.id);
      const ult = this.lastUlt.get(u.id);
      let heat = heatOf({ engaged, sinceBlow: blow === undefined ? undefined : b.t - blow, sinceUlt: ult === undefined ? undefined : b.t - ult });
      if (!b.duel && heat >= FOLLOW.ENGAGED) {
        if (u.side === 'hero' && u.owner === undefined) heat *= SMART.HERO;
        if (isBoss(u.def)) heat *= SMART.BOSS;
        if (seen && Math.abs(s.x - seen.cx) < hw && Math.abs(s.y - seen.cy) < hh) heat *= SMART.KEPT;
      }
      spots.push({ x: s.x, y: s.y, tall: s.tall, engaged, heat, foe: u.side === 'foe', own: u.side === 'hero' && u.owner === undefined, boss: u.side === 'foe' && isBoss(u.def) });
    }
    // (DUEL-SHOW: the crowd round the ring kept in the picture, each too light to pull the middle off the two)
    if (b.duel) for (const c of this.duelShow.spots()) spots.push({ ...c, engaged: true, heat: 0.01, foe: true });
    // (never wider than the board's own width, never closer than a little over the layout's scale, so pixels stay a sensible size)
    const lo = this.minZoom();
    // (BIGGER-BOARD: set down on the board so the room shows board rather than sky; `followCamRules.ts`)
    const hi = Math.max(lo, Math.min(FOLLOW_IN, 3 / this.scale));
    const near = !!b.fall;
    const zoomOf = (tile: number) => combatZoom(this.safe.w, TW, this.scale, lo, near ? 4 / this.scale : hi, tile);
    // (SMART-CAMERA: fitted to the fight, close when it is close, and to the coming lines before they meet; a duel keeps its own fit, the two and the
    //  crowd round the ring (DUEL-SHOW), and THE FALL its one near zoom)
    const met = linesMet(spots);
    // (a hero shooting from the back and the wave's boss are part of the fight too, near or far: let go only if they will not fit)
    if (met && !near && !b.duel) {
      for (const s of spots) {
        if (s.engaged || s.heat >= FOLLOW.ENGAGED) continue;
        if (s.boss) Object.assign(s, { engaged: true, heat: FOLLOW.ENGAGED * SMART.BOSS });
        else if (s.own) Object.assign(s, { engaged: true, heat: SMART.BACK });
      }
    }
    const [zlo, zhi] = b.duel ? [lo, hi] : near ? [zoomOf(NEAR_TILE), zoomOf(NEAR_TILE)] : smartRange(met, zoomOf);
    const k = this.scale * zlo;
    const of = b.duel || near ? spots : (met ? fightThatFits : approach)(spots, this.safe.w / k, this.safe.h / k);
    const view = (from: number, to: number) => followView(of, this.safe.w, this.safe.h, this.scale, from, to, near ? undefined : this.tileBox);
    let want = view(zlo, zhi);
    if (!want) return;
    if (!b.duel && !near) {
      const z = steadyZoom(this.held?.zoom ?? null, want.zoom, this.closerFor, dt);
      this.closerFor = z.wanted;
      // (set down on the board at the zoom it is held at)
      if (z.zoom !== want.zoom) want = view(z.zoom, z.zoom)!;
    }
    this.held = this.held ? settle(this.held, want) : want;
    this.tx = this.held.cx;
    this.ty = this.held.cy;
    this.tzoom = this.held.zoom;
  }

  /** COMBAT-KING: the camera's aim for a lost wave: the king's feet just above the bench (the loss card holds the screen's middle), the king
   *  across the middle, at the zoom the fight ended on. Looks only. */
  private kneelShot(): void {
    const top = this.app.canvas.getBoundingClientRect().top;
    const target = $('panel').getBoundingClientRect().top - top - 16;
    const k = this.scale * this.zoom;
    const feet = this.kingField.feet();
    this.held = null;
    this.tx = feet.x;
    // (place() sets the screen's room middle on (cx, cy): the feet at `target` on the screen)
    this.ty = feet.y + (this.safe.y + this.safe.h / 2 - target) / k;
    // (THE FALL: his end is looked at: near, and in the middle)
    if (this.b.fall) {
      this.tzoom = 2.2 / this.scale;
      this.tx = feet.x + 26;
      this.ty = feet.y - 34;
    }
  }

  /** BATTLE-POLISH: a tick's blows and ultimates warm the fighters in them, for the follow. */
  private noteHeat(b: Battle, events: readonly BattleEvent[]): void {
    for (const e of events) {
      if (e.kind === 'hit' && !e.eidolon) {
        this.lastBlow.set(e.by, b.t);
        this.lastBlow.set(e.to, b.t);
      } else if (e.kind === 'skill') {
        const u = b.units.find((x) => x.id === e.by);
        if (u && whichCast(u, e.name) === 'ult') this.lastUlt.set(u.id, b.t);
      }
    }
  }

  /** The least zoom of the fight camera: the whole board across the room (the layout's scale upright is zoomed in past that). */
  private minZoom(): number {
    const { x0, x1 } = this.bbox;
    return Math.min(1, (this.safe.w - 20) / (x1 - x0) / this.scale);
  }

  /** The fight's top parts, each under the measured bottom of the ones above it (COMBAT-HUD, docs/notes/combat-hud.md): a twist's banner
   *  under the top bar, the spell row under that, then the boss's bar under the whole spell row as it is drawn now (one line, or two when
   *  a full row wraps the Auto pair: BATTLE-POLISH), and the synergies under the lowest. Run by `layout` and
   *  again whenever the spell row or the boss's bar changes size or shows (`watchTopHud`). Returns the bottom of the parts over the board
   *  before the boss's bar, and the boss's bar's bottom (with its gap). */
  private placeTopHud(): { below: number; barBottom: number } {
    // (as they rest: the top bar and the panel are slid off the screen for an Eidolon's film, and a bar laid by where they were then stood
    //  off the screen's top for the rest of the fight)
    const top = atRest($('top'));
    const bar = $('bossBar');
    // (a floor's twist banner sits under the top bar; the bar for a boss goes below it)
    const twist = $('twistBanner');
    twist.style.top = `${top.bottom + 2}px`;
    const below = twist.hidden ? top.bottom : twist.getBoundingClientRect().bottom + 2;
    // (the king's spell orbs sit under the top bar in a fight (BATTLE-HUD), over the board's sky)
    const row = $('hudSpells');
    row.style.top = `${below + 6}px`;
    // (the row's real bottom when it shows (the mana, the orbs and Auto, on one line); before the fight, when it is not drawn, a
    // single row's height)
    const drawn = row.getBoundingClientRect();
    const rowBottom = drawn.height > 0 ? Math.max(drawn.bottom, below + 6 + ORBS_ROW) : below + 6 + ORBS_ROW;
    // (HUD-EVEN: the row's pieces evenly spaced across the screen; and the tactic button's plaque hangs at the right just under the row,
    // in the Formation button's corner. The boss's bar, under the row too, stops short of the plaque, so it stays put when a boss comes)
    laySpellRow(row);
    // (COMBAT-KING: Advance stands on the left right above the War Horn (the panel's top edge, 10 px up; the horn 56 px tall; 8 px between),
    // or in the horn's own place on the panel's edge when no Eidolon is bound and the horn does not show; centred over the horn)
    const dock = this.tactics.dock;
    const panelTop = atRest($('panel')).top;
    const horn = this.eid.horn.root;
    const hornUp = !horn.hidden && horn.getBoundingClientRect().height > 0;
    const dockBottom = Math.round(innerHeight - panelTop + 10 + (hornUp ? HORN_PX + COLUMN_GAP : 0));
    dock.style.setProperty('--dock-bottom', `${dockBottom}px`);
    dock.style.setProperty('--dock-left', `${8 + (HORN_PX - TACTIC_PX) / 2}px`);
    // (ULT-MOVE: the Auto ultimates switch right above Advance, the same size and gap, centred over it; in Advance's place when it does
    // not show)
    const tacticBtn = $('tacticBtn');
    const tacticUp = !tacticBtn.hidden && tacticBtn.getBoundingClientRect().height > 0;
    this.ultDock?.style.setProperty('--ult-bottom', `${dockBottom + (tacticUp ? TACTIC_PX + COLUMN_GAP : 0)}px`);
    this.ultDock?.style.setProperty('--ult-left', `${8 + (HORN_PX - TACTIC_PX) / 2}px`);
    // (the boss's bar has the top's width again: nothing hangs in its right corner now)
    bar.style.right = '12px';
    bar.style.top = `${rowBottom + 4}px`;
    const barBottom = bar.hidden ? below : bar.getBoundingClientRect().bottom + 4;
    // (the row of active synergies and the combo bar sit under the bars during a fight)
    placeSynergies(bar.hidden ? rowBottom : barBottom);
    return { below, barBottom };
  }

  /** Lay the top parts out again whenever the spell row or the boss's bar changes size (a spell added, the
   *  fonts loading, the bar coming in), so the boss's bar never lies under Auto or the orbs; and set a toast and a quip clear again. */
  private watchTopHud(): void {
    if (typeof ResizeObserver !== 'function') return;
    let busy = false;
    const watch = new ResizeObserver(() => {
      if (busy) return;
      busy = true;
      this.placeTopHud();
      // (CAM-SAFE: the camera's room follows the parts over the board)
      this.measureSafeRect();
      // (a toast in the lane goes under the parts as they now stand, and a quip's bubble is set clear of them all: the spell row coming in
      // as the fight begins, the bar moving as the row changes)
      const lane = fightToastTop();
      if (lane !== undefined) for (const t of document.querySelectorAll<HTMLElement>('.toast.lane')) t.style.top = `${Math.round(lane)}px`;
      reclearQuip();
      busy = false;
    });
    // (the panel and the tactic button too: its fight rows and the button over them come in as the fight begins, and a quip
    // said at the deploy must clear them)
    for (const id of ['top', 'twistBanner', 'hudSpells', 'bossBar', 'panel', 'tacticBtn', 'tacticDock', 'ultDock']) watch.observe($(id));
    // (HUD-EVEN: the spell row's pieces come and go without the row changing size (a spell learnt, ULT's Auto showing once a hero has an
    // ultimate): lay it out again then)
    watchSpellRow($('hudSpells'), () => this.placeTopHud());
    // (CAM-SAFE: and every cover of the board, those made later (the combo bar as a fight starts) and those registered later too)
    this.watchCovers = () => coverElements().forEach((e) => watch.observe(e));
    this.watchCovers();
    onCamCover(() => {
      this.watchCovers();
      this.measureSafeRect();
    });
  }
  private watchCovers: () => void = () => {};

  /** CAM-SAFE: measure the room the player sees now (`snap`: the camera takes it at once, else it eases there). */
  private measureSafeRect(snap = false): void {
    if (typeof document === 'undefined') return;
    this.watchCovers();
    const L = colLeft();
    const r = measureSafe({ x0: L, y0: 0, x1: L + viewW(), y1: viewH() });
    this.safeTo = { x0: r.x0 - L, y0: r.y0, x1: r.x1 - L, y1: r.y1 };
    // (FIX-RUNS: and everything that lies over a deploy's board, the small controls too, for its own framing: `deployClear`)
    this.deployCovers = deployCoverBoxes().map((c) => ({ x0: c.x0 - L, y0: c.y0, x1: c.x1 - L, y1: c.y1 }));
    if (snap || reducedMotion()) this.safe = { x: this.safeTo.x0, y: this.safeTo.y0, w: this.safeTo.x1 - this.safeTo.x0, h: this.safeTo.y1 - this.safeTo.y0 };
  }

  /** CAM-SAFE: each frame the camera's room eases to the room last measured. */
  private easeSafe(dt: number): void {
    const s = this.safe;
    const to = this.safeTo;
    if (s.x === to.x0 && s.y === to.y0 && s.w === to.x1 - to.x0 && s.h === to.y1 - to.y0) return;
    const r = reducedMotion() ? to : easeRect({ x0: s.x, y0: s.y, x1: s.x + s.w, y1: s.y + s.h }, to, dt, EASE_MOVE_MS);
    const near = Math.abs(r.x0 - to.x0) + Math.abs(r.y0 - to.y0) + Math.abs(r.x1 - to.x1) + Math.abs(r.y1 - to.y1) < 0.5;
    const f = near ? to : r;
    this.safe = { x: f.x0, y: f.y0, w: f.x1 - f.x0, h: f.y1 - f.y0 };
  }

  /** Fit the board into the room the bench and the top bar leave: it is zoomed in and panned. */
  /** What the page's parts leave of the screen for the board, measured (`layout`): its top and its foot. The camera's room is measured with it. */
  private measurePage(): { head: number; foot: number } {
    this.box = null;
    const panel = $('panel').getBoundingClientRect();
    const { below, barBottom } = this.placeTopHud();
    const bar = $('bossBar');
    const head = bar.hidden ? below : barBottom - ORBS_ROW;
    // (RUNE-FLOAT 2: the runes float in a row over the board's foot; the board is fitted above it, so no hero's tile is under a rune, and is seen
    // through it below)
    const hover = $('runeBand').hidden ? null : $('runeHover').getBoundingClientRect();
    const foot = hover && hover.height ? Math.min(panel.top, hover.top) : panel.top;
    this.measureSafeRect(true);
    this.canvasBox();
    return { head, foot };
  }

  /** `seen`: the page as it was measured earlier in this frame; what has changed since is told by the browser (`watchTopHud`). */
  private layout(seen = this.measurePage()): void {
    this.weather.resize(this.app.screen.width, this.app.screen.height);
    const { head, foot } = seen;
    const area = { x: 0, y: head, w: viewW(), h: foot - head };
    const b = this.b.board;
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    const tops: { x: number; y: number }[] = [];
    for (let v = 0; v < b.d; v++)
      for (let u = 0; u < b.w; u++) {
        const h = tileAt(b, u, v)!.h;
        const [x, y] = at(u, v, h);
        x0 = Math.min(x0, x - TW / 2);
        x1 = Math.max(x1, x + TW / 2);
        // (room over the far tiles for the fighters standing on them)
        y0 = Math.min(y0, y - TH / 2 - 52);
        y1 = Math.max(y1, y + TH / 2 + h * HH + FOOT);
        // (BATTLE-VISTA: the tiles' tops, whose outer corners the painting's plateau is laid under)
        tops.push({ x, y });
      }
    this.surface = surfaceCorners(tops, TW, TH);
    const pad = 10;
    const fit = Math.min(3, (area.w - pad * 2) / (x1 - x0), (area.h - pad * 2) / (y1 - y0));
    const k = Math.min(3, fit * ZOOM);
    this.scale = k;
    this.world.scale.set(k);
    this.ghost.scale.set(k);
    this.area = area;
    // (BATTLE-VISTA: where the board's middle rests on the screen, which the depth's plateau is laid under)
    setVistaRest((this.safe.y + this.safe.h / 2) / viewH());
    const scenic = landmarkBounds(b, { rot: chainOf(this.run)?.[this.run.stage - 1]?.rot ?? 0, ou: 0, ov: 0, w: b.w, d: b.d });
    // (THE FALL: the keep's walls over its far edges are part of what is looked at)
    if (b.area === 'keep' || b.area === 'keepAfire') y0 -= 110;
    this.bbox = scenic ? { x0: Math.min(x0, scenic.x0), x1: Math.max(x1, scenic.x1), y0: Math.min(y0, scenic.y0), y1: Math.max(y1, scenic.y1) } : { x0, x1, y0, y1 };
    // (BIGGER-BOARD: the tiles alone, their far tops at y0, for the follow to set its view down on: not the scenery round them, nor the
    // room over the far tiles for the fighters' heads, which the fighters' own box keeps)
    this.tileBox = { x0, x1, y0: y0 + 52, y1 };
    // (a camera the player has moved stays put through a resize, kept over the board)
    if (this.manualCam) {
      this.clampCam();
      this.place();
    } else this.focus(true);
  }

  /** The zoom the player may use (`fightCam.ts`). */
  private camLimits(): { lo: number; hi: number } {
    return zoomLimits(this.minZoom(), this.scale);
  }

  /** The player zooms to `z` about a screen point (client px), the world under it held still or carried to `(tx, ty)`: the camera is theirs now. */
  private zoomTo(z: number, sx: number, sy: number, tx = sx, ty = sy): void {
    if (this.fall && this.b.phase === 'deploy') return;
    const midX = colLeft() + this.safe.x + this.safe.w / 2;
    const midY = this.safe.y + this.safe.h / 2;
    const k0 = this.scale * this.zoom;
    const c = zoomAbout(this.cx, this.cy, k0, this.scale * z, sx - midX, sy - midY, tx - midX, ty - midY);
    this.takeCam();
    this.zoom = this.tzoom = z;
    this.cx = this.tx = c.cx;
    this.cy = this.ty = c.cy;
    this.clampCam();
    this.place();
  }

  /** The player has moved the camera: the follow and the pushes let it be (in a fight for a few seconds after the last touch; an intro or a
   *  reveal in progress ends). */
  private takeCam(): void {
    if (this.intro) this.endIntro();
    this.manualCam = true;
    this.camTouchAt = performance.now();
    this.camFreedAt = null;
    this.held = null;
    this.push = null;
    this.destinationReveal = null;
  }

  /** Send the camera to the heroes' rows (deploying) or the middle of the board (fighting). */
  private focus(snap = false): void {
    const { x0, x1, y0, y1 } = this.bbox;
    const b = this.b.board;
    const rows = this.b.phase === 'deploy' ? this.deployFrame() : null;
    if (rows) {
      // (deploying: the placement rows, framed close; the zoom is left where it is and eases in, `deployEase`, DEPLOY-ZOOM)
      this.tx = rows.cx;
      this.ty = rows.cy;
      this.held = null;
      if (snap) {
        this.cx = this.tx;
        this.cy = this.ty;
      }
      this.clampCam();
      this.place();
      return;
    } else if (this.b.phase === 'deploy') {
      let sx = 0;
      let sy = 0;
      let n = 0;
      for (let v = 0; v < b.d; v++)
        if (isDeployTile(v, b.d)) {
          const [x, y] = at(Math.floor(b.w / 2), v, tileAt(b, Math.floor(b.w / 2), v)?.h ?? 0);
          sx += x;
          sy += y;
          n++;
        }
      this.tx = sx / n;
      this.ty = sy / n;
    } else {
      this.tx = (x0 + x1) / 2;
      this.ty = (y0 + y1) / 2;
    }
    this.held = null;
    this.tzoom = this.zoom = 1;
    if (snap) {
      this.cx = this.tx;
      this.cy = this.ty;
    }
    this.clampCam();
    this.place();
  }

  /** The tops of the tiles a hero may be placed on, in world px (the deploy camera frames them; BIGGER-BOARD's tool checks they are all
   *  on the screen). */
  private placementTops(): Top[] {
    const b = this.b.board;
    const tops: Top[] = [];
    for (let v = 0; v < b.d; v++)
      if (isDeployTile(v, b.d))
        for (let u = 0; u < b.w; u++) {
          const t = tileAt(b, u, v);
          if (!standable(t)) continue;
          const [x, y] = at(u, v, t.h);
          tops.push({ x, y });
        }
    return tops;
  }

  /** The deploy camera's view (DEPLOY-ZOOM, `deployCam.ts`): the tiles a hero may be placed on, framed as close as fits; null for none. */
  private deployFrame(): View | null {
    const box = deployBox(this.placementTops());
    if (!box) return null;
    const { lo, hi } = this.camLimits();
    // (FIRST-FIVE: set down on the board, the rows comfortably inside, rather than centred on them with the void beyond the near edge)
    const fit = deployFit(deployView(box, this.safe.w, this.safe.h, this.scale, lo, hi), box, this.bbox, this.safe.w, this.safe.h, this.scale, lo);
    // (FIX-RUNS: and moved until nothing of the page lies over a placement tile or a hero on one, the king in sight where there is room:
    // worked out once for each board and each layout of the page, not each frame)
    const key = [fit.cx, fit.cy, fit.zoom, this.scale, lo, this.safe.x, this.safe.y, this.safe.w, this.safe.h, ...this.deployCovers.flatMap((c) => [c.x0, c.y0, c.x1, c.y1]), settings().kingField !== false].join();
    if (this.clearFor?.board !== this.b.board || this.clearFor.key !== key) {
      const at = KingField.restOn(this.b.board);
      const c = kingCover(at.x, at.y);
      const { x, y, w, h } = this.safe;
      this.clearFor = { board: this.b.board, key, view: deployClear(fit, { tops: this.placementTops(), covers: this.deployCovers, room: { x0: x, y0: y, x1: x + w, y1: y + h }, mid: { x: x + w / 2, y: y + h / 2 }, king: settings().kingField !== false ? { x0: c.x, y0: c.y, x1: c.x + c.w, y1: c.y + c.h } : null, base: this.scale, lo }) };
    }
    return this.clearFor.view;
  }
  private clearFor: { board: Battle['board']; key: string; view: View } | null = null;
  private deployCovers: Rect[] = [];

  /** FIX-RUNS: whether the king stands before a hero of the player's (deploying or fighting), or before the tile a held or chosen one would
   *  be set on. Not while he acts in a fight's march or its end. */
  private kingInTheWay(): boolean {
    const b = this.b;
    if ((b.phase !== 'deploy' && b.phase !== 'fight') || !this.kingField.root.visible || this.chain.active) return false;
    const z = this.kingField.root.zIndex;
    const spot = (u: number, v: number): { x: number; y: number; before: boolean } => {
      const [x, y] = at(u, v, tileAt(b.board, Math.round(u), Math.round(v))?.h ?? 0);
      return { x, y, before: z > depth(u, v) };
    };
    const spots = b.units.filter((u) => u.side === 'hero' && u.alive && u.u >= 0).map((u) => spot(u.u, u.v));
    if (b.phase === 'deploy' && this.hover && this.drag?.moved) spots.push(spot(this.hover[0], this.hover[1]));
    // (a hero chosen with a tap: any free tile may be the next tap's, so those behind him show)
    // (and so is it while one is held, or waits on the bench: every free tile a hero may be set on shows through him)
    const choosing = b.phase === 'deploy' && ((this.drag && !this.drag.pan && this.drag.id && this.drag.moved) || (this.chosen !== null && !this.onBoard(this.chosen)) || this.benchWaiting() > 0);
    if (choosing) for (let v = 0; v < b.board.d; v++) if (isDeployTile(v, b.board.d)) for (let u = 0; u < b.board.w; u++) if (standable(tileAt(b.board, u, v)) && !unitAt(b, u, v)) spots.push(spot(u, v));
    const feet = this.kingField.feet();
    return kingHides(feet.x, feet.y, spots);
  }

  /** Each frame of a deploy: the camera eases in on the placement rows (a cut with reduced motion), unless the player has taken it, or an
   *  intro, the march, a reveal or the look along the road has it (DEPLOY-ZOOM). */
  private deployEase(dt: number): void {
    if (this.manualCam || this.intro || this.chain.active || this.destinationReveal || this.survey || this.drag?.pan) return;
    const v = this.deployFrame();
    if (!v) return;
    this.tx = v.cx;
    this.ty = v.cy;
    this.tzoom = v.zoom;
    if (reducedMotion()) {
      this.zoom = v.zoom;
      this.cx = v.cx;
      this.cy = v.cy;
    } else this.zoom = easeTo(this.zoom, v.zoom, dt, EASE_ZOOM_MS);
  }

  /** What the camera may reach: the fight's board, and any road behind it to look back along. */
  private reachBox(): { x0: number; x1: number; y0: number; y1: number } {
    const b = this.bbox;
    const c = this.chain?.box();
    return c ? { x0: Math.min(b.x0, c.x0), x1: Math.max(b.x1, c.x1), y0: Math.min(b.y0, c.y0), y1: Math.max(b.y1, c.y1) } : b;
  }

  /** The camera stands back over the whole road (a view for looking along it). */
  private standBack(dt: number): void {
    const r = this.reachBox();
    this.tx = (r.x0 + r.x1) / 2;
    this.ty = (r.y0 + r.y1) / 2;
    this.tzoom = Math.min(1, this.safe.w / (r.x1 - r.x0 + 40) / this.scale, this.safe.h / (r.y1 - r.y0 + 40) / this.scale);
    this.zoom = easeTo(this.zoom, this.tzoom, dt, EASE_ZOOM_MS);
  }

  /** Keep the camera over the board: no scrolling past its edge, and a board that fits stays centred. */
  private clampCam(): void {
    // (FIX-RUNS: a deploy's own framing is already where it must be (`deployClear`); the edge's limits are for the player's pans)
    if (this.b.phase === 'deploy' && !this.manualCam && !this.intro && !this.chain.active && !this.survey && !this.destinationReveal) return;
    const { x0, x1, y0, y1 } = this.reachBox();
    const hw = this.safe.w / 2 / (this.scale * this.zoom);
    const hh = this.safe.h / 2 / (this.scale * this.zoom);
    const lim = (c: number, lo: number, hi: number, half: number, slack = 0) =>
      hi - lo <= half * 2 ? Math.min((lo + hi) / 2 + slack, Math.max((lo + hi) / 2 - slack, c)) : Math.min(hi - half + slack, Math.max(lo + half - slack, c));
    // (up and down there is some give past the board's edge, so any row can be dragged clear of the bench and the top bar)
    const give = hh * 0.45;
    this.cx = lim(this.cx, x0, x1, hw);
    this.cy = lim(this.cy, y0, y1, hh, give);
    this.tx = lim(this.tx, x0, x1, hw);
    this.ty = lim(this.ty, y0, y1, hh, give);
  }

  /** Put the world where the camera says, and slide the backdrop's layers a little the other way. */
  /** MARCH-STUTTER: the canvas's box on the page, measured once and kept until the page is laid out again (`layout`, a resize). The
   *  canvas is fixed to the window (`#stage`), so nothing else moves it; asked every frame (the runes' orbits, the vista's lock), the
   *  page's layout was worked out afresh in the frame after each change to the page (the bench, the runes' row, a toast), up to a
   *  hundred and fifty ms of a slowed phone's frame in the deploy. */
  private box: { left: number; top: number; width: number; height: number } | null = null;
  private canvasBox(): { left: number; top: number; width: number; height: number } {
    if (this.box) return this.box;
    const r = this.app.canvas.getBoundingClientRect();
    const box = { left: r.left, top: r.top, width: r.width, height: r.height };
    // (an empty box (the canvas not laid out yet) is not kept)
    if (box.width > 0) this.box = box;
    return box;
  }

  private place(): void {
    const k = this.scale * this.zoom;
    this.world.scale.set(k);
    // (CAM-SAFE: the camera's point at the middle of the room the player sees, clear of the bars and the spells)
    this.baseX = Math.round(this.safe.x + this.safe.w / 2 - this.cx * k);
    this.baseY = Math.round(this.safe.y + this.safe.h / 2 - this.cy * k);
    this.world.position.set(this.baseX + this.fx.shakeX, this.baseY + this.fx.shakeY);
    const { x0, x1, y0, y1 } = this.bbox;
    const fx = x1 > x0 ? (this.cx - (x0 + x1) / 2) / (x1 - x0) : 0;
    const fy = y1 > y0 ? (this.cy - (y0 + y1) / 2) / (y1 - y0) : 0;
    // (BATTLE-VISTA: the depth below follows the zoom too, a part as much, from the widest the player may pinch out to)
    panBackdrop(fx, fy, this.zoom / this.camLimits().lo);
    // (a land's painting is locked to the board: its plateau under the board's tiles)
    {
      // (in the page's px: the canvas's own place and its size against the stage's, which a frame on it does not move)
      const c = this.canvasBox();
      const r = (c.width || this.app.screen.width) / this.app.screen.width;
      lockVista(k * r, c.left + this.baseX * r, c.top + this.baseY * r, this.surface);
    }
    // (the labels may use the board's room on the screen, in world px)
    const w = this.world;
    this.boardView.cull(this.fx.view = { x0: (0 - w.x) / k + 4, x1: (viewW() - w.x) / k - 4, y0: (this.area.y - w.y) / k + 4, y1: (this.area.y + this.area.h - w.y) / k });
  }

  /** A world point on the page, in client px (the canvas's own place and the world's scale and position). */
  private toClient(wx: number, wy: number): { x: number; y: number } {
    // (EIDOLON-JOIN: under a film call the picture stands still in its place: its kept box, not one asked for on the strike's frame, which had
    //  the whole page laid out there and then. Any other call may be moving the picture on the page as it asks)
    const r = this.eid?.staged ? this.canvasBox() : this.app.canvas.getBoundingClientRect();
    const k = r.width / this.app.screen.width;
    const w = this.world;
    return { x: r.left + (w.x + wx * w.scale.x) * k, y: r.top + (w.y + wy * w.scale.y) * k };
  }

  /** The tile under a point on the screen (the nearest column's top or side). */
  private tileAtScreen(sx: number, sy: number): [number, number] | null {
    const b = this.b.board;
    const wx = (sx - colLeft() - this.world.x) / this.world.scale.x;
    const wy = (sy - this.world.y) / this.world.scale.y;
    // (the nearest column under the point wins: a column in front hides the tops behind it)
    let best: [number, number] | null = null;
    let nearest = -Infinity;
    for (let v = 0; v < b.d; v++)
      for (let u = 0; u < b.w; u++) {
        const t = tileAt(b, u, v)!;
        const [x, y] = at(u, v, t.h);
        const dx = Math.abs(wx - x) / (TW / 2);
        if (dx > 1) continue;
        // (the top, or the column's sides below its top's left and right edges)
        const hit = dx + Math.abs(wy - y) / (TH / 2) <= 1 || (wy > y && wy < y + (TH / 2) * (1 - dx) + t.h * HH + FOOT);
        if (hit && depth(u, v) > nearest) {
          nearest = depth(u, v);
          best = [u, v];
        }
      }
    return best;
  }

  /** UNIT-INFO: any unit standing under a point on the screen (the nearest in front), for the hold's card. */
  private unitAtScreen(sx: number, sy: number): Unit | undefined {
    const wx = (sx - colLeft() - this.world.x) / this.world.scale.x;
    const wy = (sy - this.world.y) / this.world.scale.y;
    const live = this.b.units.filter((x) => x.alive).sort((a, c) => c.u + c.v - (a.u + a.v));
    for (const u of live) {
      const s = this.sprites.get(u.id);
      if (s && Math.abs(wx - s.x) < 16 * Math.max(1, u.size ?? 1) && wy < s.y + 6 && wy > s.y - s.tall) return u;
    }
    return undefined;
  }

  /** HERO-LIVE-STATS: the fielded hero nearest a tap on the board, within a forgiving reach of its body (a small hero in a crowd can be
   *  picked), or none. The fallen are pickable too: a fallen hero's panel says when a life raises it. */
  private heroAtTap(sx: number, sy: number): Unit | undefined {
    const wx = (sx - colLeft() - this.world.x) / this.world.scale.x;
    const wy = (sy - this.world.y) / this.world.scale.y;
    const marks = this.b.units.filter(pickable).flatMap((u) => {
      const s = this.sprites.get(u.id);
      return s && s.root.visible ? [{ id: u.id, x: s.x, y: s.y - s.tall * 0.45, r: Math.max(18, s.tall * 0.75) }] : [];
    });
    const id = nearestMark(marks, wx, wy);
    return id === null ? undefined : this.b.units.find((u) => u.id === id);
  }

  /** UNIT-INFO: the hold has fired on unit `u`: the drag it began is let go where it was, and its card opens (a pure read of the unit). */
  private openInfo(u: Unit): void {
    if (this.drag) {
      this.drag = null;
      this.endDrag();
    }
    const h = u.side === 'hero' && u.tag !== undefined ? heroOf(this.run, u.tag) : undefined;
    const grade = u.grade ?? 1;
    const sprite = h ? portrait(lookSheet(h.kind, heroRank(this.meta, h.kind), h.grade), 48, h.grade) : portrait(u.look ?? UNITS[u.def].sheet, 48, u.side === 'hero' ? grade : 1);
    // (HUD-FACES: a hero of the party, or a guest, shows its painted face, its awakened form's once awakened)
    // (FOE-HIRES: a foe with a painting shows its painted face)
    const pic = h ? heroFace(h.kind, awakenedOf(this.meta, h.kind), 96, sprite) : u.side === 'foe' && !u.look ? foeFace(u.def, 48, sprite) : sprite;
    // (GUEST-HERO: a guest the player does not own reads none of its kind's lasting talents or gear; a guest wears a GUEST tag)
    this.info.open(infoOf(this.b, u, { meta: h?.guest && !guestOwned(this.meta, h) ? undefined : this.meta, gear: h?.gear, autoUlt: this.ultAutoOn(), runes: h && !h.guest ? this.run.runes?.worn[h.kind] : undefined }), pic, !!h?.guest);
    play('tap');
  }

  /** UNIT-INFO: the card of a bench hero: the one on the board if it stands there, else as it would be placed. */
  private openBenchInfo(id: number): void {
    const on = this.b.units.find((x) => x.side === 'hero' && x.tag === id);
    const h = heroOf(this.run, id);
    if (on || !h) return on ? this.openInfo(on) : undefined;
    this.openInfo(previewUnit(this.b, h.kind, this.boostFor(h), id));
  }

  /** The placed hero under a point on the screen. */
  private heroAtScreen(sx: number, sy: number): string | null {
    const wx = (sx - colLeft() - this.world.x) / this.world.scale.x;
    const wy = (sy - this.world.y) / this.world.scale.y;
    const heroes = this.b.units.filter((x) => x.side === 'hero').sort((a, c) => c.u + c.v - (a.u + a.v));
    for (const h of heroes) {
      const s = this.sprites.get(h.id);
      if (s && Math.abs(wx - s.x) < 16 && wy < s.y + 6 && wy > s.y - s.tall) return String(h.tag);
    }
    return null;
  }

  /** The screen box of the blue tiles the heroes go on (for a tip to point at). */
  private deployBox(): Box | null {
    const b = this.b.board;
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let v = 0; v < b.d; v++)
      for (let u = 0; u < b.w; u++) {
        const t = tileAt(b, u, v);
        if (!isDeployTile(v, b.d) || !t || !standable(t)) continue;
        const [x, y] = at(u, v, t.h);
        x0 = Math.min(x0, x - TW / 2);
        x1 = Math.max(x1, x + TW / 2);
        y0 = Math.min(y0, y - TH / 2);
        y1 = Math.max(y1, y + TH / 2);
      }
    if (x0 > x1) return null;
    // (FIRST-HOUR: the world's own scale, which carries the deploy zoom; `this.scale` alone put the tip's box beside the tiles)
    const k = this.world.scale.x;
    return { x: this.world.x + x0 * k, y: this.world.y + y0 * k, w: (x1 - x0) * k, h: (y1 - y0) * k };
  }

  /** The screen box of a fighter on the board (for a tip to point at), or null if it has gone. */
  private spriteBox(id: number): Box | null {
    const s = this.sprites.get(id);
    if (!s || !s.root.visible) return null;
    const k = this.world.scale.x;
    const h = s.tall * k;
    return { x: this.world.x + s.x * k - 20, y: this.world.y + s.y * k - h, w: 40, h };
  }

  /* -------------------------------------------------------------- input */

  /** The fight's hero rows (`fightHud.ts`, BATTLE-HUD): a row a hero, its skills and its ultimate's glow (a tap fires it), and the Auto switch,
   *  which sits by the king's spell orbs under the top bar. */
  private hud!: FightHud;
  /** DEPLOY-INSPECT (docs/notes/deploy-inspect.md): the hero chosen on the deploy screen, read in the fight's own stats panel, and the key of
   *  what it last showed. */
  private inspect!: HeroLivePanel;
  private inspectKey = '';
  /** The ultimates' moments (`ultMoment.ts`, ULT-CUTIN): the slash, the name and the dim, the fight held while they play. */
  private ultm!: UltMoments;
  private duelShow!: DuelShow;
  /** A boss's signature attack's cut-in (`bossMoment.ts`, BOSS-BIG). */
  private bossm = new BossMoments();
  /** EIDOLON-EPIC: a boss's cut-ins (its signature's warning, its change of form) held back while an Eidolon's call plays. */
  private afterCall: BattleEvent[] = [];
  /** The Nemesis War, phase 3: the taunt cut-ins before a nemesis's first wave of a run (`tauntCut.ts`), and the nemeses each run (by its
   *  seed) has already been shown. */
  private taunts = new TauntCuts();
  private taunted = new Map<number, Set<number>>();
  /** EIDOLON-CHAINS: a piece a quest battle's win found, shown once its beat after has played. */
  private pendingPiece: PieceFound | null = null;
  /** QUEST-COMPLETE: a part of an Eidolon chain is done (its piece found): the Quest complete card for the part, whose "See the piece"
   *  goes on to the piece's own card (as it showed before); Close leaves it for the Pact Gallery. */
  private showPartDone(piece: PieceFound, onClose?: () => void): void {
    const pieceCard = (): void => showPieceCard(piece, { next: nextWords(this.meta, piece), ...(onClose ? { onClose } : {}) });
    const chain = eidolonChainOf(piece.chain);
    const goal = chain?.parts[piece.part]?.goal;
    const view = chain ? chainPartView(chain, piece.part, this.meta.unlocked, goal?.kind === 'battle' ? this.meta.quests?.how?.[goal.battle] : undefined) : undefined;
    // (DUCHESS-EIDOLON: a part of hers done: the next thing in the straw is found as its card closes)
    const after = onClose;
    if (chain?.noGiver) onClose = () => void this.home.chainFound(chain, piece.part + 1).then(after);
    if (!view) return pieceCard();
    let on = false;
    openQuestComplete(view, { face: pieceSigil(piece.piece), onNext: () => ((on = true), pieceCard()), onClose: () => queueMicrotask(() => !on && onClose?.()) });
  }
  /** EIDOLONS: the War Horn in the fight and at the camp, and the Eidolon's call (`eidolonCall.ts`). */
  private eid!: EidolonCall;
  private tactics!: TacticsView;
  /** ULT-MOVE: the box at the bottom left, over the tactic button, that holds the Auto ultimates switch in a fight. */
  private ultDock!: HTMLDivElement;
  /** Whether the heroes' ultimates fire on their own: the player's Auto switch, and always under auto-replay. */
  /** ULT-EPIC 2: a show is holding the fight to x1 (the speed button says so). */
  private speedShown = false;
  private ultAutoOn(): boolean {
    return !!this.auto || (!!this.meta.ultAuto && !this.autoHeld.ults);
  }
  /** QUEST-POSSIBLE: the Auto switches a taken quest holds off for this fight (the player's own setting is left as it is). */
  private autoHeld: AutoHold = {};
  /** Tell the battle what Auto covers (AUTO-CAST). KING-FIRST 6 (hand casting, the owner's rule "no auto cast"): in a fight the player
   *  plays, the king's spells are cast by the player's hand alone, and Auto covers the heroes' ultimates only.
   *  AUTO-PLAY-CASTS (the owner: "in auto play, ultimates and spells are automatic"): under an auto-replay the game plays the waves, so it
   *  casts them too: the king's spells (his cast list) by the chooser, at the good hand-casting player's pace (`GOOD_REACT`,
   *  `GOOD_CASTS`), and every ultimate on its own (`ultAutoOn`). Called every frame: the chooser's own state is left as it is. */
  private setAutoOn(b: Battle): void {
    b.autoUlt = this.ultAutoOn();
    if (!this.auto) {
      b.autoSpells = undefined;
      b.autoReact = undefined;
      b.autoCasts = undefined;
      return;
    }
    b.autoSpells ??= kingCastList(this.meta, settings().ruler);
    b.autoReact = GOOD_REACT;
    b.autoCasts = GOOD_CASTS;
  }
  /** The Auto button as the save and the replay have it. */
  private showAuto(): void {
    this.hud.setAuto(this.ultAutoOn(), anyUltimate(this.b));
  }

  private wire(): void {
    // (UNIT-INFO: the hold's ring and the info card, which covers the bottom panel: the deploy's bench and buttons wait under it)
    this.hold = new HoldPress();
    this.setUpRunes();
    this.info = new UnitInfoCard();
    this.hud = new FightHud($('fightHud'), {
      // (ULT-BAR: an ultimate full, or fired by Auto before it showed full: a bright chime with the row's flare)
      onUltFlare: () => { if (!document.body.classList.contains('inspectPaused')) play(ULT_FLARE_CUE); },
      equipmentStep: (kind) => awakenedOf(this.meta, kind),
      onAuto: (on) => {
        this.meta.ultAuto = on;
        saveMeta(this.meta);
        this.setAutoOn(this.b);
        // (HOLD-SOUND: the Auto button says which way it was flipped)
        play(on ? 'autoStart' : 'autoStop');
      },
      autoOn: () => this.ultAutoOn(),
      useOf: (kind, key) => useOf(this.meta, kind, key),
      // (WAVE-DELAY: measured twice a second at most, as the goat's place is: a banner at every cast was a layout at every cast)
      dockTop: () => {
        const now = performance.now();
        if (now - this.goatAt.t > 500) this.goatAt = { t: now, top: $('panel').getBoundingClientRect().top };
        return this.goatAt.top;
      },
      ultFull: (id) => fullScene(settings().ultFull && this.b.fall?.risen === undefined, this.ultAutoOn()) && this.ultm.took(id),
      ultArt: (u) => heroArtUrl(u.def, awakenedOf(this.meta, u.def)),
      // (HERO-LIVE-STATS: the picked hero's tally, and its XP into its lasting level, with what this fight has earned it so far)
      statOf: (id) => this.stats?.find((s) => s.id === id),
      // (RUN-TALLY: the whole run so far, by the hero's kind, and the runes it wears, read only mid-fight)
      runOf: (u) => ({ before: this.runBefore[u.def], label: this.runTallyLabel() }),
      wornOf: (u) => (this.run.runes && !heroOf(this.run, u.tag ?? -1)?.guest ? this.run.runes.worn[u.def] : undefined),
      // (FIX-PAID 2: what the fight will really pay it, by the settle's own sum: `fightPay.ts`)
      xpOf: (u) => liveXp(this.meta, this.run, this.b, u),
    });
    // (DEPLOY-INSPECT: the same panel on the deploy screen, in the bench's place above the buttons; "‹ Back" lets the hero go)
    this.inspect = new HeroLivePanel({
      back: '‹ Back',
      equipmentStep: (kind) => awakenedOf(this.meta, kind),
      // (RUN-TALLY: a worn rune taken off from the panel, back to the bag, as RUNE-FLOAT's drag-off does)
      onTakeOff: (id) => {
        const h = this.chosen !== null ? heroOf(this.run, Number(this.chosen)) : undefined;
        if (h) this.runeFloat.takeOff(h.kind, id);
      },
      // (the same question as a hero dropped on the recycle medallion)
      onRecycle: () => this.chosen !== null && this.recycleDropped(this.chosen),
      onClose: () => {
        this.chosen = null;
        this.lightChosen();
        this.syncInspect(true);
      },
    });
    this.inspect.el.id = 'deployLive';
    $('fightHud').after(this.inspect.el);
    this.ultm = new UltMoments({
      // (ULT-EPIC: through the world's own scale, so the light stays on the fighters while the camera leans in)
      anchor: (id) => {
        const s = this.sprites.get(id);
        return s && s.root.visible ? this.toClient(s.x, s.y - s.tall * 0.45) : null;
      },
      tile: (u, v) => {
        const t = tileAt(this.b.board, u, v);
        return t ? this.toClient(...at(u, v, t.h)) : null;
      },
      art: (u) => heroArtUrl(u.def, awakenedOf(this.meta, u.def)),
      fx: this.fx,
      busy: () => this.eid.playing,
      // (ULT-SHOW: the showcase stages the real sprites, and the save counts the full moments seen)
      sprite: (id) => this.sprites.get(id),
      world: (u, v) => {
        const t = tileAt(this.b.board, u, v);
        return t ? at(u, v, t.h) : null;
      },
      seen: (kind) => seenOf(this.meta, kind),
      toClient: (x, y) => this.toClient(x, y),
      room: () => ({ room: this.camRoom(), held: this.held?.zoom ?? this.tzoom }),
      saw: (kind) => {
        noteSeen(this.meta, kind);
        saveMeta(this.meta);
      },
    });
    // (DUEL-SHOW: the duel's walk-in, its crowd, its one bar and its end, drawn beside the board's own fighters)
    this.duelShow = new DuelShow({
      root: this.boardView.root,
      sprite: (id) => this.sprites.get(id),
      anchor: (s) => {
        if (!s.root.visible || this.homeUp) return null;
        const box = s.root.getBounds();
        const r = this.app.canvas.getBoundingClientRect();
        const k = r.width / this.app.screen.width;
        return { x: r.left + ((box.minX + box.maxX) / 2) * k, y: r.top + box.minY * k };
      },
      awaken: (kind) => awakenedOf(this.meta, kind),
    });
    // (the Auto ultimates switch: ULT-MOVE (docs/notes/ult-move.md; the owner: "The auto ultimate button should be on the bottom left above
    // tactics") stands it at the bottom left, on top of the column of the horn and the tactic button, in a box of its own the page sets
    // (`placeTopHud`); before, it stood alone in the top row)
    this.ultDock = document.createElement('div');
    this.ultDock.id = 'ultDock';
    this.ultDock.append(this.hud.autosEl);
    document.body.append(this.ultDock);
    this.setUpFan();
    // (the party's tactic: the button under Auto in the fight, which cycles the tactic mid-fight, and the prep screen's Formation button;
    // docs/notes/tactics.md, docs/notes/tactics-overview.md)
    this.tactics = new TacticsView({
      pick: (t) => {
        pickTactic(this.meta, this.run.mode, t);
        saveMeta(this.meta);
      },
      // (the formations open with Auto place, the owner's answer; the shape is read from where the heroes stand)
      formationsOpen: () => autoPlaceOpen(this.meta),
      formation: () => formationOf(this.b.board.d, this.b.units.filter((u) => u.alive && u.side === 'hero' && !UNITS[u.def].summon).map((u) => ({ id: u.id, kind: u.def, u: u.u, v: u.v })), pickedFormation(this.meta.formations, this.run.mode))?.kind,
      picked: () => pickedFormation(this.meta.formations, this.run.mode),
      // (BATTLE-FEEL round 3: whether the heroes placed could make a shape, so the button can say when they cannot)
      fits: (f) => shapeFits(this.b.board, this.placedKinds(), f),
      placed: () => this.placedKinds().length,
      arrange: (f) => this.arrangeFormation(f),
    });
    // (EIDOLONS: the War Horn, and the call's cinematic over the board)
    this.eid = new EidolonCall({
      meta: () => this.meta,
      auto: () => this.ultAutoOn(),
      // (ULT-CAMERA: the room the player really sees, on the page: the call's strike is framed in it)
      safe: () => {
        // (by the canvas's own place in the layout, which a frame on it does not move)
        const c = this.app.canvas;
        const k = (c.offsetWidth || this.app.screen.width) / this.app.screen.width;
        return { x0: c.offsetLeft + this.safe.x * k, y0: c.offsetTop + this.safe.y * k, x1: c.offsetLeft + (this.safe.x + this.safe.w) * k, y1: c.offsetTop + (this.safe.y + this.safe.h) * k };
      },
      save: () => saveMeta(this.meta),
      fx: this.fx,
      anchor: (id) => {
        const s = this.sprites.get(id);
        return s && s.root.visible ? this.toClient(s.x, s.y - s.tall * 0.45) : null;
      },
      tile: (u, v) => {
        const t = tileAt(this.b.board, u, v);
        return t ? this.toClient(...at(u, v, t.h)) : null;
      },
      toss: (id, px) => {
        const sp = this.sprites.get(id);
        if (sp) sp.toss = px;
      },
      // (EIDOLON-RESTAGE: the blow after a film, drawn in the board's own picture, and the fighters it throws)
      pixi: () => ({ stage: this.app.stage, world: this.world }),
      pose: (id, t) => {
        const sp = this.sprites.get(id);
        if (sp) sp.thrown = t;
      },
      copy: (id) => {
        const sp = this.sprites.get(id);
        if (!sp) return null;
        const c = new Sprite();
        sp.mirrorBody(c);
        return c;
      },
      // (EIDOLON-EPIC: a point of the ground, fractional tiles and off the board too, at the height of the tile nearest it)
      ground: (u, v) => {
        const bd = this.b.board;
        const t = tileAt(bd, Math.max(0, Math.min(bd.w - 1, Math.round(u))), Math.max(0, Math.min(bd.d - 1, Math.round(v))));
        return this.toClient(...at(u, v, t?.h ?? 0));
      },
      // (a hero standing answers the strike with a line of its own: the owner's "lines")
      begun: (id) => id === 'duchess' && this.goat.stayAway(),
      cheer: (b, text) => {
        const hero = b.units.find((u) => u.side === 'hero' && u.alive && !UNITS[u.def].summon);
        const at = hero && this.anchorOfKind(hero.def);
        if (at && settings().quips) showQuip(at, text, { who: heroName(hero.def), hold: 3200 });
      },
      stage: () => this.app.canvas,
      // (HORN-QUIET: the horn came or went: Advance and the Auto switch are laid over it, or back in its place)
      hornLaid: () => this.placeTopHud(),
    });
    // (HORN-CORNER: the War Horn rides on the panel's top edge at the right: the board's bottom-right corner in a fight, out of the spell
    // row, which then keeps to one line; the camera frames the fight clear of it)
    $('panel').append(this.eid.horn.root);
    registerCamCover(HORN_CORNER);
    const canvas = this.app.canvas;
    canvas.addEventListener('pointerdown', (e) => {
      // (FIX-RUNS: the boss's scene is about to begin: the board and the bench wait for it, `bossComing`)
      if (this.intro && !this.intro.started) return e.preventDefault();
      // (HERO-LIFT: while a hero is lifted, a tap on the board, the veil or the hero, only puts it back and closes its stats)
      if (tapClosesLift(!!this.lift && this.lift.out === null)) {
        e.preventDefault();
        return this.closeLifted();
      }
      // (two fingers on the board pinch it: any drag the first began is let go where it was, FIGHT-FIXES)
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.touches.size === 2) return this.startPinch();
      if (this.touches.size > 2 || this.pinch) return;
      if (this.drag) return;
      // (RUNE-FLOAT: a press on a stone circling a hero takes up that rune, to drag it off, onto another hero or onto a rune; a tap opens
      // the hero's sockets)
      const worn = this.b.phase === 'deploy' && !this.auto && this.run.runes ? this.runeOrbit.hit(e.clientX, e.clientY) : undefined;
      if (worn !== undefined) {
        this.touches.delete(e.pointerId);
        return this.runeFloat.pressWorn(e, worn);
      }
      // (a drag that begins on a placed hero moves the hero; anywhere else it pans the board)
      const id = this.b.phase === 'deploy' ? this.heroAtScreen(e.clientX, e.clientY) : null;
      this.drag = { id: id ?? '', x: e.clientX, y: e.clientY, moved: false, fromBoard: true, pan: id ? undefined : { cx: this.cx, cy: this.cy } };
      this.aim(e);
      // (UNIT-INFO: a finger resting on any unit in a deploy opens its card)
      const held = this.b.phase === 'deploy' && !this.spell ? this.unitAtScreen(e.clientX, e.clientY) : undefined;
      if (held) this.hold.start(e.clientX, e.clientY, () => this.openInfo(held));
    });
    window.addEventListener('pointermove', (e) => (this.touches.has(e.pointerId) && this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY }), this.hold.move(e.clientX, e.clientY), this.pinch ? this.pinchMove() : this.dragMove(e)));
    const lift = (e: PointerEvent) => {
      this.touches.delete(e.pointerId);
      if (this.touches.size < 2) this.pinch = null;
    };
    window.addEventListener('pointerup', (e) => (lift(e), this.hold.cancel(), this.dragEnd(e)));
    window.addEventListener('pointercancel', (e) => (lift(e), this.hold.cancel(), this.endDrag()));
    // (a mouse wheel zooms about the pointer, at any time in a fight or a deploy)
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const { lo, hi } = this.camLimits();
        this.zoomTo(wheelZoom(this.zoom, e.deltaY, lo, hi), e.clientX, e.clientY);
      },
      { passive: false },
    );
    startAwake();
    bindMute($('mute'));
    // (the music dips under menus, sheets, the boss card and the event cards while they show)
    // (sheets over the game lower the music a little; the settings and the Armies screen do not, so the music's own volume can be
    //  judged while it is set, and a full screen is not a muffled one: docs/notes/sound-pass.md)
    for (const id of ['hmSheet', 'ptSheet']) bindDuck($(id), 'sheet');
    bindDuck($('bossCard'), 'boss');
    // (the road's cards and the Satchel are standard menus, made as they open: they say when they are up)
    this.events.onShow = (open) => duck(open, 'event');
    $('fight').addEventListener('click', () => {
      if (!this.askBench()) this.begin();
    });
    // (MERGE-TWO: one tap merges every pair ready, then the pairs those make, up to rank 4, and stops)
    $('mergeAll').addEventListener('click', () => {
      if (this.b.phase !== 'deploy' || !autoMergeOpen(this.meta)) return;
      const before = this.rosterShots();
      const done = autoMerge(this.run);
      // (RUNE-FLOAT: the rune twins over the bar and on the heroes merge with the same tap, free, as the rune bench's Merge all did)
      this.runeFloat.mergeTwins();
      if (done.length) {
        this.showMerges(done);
        // (HERO-RISE: a plate over each hero Auto merge raised, once a hero, its last grade)
        this.showRisen(done.map((m) => m.id).filter((id) => heroOf(this.run, id)), before);
      }
    });
    $('summon').addEventListener('click', () => {
      const got = summon(this.run);
      if (got) {
        saveRun(this.run);
        coach.event('hire');
        play(got.grade > 1 ? 'merge' : 'summon');
        // (a lucky hire, already a higher star: a sparkle over the merge's chime)
        if (got.grade > 1) play('sparkle');
      }
      // (a lucky hire flashes as a merge's hero does; nothing merges on its own any more: MERGE-TWO)
      this.evolved = new Set(got && got.grade > 1 ? [got.id] : []);
      this.refresh();
      this.markTiles();
      const card = got ? $('bench').querySelector<HTMLElement>(`[data-id="${got.id}"]`) : null;
      if (card) summonBurst(card);
      if (got) heroSays(got.kind, 'hired', () => rectAnchor(card));
    });
    $('homeBtn').addEventListener('click', () => this.home.open());
    // (a tap anywhere hurries the heart-burn: the wave starts at once; the line stays its time, POPUP-GUARD)
    // (a tap on the short card over the march goes straight on to the next wave)
    // (JRPG-RECAP: a first tap hurries the count-ups to their end; once they are done, a tap between waves goes on, and at a fight's end
    // with one way on, it presses that way)
    $('result').addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      if (this.jr && this.jr.finish()) return;
      // (POPUP-GUARD: the short card over the march is a notice with no button: a tap on it goes on. A full card closes by its button
      // alone: a tap elsewhere on it no longer presses Next)
      if (this.passing) this.passOn();
    });
    $('qbLeave').addEventListener('click', () => this.leaveQuest());
    $('lastWave').addEventListener('click', () => {
      // (too few ravens: the card is put away, and the run waits at the camp while they are found)
      if (againShort(this.meta) > 0 && this.resultMenu) return this.resultMenu.close();
      this.takeLastWave(this.run);
    });
    $('next').addEventListener('click', () => {
      // (LAST-WAVE RETRY: the run is ended: its loss is settled now, and its recap follows)
      if (this.lossHeld(true)) {
        this.heldGone = true;
        this.refresh();
      }
      // (QUEST-BATTLES: a quest battle's end has no run recap: a win has its beat and goes to the tavern; a loss tries again)
      if (this.run.over && this.run.mode?.kind === 'quest') return this.questEnd();
      // (FIRST-HOUR-4: an army beaten has one screen, this one, and Continue goes on to the camp; the recap is the button beside it. It
      //  came by itself after the result and the next army's card, three screens saying one thing)
      if (this.run.over && !this.auto) return this.armyDone() ? void this.revealEarned().then(() => this.afterResult()) : this.showRunRecap();
      this.afterResult();
    });
    $('seeRecap').addEventListener('click', () => this.showRunRecap());
    $('bossCard').addEventListener('click', () => this.endIntro());
    $('speed').addEventListener('click', () => {
      // (SPEED-LOCK: shut until the army stars are won: a tap says why, and nothing changes)
      if (!fastOpen(this.meta)) {
        // (said once a few seconds, however often it is tapped: the toasts show one at a time)
        if (performance.now() - this.lockSaid > 4000) toastLines([fastLockLine(this.meta)]);
        this.lockSaid = performance.now();
        return;
      }
      this.setSpeed(this.speed >= this.fastest() ? 1 : ((this.speed + 1) as 2 | 3));
      // (the last choice is remembered; ×3 is only for tiers already cleared, so the setting keeps ×2 at most)
      setSetting('speed', Math.min(this.speed, 2) as 1 | 2);
    });
    $('pause').addEventListener('click', () => this.pauseFight('player', true));
    // (PAUSE-TIPS: Settings opened from the paused card puts the card back as it closes, the fight still paused)
    new MutationObserver(() => {
      if ($('settings').hidden && this.paused === 'player' && !this.pauseCard) this.showPauseCard(true);
      // (FIX-FINGERS: a fight ran on under Settings, unseen. It is held while Settings is open and runs on as it closes; one the player
      // had paused stays paused, its card back)
      const open = !$('settings').hidden;
      if (open) this.pauseFight('settings', false);
      else if (this.paused === 'settings') this.resumeFight();
      // (a fight held before Settings opened, by the player or a card, is heard only while Settings is up, and goes back to its quiet)
      if (this.paused && this.paused !== 'settings') holdSound(!open);
    }).observe($('settings'), { attributes: true, attributeFilter: ['hidden'] });
    $('auto').addEventListener('click', () => autoPlaceOpen(this.meta) && this.autoArrange(true));
    $('autoStop').addEventListener('click', () => this.endAuto('stopped'));
    // (a hidden tab draws no frames, so the replay and its fight stand still; the banner says so, and the screen lock is asked for again on return)
    document.addEventListener('visibilitychange', () => this.auto && this.refreshAuto());
    $('gear').addEventListener('click', () => openSettings());
    refreshUpdatesDot(); // (the gears' dot while the Updates page has news: settings.ts)
  }

  /** The fastest speed this fight may run at: ×3 on an army tier already cleared, or during an auto-replay; ×2 otherwise; and ×1 alone
   *  until the army stars open the faster speeds (SPEED-LOCK, `maxSpeed`). */
  private fastest(): 1 | 2 | 3 {
    return maxSpeed(this.meta, armyOfRun(this.run)?.id, tierOfRun(this.run), !!this.auto);
  }

  /** The fight's speed (×1, ×2 or, where allowed, ×3; how fast each plays is `paceOf`), shown on the top bar's button. */
  private setSpeed(n: 1 | 2 | 3): void {
    this.speed = Math.min(n, this.fastest()) as 1 | 2 | 3;
    $('speed').textContent = `×${this.speedShown ? 1 : this.speed}`;
    // (PAINTED-BUTTONS: the painted chevrons, one, two or three, by the CSS from this; the words for a reader)
    $('speed').dataset.speed = String(this.speed);
    // (SPEED-LOCK: shut, the medallion wears the painted lock, and says so to a reader)
    const locked = !fastOpen(this.meta);
    $('speed').toggleAttribute('data-locked', locked);
    $('speed').setAttribute('aria-label', locked ? `Fight speed ×1. ${fastLockLine(this.meta)}` : `Fight speed ×${this.speed}`);
  }

  /* -------------------------------------------------------------- PAUSE-TIPS: the pause, and the wave's unlock tutorials */

  /** Why the fight is held, or null while it runs: the player's pause (the medallion, or the page hidden), or a wave's tutorials. */
  // (FIX-FINGERS, the director's call: 'settings', Settings open over a running fight; it runs on as Settings closes)
  private paused: 'player' | 'tips' | 'settings' | null = null;
  private pauseCard: OrnateMenu | null = null;
  /** FIRST-HOUR-2: the cards shown over this fight so far (coach marks by id, the tutorials' ids); in a save's first runs one at
   *  most (`fightCardCap`). */
  private fightCards: string[] = [];
  /** FIRST-HOUR-4: the cards and marks shown on this board's deploy screen so far: one at the most after the first deploy (`roomAtDeploy`). */
  private deployCards: { on: Battle | null; ids: string[] } = { on: null, ids: [] };
  private deployShown(): string[] {
    if (this.deployCards.on !== this.b) this.deployCards = { on: this.b, ids: [] };
    return this.deployCards.ids;
  }

  /** Hold the fight where it is: the renderer stops stepping the battle (the sim is never touched), the shows and effects stand still,
   *  the sound's clock stops, and the picture is drawn at a few frames a second. `asked`: the player's own tap (else the page hid). */
  private pauseFight(why: 'player' | 'tips' | 'settings', asked: boolean): void {
    if (this.b.phase !== 'fight' || this.homeUp) return;
    if (this.paused) return;
    this.paused = why;
    this.eid.hold();
    // (FIX-FINGERS, the director's call: under Settings the music plays on, so its slider can be set by ear, as at the camp: the fight, held,
    //  makes no sound of its own, and an ultimate's build-up still ringing fades)
    if (why === 'settings') hushMoment();
    else holdSound(true);
    document.body.classList.add('gamePaused');
    $('pause').dataset.on = '';
    diagMark(why === 'tips' ? 'the fight held for its tutorials' : why === 'settings' ? 'the fight held under Settings' : 'the fight paused');
    if (why === 'player') this.showPauseCard(asked);
  }

  /** Let the fight run on from exactly where it stood. */
  private resumeFight(): void {
    if (!this.paused) return;
    this.paused = null;
    holdSound(false);
    document.body.classList.remove('gamePaused');
    delete $('pause').dataset.on;
    // (the watch counts from here: a pause is not a stopped loop)
    this.loop.frameAt = performance.now();
    const card = this.pauseCard;
    this.pauseCard = null;
    card?.close();
  }

  /** The paused card: Resume, and Settings (which brings the card back as it closes). No tap outside it resumes; Escape and the phone's
   *  Back are Resume. */
  private showPauseCard(asked: boolean): void {
    let toSettings = false;
    const menu = ornateMenu({
      id: 'fightPause',
      eyebrow: 'The battle',
      title: 'Paused',
      sub: `${clock(this.b.t)} of battle`,
      asked,
      onClose: () => {
        if (this.pauseCard !== menu) return;
        this.pauseCard = null;
        if (!toSettings) this.resumeFight();
      },
    });
    this.pauseCard = menu;
    menuNote(menu.body, 'The fight is held where it stands: nothing moves until you resume.');
    const grid = menuSection(menu.body, undefined, undefined, 2);
    menuChoice(grid, {
      title: 'Settings',
      icon: 'ui/buttons/settings.webp',
      lines: ['Sound, display and gameplay'],
      onPick: () => {
        toSettings = true;
        menu.close();
        openSettings();
      },
    });
    menuFoot(menu, { primary: { label: 'Resume', onClick: () => menu.close() } });
  }

  /* -------------------------------------------------------------- FIRST-STEPS: the guided first run's coach marks */

  /** The coach (`firstSteps.ts`) reads the screen from here a few times a second; it holds the fight with the tutorials' own pause. */
  private bindCoach(): void {
    coach.bind({
      meta: () => this.meta,
      save: () => saveMeta(this.meta),
      screen: () => this.coachScreen(),
      hold: (on) => (on ? this.pauseFight('tips', false) : this.paused === 'tips' && !document.getElementById('tutorialCard') && this.resumeFight()),
      tiles: () => this.coachBox(this.b.phase === 'deploy' ? this.deployBox() : null),
      spot: () => this.coachSpot(),
      pair: () => this.coachPair(),
      board: () => {
        const top = $('top').getBoundingClientRect().bottom;
        const foot = $('panel').getBoundingClientRect().top;
        return foot > top ? { x: 0, y: top, w: innerWidth, h: foot - top } : null;
      },
      heroes: () => {
        const boxes = this.b.units.filter((u) => u.side === 'hero' && u.alive).map((u) => this.coachBox(this.spriteBox(u.id))).filter((x): x is CoachBox => !!x);
        if (!boxes.length) return null;
        const x = Math.min(...boxes.map((b) => b.x));
        const y = Math.min(...boxes.map((b) => b.y));
        return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
      },
      // (FIX-FIRST-HOUR: the fighters the spell in hand is for, or the first spell ready: the foes on the screen when it strikes foes)
      aim: () => {
        const b = this.b;
        if (b.phase !== 'fight') return null;
        const id = this.spell ?? kingCastList(this.meta, settings().ruler).find((s) => SPELLS[s].target !== 'all' && canAfford(b, s));
        const foe = b.units.find((u) => u.side === 'foe' && u.alive);
        if (!id || !foe) return null;
        const side = aimSide(aimHits(b, id, foe.u, foe.v).map((u) => u.side));
        const open = { top: $('top').getBoundingClientRect().bottom, foot: $('panel').getBoundingClientRect().top };
        const boxes = b.units.filter((u) => u.side === side && u.alive).map((u) => this.coachBox(this.spriteBox(u.id))).filter((x): x is CoachBox => !!x && x.x + x.w > 0 && x.x < innerWidth && x.y > open.top && x.y + x.h < open.foot);
        if (!boxes.length) return null;
        const x = Math.max(0, Math.min(...boxes.map((r) => r.x)));
        const y = Math.min(...boxes.map((r) => r.y));
        return { x, y, w: Math.min(innerWidth, Math.max(...boxes.map((r) => r.x + r.w))) - x, h: Math.max(...boxes.map((r) => r.y + r.h)) - y };
      },
      shown: (id) => {
        if (this.b.phase === 'fight' && !this.fightCards.includes(id)) this.fightCards.push(id);
        if (this.b.phase === 'deploy' && !this.homeUp && !this.deployShown().includes(id)) this.deployShown().push(id);
      },
    });
  }

  /** A box of the board's own (the canvas's pixels) on the page. */
  private coachBox(b: Box | null): CoachBox | null {
    if (!b) return null;
    const r = this.app.canvas.getBoundingClientRect();
    const k = r.width / this.app.screen.width;
    return { x: r.left + b.x * k, y: r.top + b.y * k, w: b.w * k, h: b.h * k };
  }

  /** Where the first hero waiting on the bench could be dropped: the free tile of the heroes' rows nearest their middle that will take it,
   *  as a point on the page where a finger lets go (a drop lands on the tile under the held hero's feet, over the finger: `tileAtScreen(x, y - HOLD_LIFT)`). */
  private coachSpot(): CoachBox | null {
    const b = this.b;
    if (b.phase !== 'deploy') return null;
    const card = $('bench').querySelector<HTMLElement>('.card:not(.placed)');
    const h = card ? heroOf(this.run, Number(card.dataset.id)) : undefined;
    const area = this.deployBox();
    if (!h || !area) return null;
    const mx = area.x + area.w / 2;
    const my = area.y + area.h / 2;
    const k = this.world.scale.x;
    // (not a tile behind a hero standing: a finger let go over a hero's body is a drop on that hero)
    const bodies = b.units.filter((u) => u.side === 'hero' && u.alive).map((u) => this.spriteBox(u.id)).filter((x): x is Box => !!x);
    // (FIX-FIRST-HOUR: nor one behind the king, who stands nearer the eye than the heroes' rows: the first hero a new player set went
    //  where the hand showed and was hidden behind the king)
    if (this.kingField.root.visible) {
      const feet = this.kingField.feet();
      const c = kingCover(feet.x, feet.y);
      bodies.push({ x: this.world.x + c.x * k, y: this.world.y + c.y * k, w: c.w * k, h: c.h * k });
    }
    const hidden = (x: number, y: number) => bodies.some((r) => x > r.x - 14 && x < r.x + r.w + 14 && y > r.y - 14 && y < r.y + r.h + 30);
    let best: { x: number; y: number; d: number } | null = null;
    for (let v = 0; v < b.board.d; v++)
      for (let u = 0; u < b.board.w; u++) {
        const t = tileAt(b.board, u, v);
        if (!t || !canPlace(b, h.kind, u, v, h.id)) continue;
        const [x, y] = at(u, v, t.h);
        const sx = this.world.x + x * k;
        const sy = this.world.y + y * k;
        const d = Math.hypot(sx - mx, sy - my) + (hidden(sx, sy) ? 1e6 : 0);
        if (!best || d < best.d) best = { x: sx, y: sy, d };
      }
    const spot = best && this.coachBox({ x: best.x, y: best.y, w: 0, h: 0 });
    // (FIX-FIRST-HOUR: the finger's place for that tile is `HOLD_LIFT` under it. It was 24 px, the lift before THUMB-HUD raised it to 44:
    //  a drag ended where the hand showed dropped the hero a row further back, or, where that row would not take it, nowhere at all)
    return spot && { x: spot.x - 1, y: spot.y + fingerUnder(0) - 1, w: 2, h: 2 };
  }

  /** The first pair ready to merge: a bench card of it, and where its twin stands (on the board, or its own card). */
  private coachPair(): { from: HTMLElement | null; to: CoachBox | null } {
    if (this.b.phase !== 'deploy') return { from: null, to: null };
    for (const [a, c] of mergeReady(this.run)) {
      for (const [x, y] of [[a, c], [c, a]]) {
        const card = $('bench').querySelector<HTMLElement>(`.card[data-id="${x}"]:not(.placed)`);
        if (!card) continue;
        const twin = this.b.units.find((u) => u.side === 'hero' && u.tag === y);
        const twinCard = $('bench').querySelector<HTMLElement>(`.card[data-id="${y}"]:not(.placed)`);
        const r = twinCard?.getBoundingClientRect();
        return { from: card, to: twin ? this.coachBox(this.spriteBox(twin.id)) : r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null };
      }
    }
    return { from: null, to: null };
  }

  /** The screen as the coach needs it (`CoachScreen`): where the player is, and whether anything else is over it. */
  private coachScreen(): CoachScreen {
    const b = this.b;
    // (anything else up: a card or sheet (not the coach's own), an event, a film, a reveal, a chest, the party picker, Settings)
    const coachSel = COACH_IDS.map((id) => `:not(#${id})`).join('');
    const over = !!document.querySelector(`.omVeil:not(#resultCard)${coachSel}, .rvCard, .unlock, .earnedArrival, .chestShow, .dsVeil, #events:not([hidden]), #cutscene:not([hidden]), #party:not([hidden]), #settings:not([hidden]), #revealHost:not(:empty)`);
    if (this.homeUp) {
      const h = this.home.coachInfo();
      const gacha = !$('gacha').hidden;
      return { where: 'home', clear: !over && !h.covered && !gacha && !this.notices.due, tab: h.tab, runOn: h.runOn, gateCall: h.gateCall, shut: shutFeatures(this.meta) };
    }
    const run = this.run;
    const armyRun = run.mode?.kind === 'army' && !this.auto;
    const held = this.sceneHold > 0 || this.hud.holding || this.eid.sheetOpen || this.duelShow.holding || !!this.ultm.queue.current || this.eid.playing;
    const busy = !$('result').hidden || !$('bossCard').hidden || this.taunts.busy || !!this.duelWait || !!this.duelCard || this.chain.active || !!this.intro || this.paused === 'player';
    const where = b.phase === 'deploy' ? 'deploy' : b.phase === 'fight' ? 'fight' : 'other';
    const placed = b.units.filter((u) => u.side === 'hero' && u.alive && u.tag !== undefined).length;
    return {
      where,
      // (an auto-replay is never stopped for a mark)
      clear: !over && !busy && !this.auto && !(where === 'fight' && held),
      armyRun,
      runOver: !!run.over,
      bench: $('bench').querySelectorAll('.card:not(.placed)').length,
      placed,
      canHire: hireBlock(run) === null,
      pair: mergeReady(run).length > 0,
      fits: b.phase === 'deploy' ? this.coachSpot() !== null : undefined,
      fightMs: b.t,
      fightCards: this.fightCards,
      fightCap: fightCardCap(this.meta),
      deployCards: this.deployShown(),
      shut: shutFeatures(this.meta),
      // (SECOND-HOUR: and the button holds them already: the Mage Tower finished mid-fight, the mark went up in the same moment and held the
      //  fight, the button not yet built, and "Cast to go on" could never be done)
      spellReady: b.phase === 'fight' && featureOpen(this.meta, 'spells') && !this.fan.stale() && kingCastList(this.meta, settings().ruler).some((id) => SPELLS[id].target !== 'all' && canAfford(b, id)),
    };
  }

  /** The board whose deploy screen has had its tutorials (or had none due). */
  private deployTipsFor: Battle | null = null;
  /** The deploy screen's tutorials (at most `WAVE_CAP`), once nothing else is over the board: no card, film, event, march, taunt or
   *  challenge. Nothing runs on a deploy screen, so nothing is held; Fight! waits under the card. */
  private deployTips(): void {
    if (!$('home').hidden || !$('result').hidden || !$('bossCard').hidden || this.taunts.busy || this.duelWait || this.duelCard || this.chain.active) return;
    if (document.querySelector('.omVeil, .rvCard, .unlock, .earnedArrival, .chestShow, #events:not([hidden]), #cutscene:not([hidden]), #party:not([hidden]), #settings:not([hidden])')) return;
    this.deployTipsFor = this.b;
    // (FIRST-HOUR-2: the first rune floating over the bar is told by its card here; the old bubble for it is counted seen)
    // (FIX-FIRST-HOUR: while the guided run's marks still hold the deploy screen the card waits (`runeCardWaits`): it says "drag it onto a
    //  hero", and the marks' dim covered the rune and took every drag until the wave was fought. It comes as the last mark is done)
    const runeWaits = runeCardWaits(this.meta.firstSteps, !!this.meta.runeMet, this.run.runes?.bag.length ?? 0);
    if (!this.meta.runeMet && (this.run.runes?.bag.length ?? 0) > 0) {
      if (!runeWaits) {
        this.meta.runeMet = true;
        saveMeta(this.meta);
      }
    }
    // (the screen is asked again while the rune's card waits; any other card due is told now)
    if (runeWaits) this.deployTipsFor = null;
    // (FIRST-HOUR-4: a mark has had this deploy: the card waits for the next)
    if (this.deployShown().length) return;
    const ids = dueAtDeploy(this.meta);
    this.deployShown().push(...ids);
    const next = (i: number): void => {
      if (i >= ids.length) return;
      showTutorial(ids[i], { index: i, count: ids.length }, () => {
        markTutorialSeen(this.meta, ids[i]);
        saveMeta(this.meta);
        next(i + 1);
      });
    };
    next(0);
  }

  /* -------------------------------------------------------------- auto-deploy and auto-replay */

  /** The kinds of the heroes placed on the board now (not their summons). */
  private placedKinds(): string[] {
    return this.b.units.filter((u) => u.alive && u.side === 'hero' && !UNITS[u.def].summon).map((u) => u.def);
  }

  /** Set the placed heroes out in a formation's shape (the prep screen's Formation sheet, `tacticsView.ts`): each taken back and placed again at its tile of the shape
   *  (`formationSpots`), or where it stood if that tile will not take it. */
  private arrangeFormation(shape: Formation | undefined): void {
    const b = this.b;
    if (b.phase !== 'deploy') return;
    // (the pick is kept for this mode or army, so Auto place sets the heroes out in it from now on; Loose forgets it: COMBAT-HUD)
    pickFormation(this.meta, this.run.mode, shape);
    saveMeta(this.meta);
    if (!shape) return this.refresh();
    const heroes = b.units.filter((u) => u.side === 'hero' && u.tag !== undefined && !UNITS[u.def].summon).map((u) => ({ def: u.def, tag: u.tag!, was: [u.u, u.v] as [number, number], h: this.run.roster.find((r) => r.id === u.tag) }));
    if (!heroes.length) return;
    const spots = formationSpots(b.board, heroes.map((x) => x.def), shape);
    for (const x of heroes) unplace(b, x.def, x.tag);
    heroes.forEach((x, i) => {
      const boost = x.h ? this.boostFor(x.h) : undefined;
      const s = spots[i];
      const at: [number, number] = s && place(b, x.def, s.u, s.v, x.tag, boost) ? [s.u, s.v] : x.was;
      if (at === x.was) place(b, x.def, at[0], at[1], x.tag, boost);
      this.placed.set(String(x.tag), at);
    });
    saveRun(this.run);
    this.syncSprites();
    play('summon');
    this.refresh();
  }

  /** The Auto button: choose the squad (the heroes already placed stay, the strongest fill the rest) and set them out in the formation picked
   *  on the Formation sheet for this mode or army, or by `autoFormation` when none is (`deploySpots`, COMBAT-HUD). The player can still move
   *  anyone by hand after. */
  private autoArrange(manual = false): void {
    const b = this.b;
    if (b.phase !== 'deploy') return;
    const keep = manual ? this.run.squad : [];
    this.run.squad = pickSquad(this.run, this.meta, keep).map((h) => h.id);
    // (RUNE-FLOAT: Auto, once Rune Auto is earned, sets the runes too, the best for each hero it places, before they stand)
    if (manual && this.run.runes && autoRunesOpen(this.meta)) autoRunes(this.run.runes, this.run.squad.map((id) => heroOf(this.run, id)).filter((h) => h && !h.guest).map((h) => h!.kind));
    this.placed.clear();
    const shape = autoPlaceOpen(this.meta) ? pickedFormation(this.meta.formations, this.run.mode) : undefined;
    for (const s of autoDeploy(b, this.run, this.meta, (h) => this.boostFor(h), shape)) this.placed.set(String(s.id), [s.u, s.v]);
    this.chosen = null;
    saveRun(this.run);
    this.syncSprites();
    if (manual) play('summon');
    this.refresh();
  }

  /** The one-time notice of an earned deploy helper (Auto merge, Auto place), shown on the deploy screen after its army falls (DEPLOY-ZOOM). */
  private tellUnlocks(): void {
    this.tellSpellSlots();
    this.tellFastSpeed();
    const due = featuresToTell(this.meta);
    if (!due.length) return;
    markTold(this.meta, due);
    saveMeta(this.meta);
    // (PAUSE-TIPS, UNLOCK-ONCE: a helper is told by its tutorial's card as the next fight begins; the toast is left only for one whose
    // tutorial was already seen, so nothing is told twice and nothing goes untold)
    const lines = due.filter((f) => tutorialSeen(this.meta, f)).map((f) => FEATURES[f].line);
    if (lines.length) toastLines(lines);
  }

  /** SPEED-LOCK: the faster fight speeds, opened by the army stars, are told once by the standard notice (a toast, on the deploy screen
   *  after the stars are won), and the speed button loses its lock. */
  private tellFastSpeed(): void {
    const lines = tellFast(this.meta);
    if (!lines.length) return;
    saveMeta(this.meta);
    this.setSpeed(this.speed);
    toastLines(lines);
  }

  /** WATCHTOWER-GONE: a save that had the Watchtower was paid back for it as it loaded: its card, once (after the gear's, when both are owed). */
  private tellTowerGone(): void {
    const g = this.meta.towerGone;
    if (!g) return;
    delete this.meta.towerGone;
    saveMeta(this.meta);
    showWatchtowerGone(g, sitesToPlace(this.meta).length > 0, () => this.home.show('castle'), () => saveMeta(this.meta));
  }

  /** SPELL-SLOTS: a spell slot the stars have just opened is told once, by the standard notice (a toast, which the run's recap lists in
   *  its news). While the spellbook is shut the slot takes its default spell (`tellSlots`), so the orbs are drawn again. */
  private tellSpellSlots(): void {
    // (KING-FIRST 3b: the three slots are open from the start: no slot is told any more; the king's level-ups are, `tellKing`)
    const lines: string[] = [];
    if (!lines.length) return;
    saveMeta(this.meta);
    this.buildSpells();
    this.home.refresh();
    toastLines(lines);
  }

  /** Starts an auto-replay of the army just begun (the run is on wave 1 already). Only cleared armies and tiers take it. */
  private beginAuto(what: { army: string; tier: number } | { quest: string } | { daily: number }, count: number): void {
    const day = todayKey();
    const a = 'quest' in what ? startAutoQuest(this.meta, what.quest, count, day) : 'daily' in what ? startAutoDaily(this.meta, what.daily, count) : startAuto(this.meta, what.army, what.tier, count, day);
    if (!a || !spendTicket(this.meta, todayKey())) return;
    saveMeta(this.meta);
    this.auto = a;
    this.autoNext = null;
    play('autoStart');
    this.autoPrep();
  }

  /** Between fights, as the greedy player: the event, the summons, the squad and its gear; then a fresh board with the heroes set out. */
  private autoPrep(): void {
    autoRound(this.run, this.meta);
    saveRun(this.run);
    this.newBattle();
    this.endIntro();
    this.autoArrange();
    this.autoWait = 700;
    this.refresh();
  }

  /** Each frame of an auto-replay: wait out the pause, then fight the board that is set out, or move on from the fight that has ended. */
  private autoTick(dt: number): void {
    const a = this.auto!;
    if (document.hidden) return;
    if (this.autoWait > 0) return void (this.autoWait -= dt * this.speed);
    const b = this.b;
    if (b.phase === 'deploy') return void this.begin();
    if ((b.phase !== 'won' && b.phase !== 'lost') || !this.settled) return;
    const next = this.autoNext;
    this.autoNext = null;
    if (next === 'wave') {
      this.autoPrep();
    } else if (next === 'run') {
      // (STAMINA: the next run is not begun without enough for it: the replay ends there, its summary saying so)
      if ((!a.kind || a.kind === 'army') && !staminaAllows(this.meta, this.costOf({ kind: 'army', army: a.army }, armyById(a.army)!.waves.length))) return void this.endAuto('stamina');
      // (each run spends a day's auto ticket; a new day mid-replay refills them)
      if (!spendTicket(this.meta, todayKey())) return void this.endAuto('tickets');
      saveMeta(this.meta);
      // (a quest battle's next try, or the daily's next practice run, or the army's next run)
      const nextRun = a.kind === 'quest' ? startQuestBattle(this.meta, a.quest!, this.run.pool ?? this.meta.party) : a.kind === 'daily' ? startDaily(this.meta, a.daily!) : armyRun(clockSeed(), a.army, this.meta.party, this.meta.castle, a.tier);
      if (!nextRun) return void this.endAuto('stopped');
      if (nextRun.mode?.kind === 'army' && this.run.mode?.kind === 'army' && this.run.mode.scenario) nextRun.mode.scenario = this.run.mode.scenario;
      // (FIX-PAID: an auto replay's next army run keeps the Chapel's Vigil, as its first does)
      if (nextRun.mode?.kind === 'army') {
        const kept = withVigil(nextRun.orders, this.meta);
        if (kept) nextRun.orders = kept;
      }
      this.startRun(nextRun);
      this.autoPrep();
    } else this.endAuto(a.ended ?? 'done');
  }

  /** The banner over the fight: "Auto 2/5", the wave, and Stop. */
  private refreshAuto(): void {
    const a = this.auto;
    const bar = $('autoBar');
    document.body.classList.toggle('auto', !!a);
    bar.hidden = !a;
    if (!a) return;
    const army = armyOfRun(this.run);
    const fixed = waveArmyOf(this.run);
    const name = a.kind === 'quest' ? questBattleById(a.quest!)?.title : a.kind === 'daily' ? 'Daily' : army?.name;
    bar.classList.toggle('paused', document.hidden);
    bar.querySelector('b')!.textContent = `Auto ${a.run}/${a.count}`;
    bar.querySelector('span')!.textContent = document.hidden ? 'Paused' : name && fixed ? `${name} · wave ${Math.min(this.run.stage, fixed.waves.length)}/${fixed.waves.length}` : name ?? '';
  }

  /** The replay is over (the count ran out, a run was lost, or Stop was tapped): the banner goes and the summary card shows the totals. */
  private endAuto(why: AutoEnd): void {
    const a = this.auto;
    if (!a) return;
    if (why === 'stopped') stopAuto(a);
    play(why === 'done' ? 'autoDone' : 'autoStop');
    this.auto = null;
    this.autoNext = null;
    this.refreshAuto();
    // (what was repeated, in words: "the Ashen Host", "Kenji's tale", "the daily")
    const army = { name: a.kind === 'quest' ? questBattleById(a.quest!)?.title ?? 'battle' : a.kind === 'daily' ? 'daily' : armyById(a.army)!.name };
    const line =
      why === 'done'
        ? `${a.totals.runs} of ${count(a.count, 'run')} of ${midArmy(army.name)} cleared`
        : why === 'loss'
          ? `${theArmy(army.name)} held at wave ${a.lostAt}. ${a.totals.runs} of ${count(a.count, 'run')} cleared first`
          : why === 'tickets'
            ? `No auto runs left today. ${a.totals.runs} of ${count(a.count, 'run')} cleared`
            : why === 'stamina'
              ? `Not enough stamina for the next run. ${a.totals.runs} of ${count(a.count, 'run')} cleared`
            : `You stopped it. ${a.totals.runs} of ${count(a.count, 'run')} cleared`;
    // (CLOSE-SCREENS: a flow screen; one already up is closed first. FIX-UI: a standard ornate menu, whose one button is its way on, as
    // Back and Escape are; the music lowered while it is up)
    this.autoSumCloser = openScreen('autoSum', () => {
      this.autoSumCloser = null;
      duck(false, 'sheet');
      menu.close();
    });
    duck(true, 'sheet');
    const goOn = () => this.autoSumCloser && this.closeAutoSummary(why, !a.kind || a.kind === 'army');
    const menu = ornateMenu({ id: 'autoSum', eyebrow: 'Campaign dispatch', title: why === 'done' ? 'Auto-replay done' : 'Auto-replay stopped', sub: line, onClose: goOn });
    const rows = menuWell(menu.body);
    rows.classList.add('asumRows');
    // (FIX-RULES: a run finds runes now, which end with it, so "Gear found" was a row of 0: it shows only for an old run's simple gear)
    for (const [label, n] of [['Crowns', a.totals.crowns], ['XP', a.totals.xp], ['Chests', a.totals.chests], ...(a.totals.gear ? [['Gear found', a.totals.gear] as const] : []), ...(a.totals.ores ? [['Rift ores', a.totals.ores] as const] : []), ...(a.totals.drops ? [['Rare drops', a.totals.drops] as const] : [])] as const) {
      rows.append(Object.assign(document.createElement('span'), { textContent: label }), Object.assign(document.createElement('b'), { textContent: String(n) }));
    }
    // (FIX-RUNS: the button says where it goes: a loss goes home, and out of tickets the last fight's own card comes next)
    const word = why === 'stopped' ? 'Back to the board' : why === 'tickets' ? 'Continue' : why === 'loss' || why === 'stamina' || (a.kind && a.kind !== 'army') ? 'Home' : 'To the armies';
    menuFoot(menu, { primary: { label: word, onClick: goOn } }).primary!.id = 'asumOk';
    this.refresh();
  }
  private autoSumCloser: (() => void) | null = null;

  /** The summary left: `why` the replay ended, and whether it was an army's. */
  private closeAutoSummary(why: AutoEnd, ofArmy: boolean): void {
    this.autoSumCloser?.();
    // (a run that was stopped carries on by hand where it stands; a finished one goes on to the armies, a lost one home)
    if (why === 'done') !this.auto && ofArmy ? void this.armyWon() : this.goHome();
    else if (why === 'loss') this.goHome();
    // (STAMINA: not enough for the next run: the camp, with no line of its own. The last run was cleared, and the summary has said why)
    else if (why === 'stamina') {
      this.closeResult();
      this.home.open();
    }
    // (FIX-RUNS: stopped, or out of tickets, on a fight that had already ended: its own card, held back under the summary, comes up now)
    else this.refresh();
  }

  /** Begin a run (any mode's) and its first fight. */
  /** The army-run stars the last cleared army run earned (for the result screen). */
  private runStars: StarResult | null = null;
  /** The rift ores the last army fight paid (`awakenMats.ts`), for the result screen. */
  private oreGain: ArmyOres | null = null;
  /** ARMY-DROPS: the won army wave's rare drop (shards, a tome), or null. */
  private dropGain: DropPaid | null = null;

  /* -------------------------------------------------------------- quest battles (QUEST-BATTLES, batch 2 of the quests) */

  /** FIX-SAVES: the run saved in a mode's slot, to carry on: one that reads but cannot lay its board is a damaged run (kept aside, its
   *  slot emptied, the player told), and the mode starts as it does with none saved, rather than a button that does nothing for good. */
  private slotRun(kind: keyof typeof SLOT_KEYS): Run | null {
    const saved = loadSlot(kind);
    if (!saved || runLays(saved)) return saved;
    const raw = rawOf(SLOT_KEYS[kind]);
    void tellUnreadable(raw !== null && setAside(raw, SLOT_KEYS[kind]), 'run');
    return null;
  }

  /** A quest battle's Fight: the one saved part-way carries on; else the party screen with its cast locked in, then a new try. */
  private openQuestBattle(id: string, auto?: number): void {
    // (an auto-replay of a battle already won: a fresh try with the saved party, no picker; the cast is kept by the squad pick)
    if (auto) {
      if (!canAutoQuest(this.meta, id)) return this.home.open();
      return this.beginQuestTry(id, this.meta.party, auto);
    }
    const saved = this.slotRun('quest');
    if (saved?.mode?.kind === 'quest' && saved.mode.quest === id) {
      this.run = saved;
      this.syncPool();
      this.takeSpots();
      return this.newBattle();
    }
    const qb = questBattleById(id);
    const cast = qb && castOf(this.meta, qb);
    if (!qb || !cast || !canFightBattle(this.meta, id)) return this.home.open();
    this.party.openQuest(cast, qb.title, castWords(qb, cast), (k) => mayFight(qb, k), (picked) => this.beginQuestTry(id, picked));
  }

  /** The Warchief's Muster (the Nemesis War, `muster.ts`): the one saved part-way carries on; else the party is picked and it begins, in its
   *  own slot (an army run saved is not touched). */
  private openMuster(): void {
    const saved = this.slotRun('muster');
    if (saved) {
      this.run = saved;
      this.syncPool();
      this.takeSpots();
      return this.newBattle();
    }
    this.party.open('start', () => {
      const run = startMuster(this.meta, this.meta.party, clockSeed());
      if (!run) return this.home.open('The Muster is not open.');
      this.startRun(run);
    });
  }

  /** LONG-ROAD: the road's page: carry on the run saved on it, or set out from the furthest waystone or the beginning (`roadView.ts`). */
  private openRoad(): void {
    if (!roadOpen(this.meta)) return this.home.open();
    const saved = loadSlot('road');
    // (ROAD-BACK: "‹ Back" from the road page returns to the Overlook it was opened from; before, it closed onto the last fight's ended board,
    // the home screen hidden behind it, with no way out)
    openRoadPage(this.meta, saved ? roadStageOf(saved) : null, saved && hasLives(saved) ? livesLeft(saved) : null, {
      start: (s) => this.setOutOnRoad(s),
      onClose: () => {
        if (roadBack(false, !$('home').hidden) === 'home') this.home.open();
      },
    });
  }

  /** Set out on the road: carry on the run saved, or from a waystone (LONG-ROAD 5: its snapshot, the run as it stood there; an old save's
   *  waystone with none, a fresh warband with its gold budget) or from the beginning, the party picked first. */
  private setOutOnRoad(s: RoadStart): void {
    if (s.id === 'continue') {
      const saved = this.slotRun('road');
      if (!saved) return this.openRoad();
      this.run = saved;
      this.syncPool();
      this.takeSpots();
      this.newBattle();
      // (FIX-RUNS and FIX-SAVES: a pick of three Boons left waiting when the road was left, or the page closed, is raised again as the road is
      // taken up, as Continue raises one for the other runs; it waited until the next wave was won, and was lost with a wave lost)
      if (this.run.boons) this.offerBoonsWhenClear();
      return;
    }
    // (FILM-WIRE-2: the road's film at its first set-out, once; marked as it starts. Then the War Council, as ever)
    const rf = roadFilm(s.id, roadOf(this.meta).filmed);
    if (rf) {
      this.meta.longRoad = { ...roadOf(this.meta), filmed: true };
      saveMeta(this.meta);
      if (storyFilmsOn(!!this.auto)) return void playStory(rf).then(() => this.setOutOnRoadNow(s));
    }
    this.setOutOnRoadNow(s);
  }

  private setOutOnRoadNow(s: RoadStart): void {
    // (LONG-ROAD 5: a waystone with its snapshot takes the run up exactly as it stood there: no party to pick, the same heroes)
    const kept = s.id === 'waystone' ? loadStone(s.from) : null;
    if (kept) return this.startRun(kept);
    this.party.open('start', () => this.startRun(startRoad(this.meta.party, this.meta.castle, clockSeed(), s.from)), undefined, undefined, roadCost());
  }

  /** LONG-ROAD: a road run has stopped (LONG-ROAD 5: a waystone no longer ends it): the loss card, to restart from the waystone (the run as
   *  it stood there), from the beginning, or home. */
  private roadEnd(): void {
    const run = this.run;
    if (run.mode?.kind !== 'road') return this.goHome();
    this.closeResult();
    dropSlot('road');
    showRoadLoss(this.meta, roadStageOf(run), { start: (s) => this.setOutOnRoad(s), home: () => this.goHome() });
  }

  /** A new try of a quest battle with the party picked: its own seed and slot (an army run saved is not touched), then its story, the first time. */
  private beginQuestTry(id: string, picked: readonly string[], auto?: number): void {
    const run = startQuestBattle(this.meta, id, picked);
    if (!run) return this.home.open();
    this.startRun(run);
    if (auto) return this.beginAuto({ quest: id }, auto);
    void this.tellQuestStory(id);
  }

  /** The story before a quest battle, over its deploy, once a save (it is the quest's sense, so it plays whatever the cinematics setting). */
  private async tellQuestStory(id: string): Promise<void> {
    const qb = questBattleById(id);
    if (!qb || !storyDue(this.meta, id) || this.run.mode?.kind !== 'quest') return;
    markStoryTold(this.meta, id);
    saveMeta(this.meta);
    this.sceneHold++;
    try {
      // (EIDOLON-CINE-OFF: an Eidolon chain's battle (a part or its trial) shows its card, naming the foe, in place of its film)
      const card = CHAIN_FILMS.on ? undefined : battleCard(id);
      if (card) await showChainCard(card);
      else await this.scenes.play(qb.before(this.run.mode.cast), this.players());
    } finally {
      this.sceneHold--;
    }
  }

  /** Why a quest battle's fight cannot begin yet, in words ("Place Kenji to begin"), or null (any other run: null). */
  private questBlock(): string | null {
    const run = this.run;
    const qb = questBattleOfRun(run);
    if (!qb || run.mode?.kind !== 'quest' || this.b.phase !== 'deploy') return null;
    const placed = this.b.units.filter((u) => u.side === 'hero' && u.def !== 'duchess' && !UNITS[u.def]?.summon).map((u) => u.def);
    return notReadyWords(notReady(qb, run.mode.cast, placed), run.mode.cast);
  }

  /** A quest battle's boss's own name, for a boss of this kind in the run's quest battle (else undefined). */
  private questBossName(def: string): string | undefined {
    const qb = questBattleOfRun(this.run);
    return qb?.boss && def === questBossOf(qb) ? qb.boss.name : undefined;
  }

  /** A quest battle has ended: a win plays its beat and goes to the tavern's quest log (the quest waits to be handed in); a loss
   *  begins a new try at once, with the same party (losing costs nothing). */
  private questEnd(): void {
    const run = this.run;
    const qb = questBattleOfRun(run);
    if (run.mode?.kind !== 'quest' || !qb) return this.goHome();
    this.closeResult();
    endVictory();
    if (!run.cleared) {
      const next = startQuestBattle(this.meta, qb.id, run.pool ?? run.mode.cast);
      if (!next) return this.leaveQuest();
      return this.startRun(next);
    }
    const practice = !!run.mode.practice;
    this.sceneHold++;
    // (EIDOLON-CINE-OFF: a chain battle's film after the win is off; the page goes on to its piece, or the binding, at once)
    void (CHAIN_FILMS.on || !isChainBattle(qb.id) ? this.scenes.play(qb.after(run.mode.cast), this.players()) : Promise.resolve())
      .catch(() => undefined)
      .then(() => {
        this.sceneHold--;
        void this.revealEarned().then(() => {
          // (EIDOLON-TRIAL: the trial won, the binding plays at once)
          if (!practice && stepOfBattle(qb.id) && readyToBind(this.meta)?.id === stepOfBattle(qb.id)!.chain) {
            this.home.open(qb.id === 'oldRoad' ? undefined : `${qb.title} won! The Summoner is waiting at the altar.`);
            void this.home.bindAfterTrial();
            return;
          }
          // (EIDOLON-CHAINS: a chain's battle hands no quest in: its piece was found, and the log opens on the chain)
          const chain = chainOfBattle(qb.id);
          // (QUEST-BOARD, the owner's rule: a quest's battle won stamps its paper Complete; the board opens on it, where its claim pays and
          // tears it down. A battle fought for practice, or one whose quest is not up, goes on as before.)
          const done = !practice && !chain ? readyQuests(this.meta).find((id) => battleOfQuest(id)?.id === qb.id) : undefined;
          this.home.open(practice ? `${qb.title}: won again, for practice.` : chain ? `${qb.title} won! A piece of the pact is found.` : `${qb.title} won! Its paper is stamped Complete.`);
          if (!practice) this.home.openQuests(chain ? 'eidolons' : 'board', done);
          const piece = this.pendingPiece;
          this.pendingPiece = null;
          if (piece) this.showPartDone(piece, () => this.home.openQuests('eidolons'));
        });
      });
  }

  /** DUCHESS-EIDOLON: a moment of the walk up the Old Road, told once a try: the setting out on the first stretch, halfway on the second, the
   *  Unmourned and the top on the last, the rest when they first come. */
  private roadTold = { run: 0, said: new Set<string>() };
  private roadBeat(what: ClimbBeat): void {
    if (this.roadTold.run !== this.run.seed) this.roadTold = { run: this.run.seed, said: new Set() };
    const at: Partial<Record<ClimbBeat, number>> = { out: 1, half: 2, boss: 3, top: 3 };
    if (this.roadTold.said.has(what) || (at[what] !== undefined && this.run.stage !== at[what])) return;
    this.roadTold.said.add(what);
    roadLine(ROAD_WORDS[what]);
  }

  /** Leave a lost quest battle (the result card's Leave): back to the quest log, where its Fight waits. */
  private leaveQuest(): void {
    this.closeResult();
    endVictory();
    const qb = questBattleOfRun(this.run);
    this.home.open(qb?.id === 'oldRoad' ? roadLost(this.meta.quests?.chains?.duchess?.lost ?? 1).camp : qb ? `${qb.title} waits on the quest board. Losing costs nothing.` : undefined);
    this.home.openQuests(qb && chainOfBattle(qb.id) ? 'eidolons' : 'board', qb ? this.meta.quests?.active.find((a) => battleOfQuest(a.id)?.id === qb.id)?.id : undefined);
  }

  /** LONG-ROAD: what the waystone the last wave reached paid (its card shows it), or null. */
  private roadPay: WaystonePay | null = null;

  /** STAMINA: what a run of this mode costs to begin (0: free). */
  private costOf(mode: RunMode, waves: number): number {
    return runCost(mode, waves, mode.kind === 'army' && guidedFree(this.meta));
  }

  private startRun(run: Run): void {
    // (RUNE-FLOAT-END: nothing of the last run's drops is carried into a new one)
    this.runeFloat?.dropAll(true);
    // (STAMINA: the run's own record begins, nothing paid yet: each wave pays as its fight begins, `begin`)
    // (LAST-WAVE RETRY: a run left waiting on its choice in this slot is let go: its loss is settled before it is written over)
    if (slotOf(run.mode) === 'army') this.letHeldGo();
    beginStamina(this.meta, slotOf(run.mode), run.seed, roadStageOf(run), run.mode ? this.costOf(run.mode, wavesOf(run)) : 0, Date.now());
    // (POPUP-GUARD: a new run's notices start empty; its recap lists what its toasts said)
    if (this.noticeRun !== run.seed || !run.recap?.fights) clearNotices();
    this.noticeRun = run.seed;
    // (FIRST-HOUR-2 B: a new army run in a save's first runs hires more easily; marked once, as it begins, before it is counted)
    if (run.mode?.kind === 'army' && run.easyStart === undefined && run.summons === 0 && run.roster.length === 0 && easyStartFor(this.meta)) run.easyStart = true;
    // (FIRST-HOUR-2: an army run begun is counted toward the first runs' end; one taken up again is not, by its seed)
    if (run.mode?.kind === 'army' && countRunBegun(this.meta, run.seed)) saveMeta(this.meta);
    // (DEPTH-BUILD: an army run keeps a snapshot of the bonds as it starts, so its fights replay)
    if (run.mode?.kind === 'army' && !run.bonds) {
      const snap = bondSnapshot(this.meta);
      if (Object.keys(snap).length) run.bonds = snap;
    }
    // (the Nemesis War: the army's nemeses this run meets, and the waves they stand in, frozen as it starts)
    if (run.mode?.kind === 'army' && !run.nemesis) {
      const named = planRun(this.meta, run);
      if (named) run.nemesis = named;
      // (a trophy on a name plate is drawn from the gear atlas: it starts loading now)
      if (named?.members.some((x) => x.trophies?.length)) warmGearTextures();
    }
    // (KEPT-RELICS: the king's relics, as they are set now, with their ranks: the run carries them, so its fights replay)
    if (keptMode(run) && !run.keptRelics) {
      const load = loadoutOf(this.meta);
      if (load) run.keptRelics = load;
    }
    // (and of the mentors' perks: every run's, whatever its mode, FIX-PAID 2)
    takeLegacy(this.meta, run);
    this.run = run;
    this.syncPool();
    this.placed.clear();
    delete this.meta.firstMarch;
    saveMeta(this.meta);
    saveRun(run);
    this.setsOut = true;
    this.newBattle();
  }

  /** ARMY-FILMS: the first run against an army begins on the last few seconds of its film, its warlord come. Marked as it starts; the deploy waits under it.
   *  `setsOut`: a run is beginning, and its first board (which may wait for its pictures) is the one it plays over. None where an opening scene plays there already. */
  private setsOut = false;
  private marchFilm(): void {
    const army = this.run.mode?.kind === 'army' && this.run.stage === 1 ? this.run.mode.army : undefined;
    if (!army || !armyFilmsOn(!!this.auto) || reducedMotion()) return;
    const film = armyFilmShort(army, this.meta);
    if (!film) return;
    markFilm(this.meta, shortMark(army));
    saveMeta(this.meta);
    this.sceneHold++;
    this.sceneChain = this.sceneChain.then(() => playStory(film)).catch(() => undefined).then(() => void this.sceneHold--);
  }

  /** The deploy line's count: "4 of 5 placed", and "+ guest" when the run's guest stands on the field too (GUEST-HERO). */
  private placedWords(n: number): string {
    const g = guestOf(this.run);
    const gOn = !!g && this.b.units.some((u) => u.side === 'hero' && u.tag === g.id);
    return `${n - (gOn ? 1 : 0)} of ${squadLimit(this.run)} placed${gOn ? ' + guest' : ''}`;
  }

  /** A roster hero's boost for the fight: its grade, rank, level, gear and equipment, and its wounds. */
  private boostFor(h: Owned): Boost {
    // (GUEST-HERO: a guest fights as `guestBoost` says: its own lasting strength when the player owns it, else the party's level and rank)
    if (h.guest) return { ...guestBoost(this.run, this.meta, h), carry: hpShare(this.run, h.id) };
    // (RUN-GEAR: the kit as it fights this run, the found pieces in their slots and fresh from the field)
    // (DEPTH-BUILD: a mentor's legacy perk, from the run's snapshot, `legacy.ts`)
    return legacyBoost(this.run.legacy, h.kind, { ...boostOf(h, heroRank(this.meta, h.kind), levelOfKind(this.meta, h.kind), runKitStats(this.meta, this.run, h.kind, heroStats)), ...(awakenedOf(this.meta, h.kind) ? { awaken: awakenedOf(this.meta, h.kind) } : {}), carry: hpShare(this.run, h.id) });
  }

  /** Carry on with the saved run (a run saved between an event's card and the next fight picks its card up again). */
  private resume(): void {
    const r = loadRun();
    // (KEEP-EVE: the word is given: the first run sets out, on its army's film)
    if (this.meta.firstMarch) {
      delete this.meta.firstMarch;
      saveMeta(this.meta);
      this.setsOut = true;
    }
    // (LAST-WAVE RETRY: a run closed on its choice asks it again)
    if (r?.fell && mayFightAgain(r)) return this.askLastWave(r);
    // (FIX-SAVES: only a run whose board can be laid is taken up)
    if (r && !r.over && runLays(r)) this.run = r;
    this.syncPool();
    this.takeSpots();
    this.newBattle();
    if (this.run.boons) this.offerBoonsWhenClear();
    if (this.run.event) {
      const buffWas = JSON.stringify(this.run.buff ?? null);
      this.openEventWhenClear(() => this.events.openEvent(this.run, () => (saveRun(this.run), this.afterEvent(buffWas), this.refresh())));
    }
  }

  /** The draw pool is the party, except a daily challenge, which keeps its starting five. */
  private syncPool(): void {
    // (a quest battle keeps the party picked for it: QUEST-BATTLES)
    if (this.run.mode?.kind !== 'daily' && this.run.mode?.kind !== 'quest') this.run.pool = [...this.meta.party];
    // (SECRET-HEROES: the heroes still secret are never offered as a guest)
    const hide = secretsOf(this.meta);
    if (hide.length) this.run.hide = hide;
    else delete this.run.hide;
  }

  /** The result screen's stars: each pops in (CSS) with its reason and what it pays, and a chime; none for a loss. */
  private showStars(rating: Rating | null): void {
    const list = $('stars');
    list.replaceChildren();
    list.hidden = !rating;
    rating?.rules.forEach((rule, i) => {
      const row = document.createElement('div');
      row.className = rule.earned ? 'star on' : 'star';
      row.style.animationDelay = `${i * 0.45}s`;
      const gem = document.createElement('span');
      iconText(gem, rule.earned ? '★' : '☆');
      const text = document.createElement('b');
      text.textContent = rule.text;
      row.append(gem, text);
      if (rule.earned) {
        const pay = document.createElement('em');
        moneyText(pay, `+${STAR_CROWNS} crowns · +${STAR_GOLD} gold`);
        row.append(pay);
        setTimeout(() => {
          play('star');
          flyUp(`+${STAR_GOLD}`, pay, $('gold'), 'coin');
          flyUp(`+${STAR_CROWNS}`, pay, undefined, 'crown');
        }, 600 + i * 450);
      }
      list.append(row);
    });
  }

  /** The roster ids of the heroes on the field (the squad when none is placed yet). */
  private fielded(): number[] {
    const ids = this.b.units.filter((u) => u.side === 'hero' && u.tag !== undefined && !u.owner).map((u) => u.tag!);
    return ids.length ? ids : [...this.run.squad];
  }

  /** The short card over the march (WAVE-RECAP): held while the party walks, a cinematic plays or the home screen is up; then a moment to read it
   *  (longer with no march to watch), a fade, and the next wave's deploy, with no tap. A tap on the card goes on at once. */
  private stepPassing(dt: number): void {
    const p = this.passing;
    const card = $('result');
    if (p?.going) return this.goOn();
    if (!p || card.hidden) return;
    p.shown += dt;
    if (document.body.dataset.move) p.marched = true;
    // (JRPG-RECAP: the results screen waits for a tap, as a JRPG's does; the march goes on behind it)
    if (this.jr) return;
    if (document.body.dataset.move || this.sceneHold || this.homeUp || this.destinationReveal) return;
    p.wait += dt;
    // (POPUP-GUARD: a card with lines to read (a level, a find, a fall) stays long enough to read them, the march counted; a quiet
    // wave's card goes as quickly as it did)
    const stay = cardStay(p);
    if (p.wait >= stay - PASS_FADE_MS) card.classList.add('leaving');
    if (p.wait >= stay) this.passOn();
  }

  /** JRPG-RECAP: the results screen is going (a new fight): its clock stops and its parts are emptied. */
  /** CLOSE-SCREENS: the fight's result card is done with: hidden, emptied and its count-ups stopped, and kept shut while the battle
   *  stays ended (`refresh` would otherwise put it back up under whatever opens next: the owner's chest over the last recap). */
  private closeResult(): void {
    const shut = this.resultCloser;
    if (shut) shut();
    else this.dropResult();
  }
  private dropResult(): void {
    this.resultCloser = null;
    this.resultDone = true;
    $('result').hidden = true;
    this.frameResult();
    this.stopResults();
    for (const id of ['banner', 'summary', 'joke', 'stars', 'armyStars', 'oreDrop', 'dayResult', 'waveNotes', 'xp', 'fightStats']) $(id).replaceChildren();
  }

  /** FIX-UI: the full card at a fight's end stands in a standard ornate menu: its heading in the header, the report in the body, its ways on at
   *  the foot. The report's element is the short card's too (over the march, which has no frame and no button), so it is lent to the menu while
   *  the full card is up and goes back to its own place after. */
  private frameResult(): void {
    const result = $('result');
    const full = !result.hidden && !result.classList.contains('passing');
    if (full && !this.resultMenu) {
      const menu = ornateMenu({
        id: 'resultCard',
        title: '',
        label: 'The fight’s result',
        // (closed from outside its own buttons, by Escape: the same as its way on)
        onClose: () => {
          if (this.resultMenu !== menu) return;
          // (the menu is off the page by now, and the report lent to it with it: back on, out of sight, while the report goes home)
          menu.root.hidden = true;
          document.body.append(menu.root);
          this.unframeResult();
          menu.root.remove();
          // (LAST-WAVE RETRY: closed without a choice, the run waits at the camp: its Continue asks again)
          if (this.lossHeld(true)) {
            this.closeResult();
            endVictory();
            return this.home.open();
          }
          $('next').click();
        },
      });
      this.resultMenu = menu;
      // (LAST-WAVE RETRY: the phone's Back puts the choice away, unanswered; it would have pressed End the run)
      menu.root.addEventListener('omback', (e) => {
        if (!this.lossHeld(true)) return;
        e.preventDefault();
        menu.close();
      });
      // (where the report stands in the page, so the top bar and whatever opens after lie over it as they did)
      $('gacha').before(menu.root);
      menu.card.querySelector('.omTitle')!.replaceWith($('banner'));
      menu.body.append(result);
      menu.foot.append($('lastWave'), $('qbLeave'), $('seeRecap'), $('next'));
    } else if (!full && this.resultMenu) {
      const menu = this.resultMenu;
      this.unframeResult();
      menu.close();
    }
    this.resultMenu?.root.classList.toggle('jr', !!this.jr);
  }

  /** The report, its heading and its buttons back in their own places. */
  private unframeResult(): void {
    this.resultMenu = null;
    const result = $('result');
    $('gacha').before(result);
    result.prepend($('banner'));
    result.querySelector(':scope > .row')!.append($('lastWave'), $('qbLeave'), $('seeRecap'), $('next'));
  }

  private stopResults(): void {
    this.jr?.stop();
    this.jr = null;
    this.jrData = null;
    for (const id of ['jrHead', 'jrBody']) {
      $(id).hidden = true;
      $(id).replaceChildren();
    }
    $('result').classList.remove('jr');
  }

  /** The short card is done: it is closed now, and the next wave's deploy opens on the next frame (WAVE-START: the page has been laid out
   *  without the card by then, so the deploy can measure it for nothing). */
  private passOn(): void {
    if (!this.passing) return;
    this.passing.going = true;
    this.closeResult();
  }
  private goOn(): void {
    this.passing = null;
    // (the card's own look is dropped here)
    $('result').classList.remove('passing', 'leaving');
    this.afterResult();
  }

  /** The result screen's way on, once any recap has been seen. */
  private afterResult(): void {
    // (CLOSE-SCREENS: the result card is left, whichever way the game goes on)
    this.closeResult();
    // (a won battle's victory music ends with its results)
    endVictory();
    // (an army's last boss has fallen: the next army's unlock moment, if it opened one, then the armies)
    if (this.run.cleared && this.run.mode?.kind === 'daily') {
      this.closeResult();
      return this.home.open(this.dailyPay?.counted ? 'Daily cleared! The daily chest waits at the camp, bottom left.' : 'Daily cleared in practice.');
    }
    // (the Warchief's Muster won: home, and the Dark Council's Fallen, where his Head now hangs)
    if (this.run.cleared && this.run.mode?.kind === 'muster') {
      this.home.open('The Warchief has fallen: the Dark Council reshuffles.');
      return this.home.openCouncil('fallen');
    }
    // (LONG-ROAD: a stretch's end: its waystone's card, or the loss card's two ways back)
    if (this.run.over && this.run.mode?.kind === 'road') return this.roadEnd();
    if (this.run.cleared) return void this.armyWon();
    // (a lost run goes back to the main screen, with its summary)
    if (this.run.over) return this.goHome();
    saveRun(this.run);
    this.newBattle();
    // (LONG-ROAD 5: a waystone passed: its checkpoint banner over the next stretch's first board, once)
    if (this.roadPay) {
      showCheckpoint(this.roadPay);
      this.roadPay = null;
    }
    if (this.run.boons) this.offerBoonsWhenClear();
    // (an event waits between two fights: its card opens over the new stage's board)
    if (this.run.event) {
      const buffWas = JSON.stringify(this.run.buff ?? null);
      this.openEventWhenClear(() => this.events.openEvent(this.run, () => (saveRun(this.run), this.afterEvent(buffWas), this.refresh())));
    }
  }

  /** LIVES-KEPT: the lives spent and owed for in the fight going, into its saved wave, the moment they change (a hero falls or rises). */
  private keepWave(b: Battle): void {
    if (!b.lives || b.fall) return;
    const owed = owedBy(b);
    const key = keptKey(this.run, owed);
    if (this.kept?.b === b && this.kept.key === key) return;
    // (the first look at a fight writes nothing: the wave was saved as it began)
    const first = this.kept?.b !== b && !owed.lives && !owed.rite && !owed.down.length && b.lives.spent === 0;
    this.kept = { b, key };
    if (!first) keepLives(this.run, localStorage, owed);
  }
  private kept: { b: Battle; key: string } | null = null;

  /** TEN-LIVES: lives were spent in the tick just played (`lives.ts`): the run is told (its lives, a party fall's gold), the top bar
   *  counts down, and a fall of the whole party, or the clock bought back, has a line saying so. The fight is never held for it. */
  private onLives(b: Battle, events: readonly BattleEvent[]): void {
    // (FOES-TIRE: said once, in the lives' own line of words)
    if (events.some((e) => e.kind === 'tire')) reviveLine(TIRE_WORDS, Math.max(2000, readMs(TIRE_WORDS)));
    const lives = events.filter((e): e is Extract<BattleEvent, { kind: 'life' }> => e.kind === 'life');
    if (!lives.length) return;
    const before = livesLeft(this.run);
    const gold = settleLives(this.run, b);
    const left = livesLeft(this.run);
    this.heartsBurned += before - left;
    // (LIVES-KEPT, the owner's call: the lives go into the saved wave at once, so closing the page gives none back. Only they do: the run
    // whole is not written mid-fight (FIX-SAVES, `flushRules.ts`), and the wave is fought again as it began, but with the lives left:
    // `keepWave`)
    this.drawLives(this.run);
    play('sparkle');
    if (gold) {
      play('coinRecycle');
      flyUp(`+${gold}`, $('gold'), undefined, 'coin');
    }
    const lifeWords = (n: number) => `${n} ${n === 1 ? 'life' : 'lives'}`;
    for (const e of lives) {
      // (LAST RITES: a small word where the life would have gone down)
      if (e.rite !== undefined) wordUnder('Last Rites · no life spent', $('lives'));
      if (e.why === 'timer') continue;
      const words = e.why === 'all' ? `The whole party fell · ${lifeWords(e.to.length - (e.rite !== undefined ? 1 : 0))} spent, ${e.left} left. The party rises.` : `Out of time · ${lifeWords(before - left)} spent for more, ${e.left} left.`;
      reviveLine(words, Math.max(reducedMotion() ? 1200 : 2000, Math.min(4000, readMs(words))));
      // (the party is back on its feet: one of them says so)
      if (e.why === 'all' && !this.auto) revivedQuip(b.units.filter((u) => u.side === 'hero' && !UNITS[u.def].summon).map((u) => u.def), (k) => this.anchorOfKind(k));
    }
  }

  /** The lives at the top (TEN-LIVES: the party's ten, where the two hearts were; HEART-ROWS: a heart each, five to a row,
   *  `heartRowsRules.ts`): a full heart is a life held, a spent one the same heart faded to black. A life spent fades its heart (several
   *  at once, one after another), at once with reduced motion. Only runs with lives show them. */
  private drawLives(run: Run): void {
    const box = $('lives');
    box.hidden = !hasLives(run);
    if (box.hidden) return;
    // (in a fight the fight's own count is the freshest: a life spent this tick shows at once)
    const left = this.b?.lives && this.b.phase !== 'deploy' ? this.b.lives.left : livesLeft(run);
    const max = livesMax(run);
    const key = `${left}:${max}:${run.orders?.mod ?? ''}`;
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.title = heartsLabel(left, max, REVIVE_MS / 1000);
    box.setAttribute('aria-label', box.title);
    box.classList.toggle('low', left > 0 && left <= 3);
    box.classList.toggle('none', left <= 0);
    // (the hearts are kept from draw to draw, so a spent one can fade where it stands; made afresh only when the run's all changes)
    let rows = box.querySelector<HTMLElement>('.hearts');
    if (!rows || rows.childElementCount !== max) {
      rows?.remove();
      rows = document.createElement('span');
      rows.className = 'hearts';
      rows.dataset.rows = String(heartRows(max));
      for (let i = 0; i < max; i++) {
        const img = document.createElement('img');
        img.src = heartUrl;
        img.alt = '';
        img.draggable = false;
        rows.append(img);
      }
      box.prepend(rows);
      this.livesShown = Math.min(this.livesShown, max);
    }
    const hearts = [...rows.children] as HTMLImageElement[];
    hearts.forEach((img, i) => (img.className = heartFull(i, left) ? 'full' : 'spent'));
    // (a life just spent: its heart flares, shrinks and settles dark; not on the first draw, nor with reduced motion)
    if (!reducedMotion()) {
      for (const { i, delay } of heartFades(this.livesShown, left, max)) {
        hearts[i]?.animate(
          [
            { transform: 'scale(1)', filter: 'none', offset: 0 },
            { transform: 'scale(1.3)', filter: 'brightness(1.9) drop-shadow(0 0 4px #ffd27a)', offset: 0.22 },
            { transform: 'scale(0.82)', filter: 'grayscale(1) brightness(0.14)', offset: 0.7 },
            { transform: 'scale(1)', filter: 'grayscale(1) brightness(0.14)', offset: 1 },
          ],
          { duration: HEART_FADE_MS, delay, easing: 'ease-out', fill: 'backwards' },
        );
      }
    }
    this.livesShown = left;
    box.querySelector('.marchBadge')?.remove();
    const line = ordersLine(run.orders);
    if (line && run.orders?.mod) {
      const badge = document.createElement('button');
      badge.className = 'marchBadge';
      badge.textContent = marchDef(run.orders.mod).icon;
      badge.title = line;
      badge.setAttribute('aria-label', line);
      badge.addEventListener('click', (e) => {
        e.stopPropagation();
        toastLines([line]);
      });
      box.append(badge);
    }
  }

  /** Add the fight just ended (stats, time, pay) to the run's recap. */
  private noteRecap(gains: Record<string, number>, ups: LevelUp[], won: boolean, settled = true): void {
    const grades: Record<string, number> = {};
    for (const u of this.b.units) if (u.side === 'hero' && u.owner === undefined) grades[u.def] = Math.max(grades[u.def] ?? 1, u.grade ?? 1);
    noteFightStats(this.run, this.stats, this.b.t, won, grades);
    notePayout(this.run, gains, ups, settled ? this.crownGain : 0, this.run.cleared ? this.runStars?.chests.length ?? 0 : 0);
  }

  /** The daily chest on the result card: its picture, where it went, and the bonus stars it earned (nothing for any other fight, or a daily not yet cleared). */
  private drawDailyResult(run: Run): void {
    const box = $('dayResult');
    const pay = this.dailyPay;
    box.hidden = !(run.mode?.kind === 'daily' && run.cleared);
    box.replaceChildren();
    if (box.hidden) return;
    const stars = dailyBonus(run);
    const note = document.createElement('span');
    iconText(note, !pay?.counted ? 'Practice: no chest this time' : `Daily chest in your stash · ${stars.map((r) => `${r.earned ? '★' : '☆'} ${r.text}`).join(' · ')}`);
    if (pay?.counted) box.append(chestPicture('daily', 2).root);
    box.append(note);
  }

  /** FIRST-HOUR-4: the run that has ended is an army beaten: its result card is the whole of its end. */
  private armyDone(): boolean {
    return this.run.mode?.kind === 'army' && !!this.run.cleared;
  }

  /** The full recap of the run that has ended, then the way on (the home screen, or the armies). */
  private showRunRecap(): void {
    const run = this.run;
    // (RUNE-FLOAT-END: the run's end card: no drop or held rune outlives the run)
    this.runeFloat.dropAll(true);
    const army = armyOfRun(run);
    const won = !!run.cleared;
    const daily = run.mode?.kind === 'daily' ? run.mode.date : 0;
    const muster = run.mode?.kind === 'muster';
    const head = muster
      ? won
        ? { title: 'The Warchief falls!', tone: 'won' as const, line: `The Dark Council’s Muster is broken in ${count(run.recap?.fights ?? 0, 'fight')}` }
        : { title: 'The Muster holds', tone: 'lost' as const, line: `The Warchief’s Council stopped you at wave ${run.best} of 3. Losing costs nothing: call the Muster again.` }
      : run.mode?.kind === 'road'
      ? won
        ? { title: `Waystone ${run.mode.leg} reached!`, tone: 'won' as const, line: `The Long Road, stage ${roadStageOf(run)}: the stone lights` }
        : { title: 'The road holds you', tone: 'lost' as const, line: `The Long Road stopped you at stage ${roadStageOf(run)}` }
      : daily
      ? won
        ? { title: 'Daily cleared!', tone: 'won' as const, line: `The ${this.dailyBossOf(run)} has fallen in ${count(run.recap?.fights ?? 0, 'fight')}` }
        : { title: `Daily over · wave ${run.best}/${DAILY_WAVES}`, tone: 'lost' as const, line: `The ${this.dailyBossOf(run)} ${run.best >= DAILY_WAVES ? 'still stands' : 'was not reached'}: ${count(dailyCleared(run), 'wave')} cleared` }
      : won
      ? { title: 'Army defeated!', tone: 'won' as const, line: `${army?.name ?? 'The run'} cleared in ${count(run.recap?.fights ?? 0, 'fight')}` }
      : { title: 'Run over', tone: 'lost' as const, line: army ? `${theArmy(army.name)} held at wave ${run.best} of ${army.waves.length}` : `Fell at stage ${run.best} · ${count(run.roster.length, 'hero', 'heroes')} owned · ${count(run.summons, 'hire')}` };
    const joke = Rng.from(run.seed, won ? 0x7e1 : 0x7e2).pick(won ? RECAP_WIN : RECAP_LOSS);
    // (a real defeat, no heart left: a few pointers on how to come back stronger, each with its way there once the recap is left)
    const advice = !won && !this.auto ? { tips: comebackTips(this.meta, { army: army?.id, tier: army ? tierOfRun(run) : 0, party: this.meta.party, shut: shutFeatures(this.meta), next: this.nextOf(), ...(daily ? { daily: { date: daily, runes: run.runes?.bag.length ?? 0, grow: (pointedArmy(this.meta) ?? ARMIES[0]).id } } : {}) }), onGo: (go: ComebackGo) => void this.revealEarned().then(() => (this.afterResult(), this.home.goTo(go))) } : undefined;
    // (JRPG-RECAP: the run's results screen at the top: each hero's XP over the run, the MVP, the gold and crowns counted up)
    const results = runResult(this.meta, recapOf(run), head, { cleared: recapOf(run).cleared, hearts: heartsBurned(recapOf(run)) }, run);
    // (KEPT-RELICS 4: the bosses' trophies, home as relic shards)
    const found = foundRow(run.foundHome);
    // (SPELL-SLOTS: a slot the run's stars opened is told here, so the recap's news has its line)
    this.tellSpellSlots();
    showRecap(recapOf(run), { ...head, joke, results, found, notices: toldNotices(), equipmentStep: (kind) => awakenedOf(this.meta, kind) }, () => void this.revealEarned().then(() => this.afterResult()), advice);
  }

  /** A run has ended: back to the main screen, showing what it earned. */
  private goHome(): void {
    clearRises();
    this.runeFloat.dropAll(true);
    this.riseToken++;
    const r = this.run;
    const army = armyOfRun(r);
    this.closeResult();
    this.home.open(r.mode?.kind === 'road' ? `The Long Road stopped you at stage ${roadStageOf(r)}. Set out again from its signpost.` : r.mode?.kind === 'muster' ? (r.cleared ? 'The Warchief has fallen: the Dark Council reshuffles.' : 'The Warchief’s Muster holds. Call it again from the Dark Council.') : r.mode?.kind === 'daily' ? `Daily over at wave ${r.best}/${DAILY_WAVES}. Tomorrow's boss waits.` : army ? `${theArmy(army.name)} stopped you at wave ${r.best}/${army.waves.length}. Heroes keep their levels: go again.` : `The run ended at stage ${r.best}: +${this.crownGain} crowns earned`);
  }

  /** The camp's next fight, for the loss's advice (`pointedFight`). */
  private nextOf(): { army: string; tier: number } | undefined {
    const f = pointedFight(this.meta);
    return f ? { army: f.army.id, tier: f.tier } : undefined;
  }

  /** An army's last boss has fallen: if that opens the next army, its end card comes first (UNLOCK-ONCE: unless the army's last-stand
   *  film already showed it), then the armies screen. */
  private async armyWon(): Promise<void> {
    const army = armyOfRun(this.run)!;
    this.closeResult();
    const next = this.pay?.unlocked ?? undefined;
    this.home.open();
    // (FIRST-HOUR 2, the director's call: a clear that opens the next army shows that army's card, not the cleared one's with Hard chosen,
    // which is a much harder step. Otherwise a chest this clear earned went to the stash and the army's own card opens, its chest ticked.)
    // (FIRST-HOUR-3: a new save's camp shows the Sanctum's call first; the next army's card waits until the first summon is made)
    if (sanctumFirst(this.meta, true)) return;
    // (FIRST-HOUR-3: and, once per gate, while a building's call stands open with its price in hand, the camp, its call glowing)
    if (holdForGate(this.meta)) {
      saveMeta(this.meta);
      this.home.open();
      return;
    }
    // (NEXT-FIGHT: the war table opens on the fight the party is most ready for; with none, as before)
    // (FIRST-WIN: a newcomer stays at the camp, which points to the fight they can win; no card of an army they cannot)
    if (newcomer(this.meta)) return;
    // (SECOND-HOUR: news owed is told first, at the camp)
    if (this.notices.waiting) return;
    // (FIX-RUNS: but the army this clear has just opened comes first, past a new save's second fight: `focusAfterClear`)
    const focus = focusAfterClear(this.meta, army.id, next?.id, !!this.runStars?.chests.length);
    // (the card's own button goes to the new army; Continue to the armies, on the one just cleared)
    const before = next ? ARMIES[armyIndex(next.id) - 1] : undefined;
    if (before && (await this.tellUnlock({ kind: 'nextArmy', after: before.id }))) return;
    this.home.openArmies(focus);
  }

  /** Two fingers are down on the board: a pinch begins (a hero being dragged stays where it was). */
  private startPinch(): void {
    this.hold.cancel();
    if (this.drag) {
      this.drag = null;
      this.endDrag();
    }
    const [a, b] = [...this.touches.values()];
    this.pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y), z0: this.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }

  /** The pinch: zoom by the fingers' spread, about the point between them, which the board follows as they move. */
  private pinchMove(): void {
    const p = this.pinch!;
    const [a, b] = [...this.touches.values()];
    if (!a || !b) return;
    const { lo, hi } = this.camLimits();
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    this.zoomTo(pinchZoom(p.z0, p.d0, Math.hypot(a.x - b.x, a.y - b.y), lo, hi), p.mx, p.my, mx, my);
    // (the next move starts from here: the zoom and the point between the fingers so far)
    p.d0 = Math.hypot(a.x - b.x, a.y - b.y);
    p.z0 = this.zoom;
    p.mx = mx;
    p.my = my;
  }

  private dragMove(e: PointerEvent): void {
    const d = this.drag;
    if (!d) return;
    if (d.pan && d.moved) this.hover = null;
    else this.aim(e);
    if (d.pan) {
      if (this.fall && this.b.phase === 'deploy') return;
      if (!d.moved && !pastDrag(e.clientX - d.x, e.clientY - d.y)) return;
      d.moved = true;
      // (a manual pan pauses the fight camera's follow for a few seconds; in a fight, the camera is the player's until the next wave)
      this.pausedUntil = performance.now() + PAUSE_MS;
      // (in a deploy too, so the close view of the placement rows lets go of a player who pans away: DEPLOY-ZOOM)
      if (this.b.phase === 'fight' || this.b.phase === 'deploy') this.takeCam();
      this.held = null;
      this.cx = d.pan.cx - (e.clientX - d.x) / this.world.scale.x;
      this.cy = d.pan.cy - (e.clientY - d.y) / this.world.scale.y;
      this.tx = this.cx;
      this.ty = this.cy;
      this.clampCam();
      this.place();
      return;
    }
    if (!d.id) return;
    if (!d.moved && !pastDrag(e.clientX - d.x, e.clientY - d.y)) return;
    const first = !d.moved;
    d.moved = true;
    this.chosen = d.id;
    // (DEPLOY-INSPECT: a hero in the hand is being moved, not read: its stats close while it is held)
    if (first) this.syncInspect();
    // (ONE-OF-EACH: a bench copy of a kind already on the field says so as it is picked up; it can still merge into it or swap in on its tile)
    if (first && !d.fromBoard && !this.onBoard(d.id)) {
      const twin = fieldTwin(this.b, this.run, Number(d.id));
      const h = heroOf(this.run, Number(d.id));
      if (twin?.tag !== undefined && h && !canMerge(this.run, h.id, twin.tag)) twinNote(isDown(this.run, h.id) ? downWords(heroName(h.kind)) : sitsOut(this.run, h.id) ? sitOutWords(heroName(h.kind)) : twinWords(heroName(h.kind), false), e.clientX, e.clientY - 40);
    }
    // (a card dragged off the bench in the deploy phase shows the recycle area; over it the card is let go to sell it)
    // (THE FALL: nobody is sent away, the camera keeps to the tiles, and no panel lies over the bench)
    if (!d.fromBoard && this.b.phase === 'deploy' && !this.fall) {
      $('recycleGold').textContent = `+${recycleValue(this.run)}`;
      // (RECYCLE-SPOT: in the board's top-left corner under the top bar, far from the bench and its matches)
      const z = zoneSpot(Math.round($('top').getBoundingClientRect().bottom));
      const el = $('recycleZone');
      el.style.left = `${z.cx - z.r}px`;
      el.style.top = `${z.cy - z.r}px`;
      el.hidden = false;
      $('bench').querySelector(`[data-id="${d.id}"]`)?.classList.add('dragging');
    }
    // (THUMB-HUD: the hero is held lifted over the finger, a little larger, so neither the finger nor the hand hides it)
    const held = heroOf(this.run, Number(d.id))!;
    this.ghost.texture = framesOf(lookSheet(held.kind, heroRank(this.meta, held.kind), held.grade), 'idle')[0];
    this.ghost.scale.set(this.scale * this.defOf(d.id).scale * HELD_SCALE);
    this.ghost.position.set(e.clientX - colLeft(), e.clientY - HOLD_LIFT);
    this.ghost.visible = true;
    // (the cards it can merge with glow, the one under the finger the brightest; on the board the held hero snaps to a match within a
    // generous reach, and stays on it a little past that)
    const onto = this.mergeTargetAt(d.id, e.clientX, e.clientY, d.snap ?? null);
    d.snap = onto;
    this.snapGhost(onto);
    for (const c of $('bench').children as HTMLCollectionOf<HTMLElement>) {
      c.classList.toggle('mergeCan', canMerge(this.run, Number(d.id), Number(c.dataset.id)));
      c.classList.toggle('mergeHot', onto !== null && c.dataset.id === String(onto));
    }
    const sell = zoneHot({ mergeOnto: onto, fromBoard: !!d.fromBoard, finger: { x: e.clientX, y: e.clientY }, zone: recycleZoneNow() });
    $('recycleZone').classList.toggle('hot', sell);
    pushTrail((d.trail ??= []), { x: e.clientX, y: e.clientY, t: e.timeStamp });
    this.markReturn(d.id, onto === null && !sell && overReturn(e.clientX, e.clientY));
    // (EASY-MERGE: over a match's body the lit tile is the match's own, not the one under the finger, so the board shows the drop merges)
    const ontoUnit = onto !== null ? this.b.units.find((u) => u.side === 'hero' && u.tag === onto) : undefined;
    this.hover = sell ? null : ontoUnit ? [ontoUnit.u, ontoUnit.v] : this.tileAtScreen(e.clientX, e.clientY - HOLD_LIFT);
    this.litMerges(d.id, onto, e.clientX, e.clientY);
    this.markTiles();
  }

  private dragEnd(e: PointerEvent): void {
    const d = this.drag;
    if (!d) return;
    // (a tap on the board with a spell chosen casts it there)
    if (this.b.phase === 'fight' && this.spell && !d.moved && (e.target as HTMLElement) === this.app.canvas) {
      const tile = this.tileAtScreen(e.clientX, e.clientY);
      const to = tile && snapSpell(this.b, this.spell, ...tile);
      const plan = to && aimPlan(this.b, this.spell, ...to);
      if (to && castSpell(this.b, this.spell, ...to)) {
        if (plan) this.flashCast(plan);
        coach.event('spell');
        if (this.fall) fallDid(this.fall.kept, 'spell');
        this.afterCast();
        this.glanceAt(this.spell, ...to);
        this.spell = null;
        // (THUMB-HUD: cast, the fan shuts)
        this.fan.close();
      }
      return this.endDrag();
    }
    // (THUMB-HUD: a tap on the board with the fan open and no spell chosen shuts it)
    if (this.b.phase === 'fight' && this.fan.open && !d.moved && (e.target as HTMLElement) === this.app.canvas) {
      this.fan.close();
      return this.endDrag();
    }
    // (HERO-LIVE-STATS: a tap on the board mid-fight picks the hero under it for the stats panel; the same hero again, or anywhere else,
    // brings the skills back)
    if (this.b.phase === 'fight' && !this.spell && !d.moved && (e.target as HTMLElement) === this.app.canvas) {
      this.hud.pick(pickOnTap(this.hud.picked, this.heroAtTap(e.clientX, e.clientY)));
      return this.endDrag();
    }
    if (this.b.phase !== 'deploy' || (d.pan && d.moved)) return this.endDrag();
    // (ONE-RUNE: with a rune chosen, a tap on a hero, its tile or its card gives it; a tap on the empty board only puts it back down)
    if (this.runeFloat.choosing && !d.moved && (!d.fromBoard || (e.target as HTMLElement) === this.app.canvas)) {
      const tile = d.fromBoard && !d.id ? this.tileAtScreen(e.clientX, e.clientY) : null;
      const tag = d.id ? Number(d.id) : tile ? unitAt(this.b, tile[0], tile[1])?.tag : undefined;
      const h = tag !== undefined ? heroOf(this.run, tag) : undefined;
      const kind = h && !h.guest ? h.kind : undefined;
      if (d.fromBoard) this.runeFloat.giveAt(e.clientX, e.clientY, kind);
      else if (kind) this.runeFloat.giveTo(kind);
      else this.runeFloat.letGo();
      return this.endDrag();
    }
    if (d.moved && d.id) {
      // dropped: on a tile of the heroes' rows, or back on the bench
      const tile = this.tileAtScreen(e.clientX, e.clientY - HOLD_LIFT);
      const onto = this.mergeTargetAt(d.id, e.clientX, e.clientY, d.snap ?? null);
      // (RECYCLE-SPOT: a match in reach always merges; only a bench hero let go inside the zone's drawn circle recycles, and that asks)
      const out = dropOutcome({ mergeOnto: onto, fromBoard: !!d.fromBoard, finger: { x: e.clientX, y: e.clientY }, zone: recycleZoneNow() });
      if (out === 'merge') this.mergeHeroes(Number(d.id), onto!);
      else if (out === 'recycle') this.recycleDropped(d.id);
      // (BENCH-TITLES: a hero on the board let go anywhere over the bench's wide area, or flicked down toward it, goes back)
      else if (this.onBoard(d.id) && (overReturn(e.clientX, e.clientY) || (d.fromBoard && flickToBench([...(d.trail ?? []), { x: e.clientX, y: e.clientY, t: e.timeStamp }], panelBox())))) this.takeBack(d.id);
      else if (tile && this.twinDrop(d.id, tile, e.clientX, e.clientY)) {
        /* (ONE-OF-EACH: swapped in for its twin, or refused with a note) */
      } else if (tile && this.canPut(d.id, tile)) this.put(d.id, tile);
      else if (overBench(e.clientX, e.clientY)) this.takeBack(d.id);
      this.chosen = null;
    } else if (d.fromBoard && (e.target as HTMLElement) === this.app.canvas) {
      // a tap on the board: choose a hero (DEPLOY-INSPECT: its stats open over the bench), put the chosen one down or merge it, or let it go
      const tile = this.tileAtScreen(e.clientX, e.clientY);
      const there = tile ? unitAt(this.b, tile[0], tile[1]) : undefined;
      if (d.id && d.id === this.chosen) {
        // (DEPLOY-INSPECT: the same hero again closes its stats; it went back to the bench before, which a drag to the bench still does)
        this.chosen = null;
      } else if (this.chosen && this.mergeTargetAt(this.chosen, e.clientX, e.clientY, null, true) !== null) {
        // (THUMB-HUD: a chosen hero, then a tap on or near its lit match's body (not only its tile), merges them)
        this.mergeHeroes(Number(this.chosen), this.mergeTargetAt(this.chosen, e.clientX, e.clientY, null, true)!);
        this.chosen = null;
      } else if (this.chosen && there?.tag !== undefined && canMerge(this.run, Number(this.chosen), there.tag)) {
        // (a chosen hero tapped onto its match on the board merges into it)
        this.mergeHeroes(Number(this.chosen), there.tag);
      } else if (this.chosen && tile && this.twinDrop(this.chosen, tile, e.clientX, e.clientY)) {
        this.chosen = null;
      } else if (this.chosen && tile && this.canPut(this.chosen, tile)) {
        this.put(this.chosen, tile);
        this.chosen = null;
      } else this.chosen = d.id || null;
    } else if (!d.fromBoard && this.chosen && this.chosen !== d.id && canMerge(this.run, Number(this.chosen), Number(d.id))) this.mergeHeroes(Number(this.chosen), Number(d.id));
    // (MERGE-MARK: a tap on a card ready to merge merges it with its match)
    else if (!d.fromBoard && !this.chosen && tapMerge(mergeReady(this.run), Number(d.id), d.moved, this.b.phase === 'deploy', !!this.auto)) this.tapMerge(Number(d.id));
    else if (!d.fromBoard) this.chosen = this.chosen === d.id ? null : d.id;
    this.endDrag();
  }

  private endDrag(): void {
    if (this.drag?.moved) this.draggedAt = performance.now();
    this.drag = null;
    $('recycleZone').hidden = true;
    $('recycleZone').classList.remove('hot');
    for (const c of $('bench').querySelectorAll('.dragging, .mergeCan, .mergeHot')) c.classList.remove('dragging', 'mergeCan', 'mergeHot');
    this.markReturn(null, false);
    this.litMerges(null, null, 0, 0);
    this.hover = null;
    this.ghost.visible = false;
    this.refresh();
    this.markTiles();
  }

  /** MERGE-MARK: a tap on a ready card's badge, or the card: the match's rim flares, a thread of gold runs to it (its card, or where it
   *  stands on the board), then the pair merges as Auto merge would (the fielded one, or the older, is the one that stays). */
  private merging = false;
  /** FIX-FINGERS: the pair merging now, and the ready heroes tapped meanwhile, merged in turn: a tap on the next pair while the first one's
   *  thread of gold still ran was lost. */
  private mergingPair: readonly number[] = [];
  private mergeNext: number[] = [];
  private tapMerge(id: number): void {
    if (performance.now() - this.draggedAt < 400) return;
    if (this.merging) {
      if (!this.mergingPair.includes(id) && !this.mergeNext.includes(id)) this.mergeNext.push(id);
      return;
    }
    const pair = tapMerge(mergeReady(this.run), id, false, this.b.phase === 'deploy', !!this.auto);
    if (!pair) return;
    const card = $('bench').querySelector<HTMLElement>(`.card[data-id="${id}"]`);
    const other = pair[1];
    const otherCard = $('bench').querySelector<HTMLElement>(`.card[data-id="${other}"]`);
    const unit = this.b.units.find((u) => u.side === 'hero' && u.tag === other && u.alive);
    const sp = unit && this.sprites.get(unit.id);
    let to: HTMLElement | { x: number; y: number } | null = otherCard && !otherCard.classList.contains('placed') ? otherCard : null;
    if (!to && sp) {
      const box = this.app.canvas.getBoundingClientRect();
      const k = box.width / (this.app.renderer.screen.width || box.width);
      const g = sp.root.toGlobal({ x: 0, y: -sp.tall * 0.5 });
      to = { x: box.left + g.x * k, y: box.top + g.y * k };
    }
    this.chosen = null;
    const merge = () => {
      this.merging = false;
      if (this.b.phase !== 'deploy') return void (this.mergeNext = []);
      const now = mergeReady(this.run).find((p) => p.includes(id));
      if (now) this.mergeHeroes(now[0], now[1]);
      this.lightChosen();
      // (one merged into the pair just made is gone, or has no match now: passed over)
      for (let next = this.mergeNext.shift(); next !== undefined && !this.merging; next = this.merging ? undefined : this.mergeNext.shift()) if (heroOf(this.run, next)) this.tapMerge(next);
    };
    this.merging = true;
    this.mergingPair = pair;
    if (card && to) playMergeThread(card, to, merge);
    else merge();
  }

  /** DEPLOY-INSPECT: the chosen hero's stats, moves and runes over the bench while the board is set (`deployShown`); none while a hero is
   *  held or in a fight. A placed hero is read as it stands on the board; a bench hero from a unit made on a copy of the battle, so the
   *  battle itself never changes. Rewritten when the hero changes, or with `force` (the page's refresh: a merge, a rune set, a level). */
  private syncInspect(force = false): void {
    if (!this.inspect) return;
    const id = this.fall ? null : deployShown(this.b.phase, this.chosen, !!this.drag?.moved);
    const h = id !== null ? heroOf(this.run, Number(id)) : undefined;
    // (opening: the panel takes the height the traits, relics and bench had, so the board above stays where it is)
    if (h && !document.body.classList.contains('deployInspect')) {
      const boxes = ['traits', 'traitLine', 'relics', 'benchWrap'].map((k) => document.getElementById(k)!).filter((el) => el.offsetHeight > 0).map((el) => el.getBoundingClientRect());
      const tall = boxes.length ? Math.max(...boxes.map((r) => r.bottom)) - Math.min(...boxes.map((r) => r.top)) : 0;
      document.body.style.setProperty('--inspect-h', `${Math.max(180, Math.round(tall))}px`);
    }
    document.body.classList.toggle('deployInspect', !!h);
    if (!h) {
      if (this.inspect.shown !== null) this.inspect.show(null, undefined);
      this.inspectKey = '';
      return;
    }
    const key = `${h.id}|${h.grade}|${this.onBoard(String(h.id))}`;
    if (!force && key === this.inspectKey) return;
    this.inspectKey = key;
    const placed = this.b.units.find((x) => x.side === 'hero' && x.tag === h.id && x.owner === undefined);
    const boost = this.boostFor(h);
    const u = placed ?? addUnit({ ...this.b, units: [...this.b.units] }, h.kind, -1, -1, boost, h.id);
    this.inspect.inspect(u, deployOf(this.b, u, { power: powerOf(h.kind, boost), worn: h.guest ? undefined : this.run.runes?.worn[h.kind], sockets: !!placed && !h.guest && !!this.run.runes && !this.auto, xp: (x) => this.inspectXp(x), soFar: { before: recapOf(this.run).heroes[h.kind], label: 'This run so far' },
      // (FIX-FINGERS: a bench hero can be recycled from here: the button for it was on the card this panel covers. Not the last hero, a
      //  quest's required one or a guest)
      ...(!placed && this.run.roster.length > 1 && !isCastHero(this.run, h) && !h.guest ? { recycle: recycleValue(this.run) } : {}) }));
  }

  /** RUN-TALLY: the run tally's heading: the wave being fought. */
  private runTallyLabel(): string {
    const run = this.run;
    return runLabel(run.stage, recapOf(run).fights);
  }

  private inspectXp(u: Unit): { into: number; need: number } | undefined {
    const p = progressOf(this.meta.xp[u.def] ?? 0);
    return p.level !== (u.level ?? 1) ? undefined : { into: p.into, need: p.need };
  }

  /** THUMB-HUD: tap to merge. While a hero is chosen between waves (a tap on its card or on it on the board), its matches light as they
   *  do while it is held (the board's pulse, the cards' gold), so a tap on one merges them; with none chosen they go out. */
  private lightChosen(): void {
    this.syncInspect();
    // (a hero held lights its own matches: `litMerges` from the drag)
    if (this.drag) return;
    const id = this.b.phase === 'deploy' ? this.chosen : null;
    this.litMerges(id, null, 0, 0);
    for (const c of $('bench').children as HTMLCollectionOf<HTMLElement>) c.classList.toggle('mergeCan', id !== null && canMerge(this.run, Number(id), Number(c.dataset.id)));
  }

  /** THUMB-HUD: the held hero snapped to its match `onto` on the board is drawn standing over it, as the two will merge; else it is held
   *  over the finger. */
  private snapGhost(onto: number | null): void {
    const u = onto !== null ? this.b.units.find((x) => x.side === 'hero' && x.tag === onto && x.alive) : undefined;
    const s = u && this.sprites.get(u.id);
    if (!s) return void (this.ghost.alpha = 0.85);
    const k = this.world.scale.x;
    // (a little up and to the side of the match's feet, so both are seen; the canvas's own px)
    this.ghost.position.set(this.world.x + s.x * k + 10 * k, this.world.y + s.y * k - 8 * k);
    this.ghost.alpha = 0.95;
  }

  /** EASY-MERGE: while hero `id` is held, every match on the board wears a gold outline, the one a drop would merge into (`onto`) the
   *  brightest, and "Merge → ★★" shows over the held hero while letting go would merge. `id` null puts it all out. Looks only. */
  private litMerges(id: string | null, onto: number | null, x: number, y: number): void {
    for (const u of this.b.units) {
      const s = this.sprites.get(u.id);
      if (!s) continue;
      const match = id !== null && u.side === 'hero' && u.tag !== undefined && String(u.tag) !== id && canMerge(this.run, Number(id), u.tag);
      s.mergeLit = !match ? 0 : u.tag === onto ? 2 : 1;
    }
    const tag = document.getElementById('mergeTag');
    if (!tag) return;
    tag.hidden = onto === null;
    if (onto === null) return;
    // (THUMB-HUD: what the two make, the grade the match rises to; over the held hero, which is drawn over the match it is snapped to, or
    // over the finger; kept on the screen)
    const words = mergePreview(heroOf(this.run, onto)?.grade ?? 1);
    // (ART-SWEEP: its stars drawn as the painted rank stars)
    if (tag.dataset.words !== words) {
      tag.dataset.words = words;
      iconText(tag, words);
    }
    const unit = this.b.units.find((u) => u.side === 'hero' && u.tag === onto && u.alive);
    const sp = unit && this.sprites.get(unit.id);
    const k = this.world.scale.x;
    const at = sp ? { x: colLeft() + this.world.x + sp.x * k, y: this.world.y + sp.y * k - 8 * k } : { x, y: y - HOLD_LIFT };
    const top = at.y - Math.max(30, this.ghost.height) - 8;
    tag.style.left = `${Math.max(56, Math.min(innerWidth - 56, at.x))}px`;
    tag.style.top = `${Math.max(4, top)}px`;
  }

  /** Whether roster hero `id` stands on the board now. */
  private onBoard(id: string): boolean {
    return this.b.units.some((u) => u.side === 'hero' && String(u.tag) === id);
  }

  /** BENCH-TITLES: while a hero standing on the board is dragged, the bench's panel is outlined as the place to send it back, and
   *  lit with "Return to bench" while the finger is over it (`hot`). Nothing shows for a bench hero not on the board, or `id` null. */
  private markReturn(id: string | null, hot: boolean): void {
    const can = id !== null && this.onBoard(id);
    const panel = $('panel');
    panel.classList.toggle('returnCan', can && !hot);
    panel.classList.toggle('returnHot', can && hot);
    const tag = $('returnTag');
    tag.hidden = !can;
    if (can) tag.replaceChildren(medal('g-down'), hot ? 'Return to bench' : 'Drag here for the bench');
  }

  /** The hero a dragged hero `id` would merge into if let go at (x, y): a matching card on the bench under the finger or a few px from it,
   *  or a matching hero on the board whose drawn body the finger (or the held hero's feet over it) is over, padded so a drop a little off
   *  still merges (MERGE-TWO, EASY-MERGE: `mergeDropRules.ts`). The nearest match wins. Null when there is none. */
  private mergeTargetAt(id: string, x: number, y: number, prev: number | null = null, tap = false): number | null {
    const want = Number(id);
    const cards: DropBody[] = [];
    for (const c of $('bench').querySelectorAll<HTMLElement>('.card')) {
      if (!c.dataset.id || c.dataset.id === id) continue;
      const r = c.getBoundingClientRect();
      if (!r.width) continue;
      cards.push({ id: Number(c.dataset.id), box: { x: r.left, y: r.top, w: r.width, h: r.height }, match: canMerge(this.run, want, Number(c.dataset.id)) });
    }
    const card = mergeDropTarget(cards, [{ x, y }], CARD_PAD);
    if (card !== null) return card;
    // (over the bench's panel the board's heroes behind it are not aimed at)
    if (overBench(x, y)) return null;
    const k = this.world.scale.x;
    const bodies: DropBody[] = [];
    for (const u of this.b.units) {
      if (u.side !== 'hero' || u.tag === undefined || !u.alive || String(u.tag) === id) continue;
      const s = this.sprites.get(u.id);
      if (!s) continue;
      const box = bodyBox(colLeft() + this.world.x + s.x * k, this.world.y + s.y * k, s.tall, 32 * Math.max(1, u.size ?? 1), k);
      bodies.push({ id: u.tag, box, match: canMerge(this.run, want, u.tag) });
    }
    // (THUMB-HUD: the finger and the lifted hero's feet; a generous reach, and the match held a move ago kept a little past it)
    // (a tap has no hero held over the finger: the finger alone)
    return snapTarget(bodies, tap ? [{ x, y }] : [{ x, y }, { x, y: y - HOLD_LIFT }], prev);
  }

  /** Merge hero `aId` into hero `bId` by hand (dragged or tapped onto it, between waves only). */
  private mergeHeroes(aId: number, bId: number): void {
    if (this.b.phase !== 'deploy') return;
    const before = this.rosterShots();
    const m = merge(this.run, aId, bId);
    if (m) {
      coach.event('merge');
      if (this.fall && !this.fallHelps) fallDid(this.fall.kept, 'merge');
      this.showMerges([m]);
      this.showRisen([m.id], before);
    }
  }

  /** HERO-RISE: every hero of the run's roster as the fight would make it now (each read on a scratch copy of the battle: nothing is placed). */
  private rosterShots(): Map<number, RiseShot> {
    return new Map(this.run.roster.map((h) => [h.id, shotOfUnit(previewUnit(this.b, h.kind, this.boostFor(h), h.id))]));
  }

  /** HERO-RISE, MERGE-CARD: the merge cards over the run's heroes `ids` that rose since `before`: over the hero on the board, or its card on the bench. */
  private showRisen(ids: readonly number[], before: Map<number, RiseShot>): void {
    const items = [...new Set(ids)].flatMap((id) => {
      const h = heroOf(this.run, id);
      const was = before.get(id);
      if (!h || !was) return [];
      const lines = riseOf(was, shotOfUnit(previewUnit(this.b, h.kind, this.boostFor(h), h.id)));
      return [{ kind: h.kind, lines, merge: true, at: () => this.riseAnchor(id) }];
    });
    // (two frames on, so a hero set down afresh has been drawn where it stands)
    requestAnimationFrame(() => requestAnimationFrame(() => showRises(items)));
  }

  /** HERO-RISE: wave-end plates waiting for the card to close are let go when this moves on (going home). */
  private riseToken = 0;

  /** HERO-RISE: the plates over the save's heroes (by kind) that rose since `before`, over each where it stands on the board. */
  private showKindsRisen(before: Map<string, RiseShot>): void {
    const items = [...before].map(([kind, was]) => ({
      kind,
      lines: riseOf(was, shotOfHero(this.meta, kind, () => startBattle(1, []))),
      // (over the hero on the board, else over its card on the bench)
      at: () => {
        const u = this.b.units.find((x) => x.side === 'hero' && x.def === kind && x.owner === undefined);
        const on = u && this.riseOnBoard(u);
        if (on) return on;
        const h = this.run.roster.find((x) => x.kind === kind);
        return h ? this.riseAnchor(h.id) : null;
      },
    }));
    // (held until the wave's card has closed, so no plate sits over it: then over each hero where it stands, on the next deploy's board if
    // the run goes on; going home clears them, and after a minute they are let go)
    const until = performance.now() + 60000;
    const token = ++this.riseToken;
    const go = () => {
      if (performance.now() > until || token !== this.riseToken) return;
      // (FIX-UI: and while the fight is over and its card not up yet: the plates slipped in just before it, and lay on its first lines)
      if (!$('result').hidden || this.b.phase !== 'deploy' || this.homeUp || this.chain.active) return void setTimeout(go, 300);
      // (the march over: once every hero is on show (on the board or its bench card), or a few seconds on, whichever is first)
      shownAt ??= performance.now();
      if (items.some((i) => i.lines.length && !i.at()) && performance.now() - shownAt < 4000) return void setTimeout(go, 300);
      // (FIX-SOUND: one glitter for them all; a merge's and a rank's plates come with their own sounds)
      if (items.some((i) => i.lines.length)) play('sparkle');
      requestAnimationFrame(() => requestAnimationFrame(() => showRises(items)));
    };
    let shownAt: number | undefined;
    go();
  }

  /** Where a run's hero stands on the screen for its plate: over its head on the board, else over its bench card. */
  private riseAnchor(id: number): { x: number; y: number; under?: number; lo?: number; hi?: number } | null {
    const u = this.b.units.find((x) => x.side === 'hero' && x.tag === id);
    if (u) {
      const on = this.riseOnBoard(u);
      if (on) return on;
    }
    const card = $('bench').querySelector<HTMLElement>(`[data-id="${id}"]`);
    const r = card?.getBoundingClientRect();
    return r && r.width ? { x: r.left + r.width / 2, y: r.top + 4, lo: this.riseBand().lo } : null;
  }

  /** HERO-RISE: a hero on the board's place for its plate: over its head, or under its feet when there is no room above, kept to the board's
   *  band of the screen (below the top bar and the spell row, above the bottom panel). */
  private riseOnBoard(u: Unit): { x: number; y: number; under: number; lo: number; hi: number } | null {
    const s = this.sprites.get(u.id);
    if (!s || !s.root.visible) return null;
    const head = this.toClient(s.x, s.y - s.tall - 6);
    const feet = this.toClient(s.x, s.y + 4);
    return { x: head.x, y: head.y, under: feet.y, ...this.riseBand() };
  }

  /** HERO-RISE: the band of the screen a plate over the board keeps to: below the top bar (and the fight's spell row, when it shows), above
   *  the bottom panel. */
  private riseBand(): { lo: number; hi: number } {
    let lo = $('top').getBoundingClientRect().bottom;
    const orbs = $('hudSpells');
    if (getComputedStyle(orbs).display !== 'none') lo = Math.max(lo, orbs.getBoundingClientRect().bottom);
    const panel = $('panel').getBoundingClientRect();
    return { lo: Math.round(lo + 4), hi: Math.round((panel.height ? panel.top : innerHeight) - 4) };
  }

  /** Show merges the sim has made: each merged-away hero leaves the board, each target is set down again where it stood at its new grade
   *  (its sprite made afresh, so it rises in light as a promotion does), and the cards flash. */
  private showMerges(done: readonly Merged[]): void {
    for (const m of done) {
      const gone = this.b.units.find((u) => u.side === 'hero' && u.tag === m.gone);
      if (gone) unplace(this.b, gone.def, m.gone);
      this.placed.delete(String(m.gone));
      const at = this.b.units.find((u) => u.side === 'hero' && u.tag === m.id);
      const h = heroOf(this.run, m.id);
      if (at && h) {
        const [u, v] = [at.u, at.v];
        unplace(this.b, at.def, m.id);
        place(this.b, h.kind, u, v, h.id, this.boostFor(h));
      }
    }
    this.evolved = new Set(done.map((m) => m.id));
    this.chosen = null;
    play('merge');
    buzz(mergeBuzz(Math.max(...done.map((m) => m.grade))));
    if (done.some((m) => m.grade >= 3)) play('sparkle');
    saveRun(this.run);
    this.syncSprites();
    this.refresh();
    this.markTiles();
    // (MERGE-FLAIR: each merged hero standing on the board reacts by its kind (a robot sparks and jolts, a warrior salutes, a brawler
    // flexes...), after the grade-up burst; Auto merge's several play one after another, and a hero merged twice in a row reacts once)
    const heroes = [...new Set(done.map((m) => m.id))].flatMap((id) => {
      const u = this.b.units.find((x) => x.side === 'hero' && x.tag === id && x.alive);
      return u ? [u] : [];
    });
    heroes.forEach((u, i) => {
      const flair = mergeFlairOf(u.def);
      this.fx.mergeFlair(u.tag!, flair, flairDelay(i), () => play(flair.cue));
    });
    for (const id of this.evolved) {
      const card = $('bench').querySelector<HTMLElement>(`[data-id="${id}"]`);
      if (card && !card.classList.contains('placed')) summonBurst(card);
    }
  }

  private defOf(id: string) {
    return UNITS[heroOf(this.run, Number(id))!.kind];
  }

  /** ONE-OF-EACH: hero `id` let go (or tapped down) on a deploy tile while another of its kind stands on the field. On the twin's own tile it
   *  swaps in (the twin goes back to the bench: `swapTwin`); anywhere else on the rows it is refused, with a note by the finger and the twin's
   *  tile lit. Returns false when there is no twin (an ordinary drop), so the caller places it as before. */
  private twinDrop(id: string, tile: [number, number], x: number, y: number): boolean {
    const h = heroOf(this.run, Number(id));
    const twin = h && !this.onBoard(id) ? fieldTwin(this.b, this.run, h.id) : undefined;
    // (LIVES-KEPT: a hero down for this wave stands out of it, and says why)
    if (h && isDown(this.run, h.id) && isDeployTile(tile[1], this.b.board.d)) {
      twinNote(downWords(heroName(h.kind)), x, y);
      play('block');
      return true;
    }
    if (!h || !twin || twin.tag === undefined || !isDeployTile(tile[1], this.b.board.d)) return false;
    if (twin.u === tile[0] && twin.v === tile[1] && canSwapTwin(this.b, this.run, h.id)) {
      const was = String(twin.tag);
      const out = swapTwin(this.b, this.run, h.id, this.boostFor(h));
      if (out === null) return false;
      this.placed.delete(was);
      this.placed.set(id, tile);
      saveRun(this.run);
      this.syncSprites();
      play('summon');
      heroSays(h.kind, 'placed', () => this.anchorOfKind(h.kind));
      return true;
    }
    twinNote(sitsOut(this.run, h.id) ? sitOutWords(heroName(h.kind)) : twinWords(heroName(h.kind), canMerge(this.run, h.id, twin.tag)), x, y);
    play('block');
    this.flashTwin(twin.tag);
    return true;
  }

  /** Light the tile of the hero `tag` on the field for a moment (the one a refused copy met: ONE-OF-EACH). */
  private flashTwin(tag: number): void {
    this.twinLit = { tag, until: performance.now() + 2400 };
    this.markTiles();
    setTimeout(() => {
      if (this.twinLit?.tag === tag && performance.now() >= this.twinLit.until - 20) {
        this.twinLit = null;
        this.markTiles();
      }
    }, 2400);
  }

  /** Whether a hero may go on a tile: free ground on the heroes' rows, and room in the squad if it isn't in it. */
  private canPut(id: string, [u, v]: [number, number]): boolean {
    const h = heroOf(this.run, Number(id));
    if (!h || !canPlace(this.b, h.kind, u, v, h.id)) return false;
    // (room in the squad, no twin in it and not sitting out for a mirror's clone: ONE-OF-EACH)
    return this.run.squad.includes(h.id) || canJoin(this.run, h.id);
  }

  private put(id: string, tile: [number, number]): void {
    if (this.fall) fallDid(this.fall.kept, 'place');
    const h = heroOf(this.run, Number(id))!;
    if (!this.canPut(id, tile) || !place(this.b, h.kind, tile[0], tile[1], h.id, this.boostFor(h))) return;
    setSquad(this.run, h.id, true);
    this.placed.set(id, tile);
    saveRun(this.run);
    this.syncSprites();
    heroSays(h.kind, 'placed', () => this.anchorOfKind(h.kind));
  }

  /** A card was let go over the recycle area: it always asks first (RECYCLE-SPOT: a one-star hero went at once before). */
  private recycleDropped(id: string): void {
    const h = heroOf(this.run, Number(id));
    const card = $('bench').querySelector<HTMLElement>(`[data-id="${id}"]`);
    if (!h || !card || this.run.roster.length <= 1) return;
    if (!recycleAsks(h.grade)) return this.recycleHero(h.id, card);
    const value = recycleValue(this.run);
    // (ART-SWEEP: the rank's stars and the price drawn as their pictures)
    // (FIX-UI: the ask is a standard ornate menu: Retain, Back and Escape put it away, Recycle on the oxblood plate)
    const menu = ornateMenu({ id: 'ask', eyebrow: 'Royal dispatch', title: 'Dismiss from Ranks', asked: true });
    const text = document.createElement('p');
    text.id = 'askText';
    text.append(document.createTextNode('Recycle the '), ...iconNodes('★'.repeat(h.grade)), ` ${UNITS[h.kind].name} for `, coinText(value), '?');
    menuWell(menu.body).append(text);
    const foot = menuFoot(menu, {
      back: { word: 'Retain Hero' },
      primary: {
        label: 'Recycle for Gold',
        danger: true,
        onClick: () => {
          menu.close();
          this.recycleHero(h.id, card);
        },
      },
    });
    foot.back!.id = 'askNo';
    foot.primary!.id = 'askYes';
  }

  /** Send a hero on the bench to the recycler for gold: off the board if it stood there, with a coin and a puff. */
  private recycleHero(heroId: number, card: HTMLElement): void {
    if (this.b.phase !== 'deploy') return;
    const h = heroOf(this.run, heroId);
    if (!h) return;
    const kind = h.kind;
    const gold = recycle(this.run, heroId);
    if (gold === null) return;
    unplace(this.b, kind, heroId);
    this.placed.delete(String(heroId));
    this.chosen = null;
    recyclePuff(card);
    flyUp(`+${gold}`, card, $('gold'), 'coin');
    play('coinRecycle');
    saveRun(this.run);
    this.syncSprites();
    this.refresh();
  }

  private takeBack(id: string): void {
    const h = heroOf(this.run, Number(id))!;
    unplace(this.b, h.kind, h.id);
    setSquad(this.run, h.id, false);
    this.placed.delete(id);
    saveRun(this.run);
    this.syncSprites();
  }

  /* -------------------------------------------------------------- the page */

  /** A hero's level: its own in a run that levels its heroes, else its kind's lasting level. */
  private levelOf(h: Owned): number {
    return h.guest ? guestLevel(this.run, this.meta, h) : levelOfKind(this.meta, h.kind);
  }

  /** The bench: a card for every hero owned, rebuilt when the roster changes. */
  private buildBench(): void {
    const bench = $('bench');
    const ready = this.b.phase === 'deploy' ? mergeMatches(this.run) : new Set<number>();
    // (RUNE-FLOAT: the runes float over the bar in a rune run's deploy; new ones fly in)
    this.syncRunes();
    const key = `${this.run.mode?.kind === 'quest' ? `q${this.run.seed};` : ''}${summonCost(this.run)};${[...ready].join('.')};${this.run.runes ? JSON.stringify(this.run.runes.worn) + this.b.phase : ''};` + this.run.roster.map((h) => `${h.id}:${h.grade}:${this.levelOf(h)}:${powerOf(h.kind, this.boostFor(h))}`).join();
    if (bench.dataset.key === key) return;
    bench.dataset.key = key;
    bench.replaceChildren();
    for (const h of this.run.roster) {
      const def = UNITS[h.kind];
      const id = String(h.id);
      const card = document.createElement('div');
      // (a hero with a match ready to merge glows: MERGE-TWO)
      // (QUEST-BATTLES: a quest's required hero wears a gold frame and a padlock, and cannot be recycled)
      const castHero = this.run.mode?.kind === 'quest' && this.run.mode.cast.includes(h.kind);
      card.className = `card g${h.grade}${this.evolved.has(h.id) ? ' evolve' : ''}${ready.has(h.id) ? ' ready' : ''}${castHero ? ' quest' : ''}${h.guest ? ' guest' : ''}`;
      card.dataset.id = id;
      const stars = document.createElement('em');
      stars.className = 'benchGrade';
      stars.setAttribute('aria-label', `Grade ${h.grade}`);
      for (let i = 0; i < h.grade; i++) {
        const mark = document.createElement('img');
        mark.src = COMBAT_ART.star;
        mark.alt = '';
        mark.draggable = false;
        stars.append(mark);
      }
      const name = document.createElement('b');
      name.textContent = heroName(h.kind);
      const bar = document.createElement('i');
      bar.append(document.createElement('span'));
      const marks = document.createElement('small');
      for (const t of traitsOf(h.kind)) {
        const m = document.createElement('span');
        m.textContent = TRAITS[t].short;
        m.dataset.trait = t;
        if (this.theme()?.trait === t) m.className = 'featured';
        marks.append(m);
      }
      const lv = levelBadge(this.levelOf(h));
      const pw = document.createElement('span');
      pw.className = 'pw';
      pw.textContent = `Power ${powerText(powerOf(h.kind, this.boostFor(h)))}`;
      // (HERO-HIRES: the hero's painted face, cut to its face box as the fight's rows show it, its awakened form's once awakened; the pixel
      //  portrait until the painting loads, and for a hero without one)
      const sprite = portrait(lookSheet(h.kind, heroRank(this.meta, h.kind), h.grade), 96, h.grade);
      card.append(heroFace(h.kind, awakenedOf(this.meta, h.kind), 144, sprite), stars, name, lv, pw, marks, bar);
      // (RUNE-FLOAT: a hero's runes circle it on the field and its info card lists them; the sockets' strip over a bench card lay on its
      // Merge pill, so it is gone)
      // (ONE-OF-EACH: a copy of a kind already on the field is dimmed and marked, unless it can merge with it: `refreshBench`)
      card.append(Object.assign(document.createElement('span'), { className: 'twinMark', textContent: 'On field' }));
      // (the Nemesis War: a skull on the hero a nemesis in this wave dreads, so the player sees the answer)
      const dreads = this.b.units.filter((u) => u.alive && u.nem && dreadOf(u.nem.weak) === h.kind);
      if (dreads.length) card.append(Object.assign(document.createElement('span'), { className: 'dreadMark', textContent: '☠', title: `${dreads.map((u) => u.nem!.name).join(' and ')} ${dreads.length > 1 ? 'dread' : 'dreads'} ${heroName(h.kind)}` }));
      // (HALL-OF-HEROES: a hero who sat out the last army runs earns half again the XP in this one)
      if (this.run.mode?.kind === 'army' && isRested(this.meta, h.kind)) card.append(Object.assign(document.createElement('span'), { className: 'restMark', textContent: 'Rested', title: `${heroName(h.kind)} sat out the last ${RESTED_RUNS} army runs: +${Math.round(RESTED_XP * 100)}% XP this run` }));
      // (ARMY-WEAKNESS: an arrow on the hero that hits the army's weakness (up) or its resistance (down))
      const arrow = arrowOf(this.run.mode?.kind === 'army' ? this.run.mode.army : undefined, h.kind);
      if (arrow) card.append(Object.assign(document.createElement('span'), { className: `matchMark ${arrow === '▲' ? 'up' : 'down'}`, textContent: arrow, title: arrow === '▲' ? `${heroName(h.kind)} hits this army's weakness` : `This army resists ${heroName(h.kind)}` }));
      // (MERGE-MARK: a hero with a match ready wears the rising-star badge in the card's corner, off its face, and the gold rim that breathes
      // in step with its match's)
      if (ready.has(h.id)) markReady(card, () => this.tapMerge(h.id));
      if (castHero) card.append(Object.assign(document.createElement('span'), { className: 'questLock', title: `${heroName(h.kind)} must fight in this quest`, innerHTML: QUEST_LOCK }));
      // (GUEST-HERO: a guest wears a GUEST badge, and is not the party's to recycle)
      if (h.guest) card.append(Object.assign(document.createElement('span'), { className: 'guestMark', textContent: 'Guest', title: `${heroName(h.kind)} is a guest: one hero more, for this run only` }));
      // (FIX-EYES: a screen reader comes to it as a button, by the hero's name)
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      card.setAttribute('aria-label', `${heroName(h.kind)}, ${def.name}, grade ${h.grade}, level ${this.levelOf(h)}`);
      card.title = `${def.role} · Power ${powerText(powerOf(h.kind, this.boostFor(h)))}`;
      card.addEventListener('pointerdown', (e) => {
        if (this.b.phase !== 'deploy') return;
        e.preventDefault();
        this.drag = { id, x: e.clientX, y: e.clientY, moved: false, fromBoard: false };
        // (UNIT-INFO: a finger resting on the card opens the hero's info card)
        this.hold.start(e.clientX, e.clientY, () => this.openBenchInfo(h.id));
      });
      bench.append(card);
    }
  }

  /* -------------------------------------------------------------- the runes */

  /** RUNE-FLOAT: the runes floating over the bar (`runeFloat.ts`), in the place of the rune bench and its pull bar; the Satchel beside them. */
  private setUpRunes(): void {
    this.runeFloat = new RuneFloat($('runeBand'), {
      runes: () => this.run.runes,
      // (FIX-FINGERS: nor under the camp: the row, still shown there, drew itself at the screen's own rate for as long as the camp was up)
      canEdit: () => this.b.phase === 'deploy' && !this.auto && !this.homeUp,
      // (DROP-VIEW: what a hanging drop keeps clear of: the top bar, the boss's bar, the wave's card and the panel, as they show now)
      covers: () =>
        ['top', 'bossBar', 'result', 'panel']
          .map((id) => document.getElementById(id))
          .filter((e): e is HTMLElement => !!e && !e.hidden && e.getClientRects().length > 0)
          // (the full card covers the page, veil and all)
          .map((e) => (e.closest('#resultCard') ?? e).getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height > 0)
          .map((r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom })),
      // (DEPLOY-INSPECT: a tap on a stone circling a hero chooses that hero, its stats listing the runes; the sockets card from there)
      tapWorn: (kind) => {
        const u = this.b.units.find((x) => x.side === 'hero' && x.alive && x.u >= 0 && x.owner === undefined && x.tag !== undefined && heroOf(this.run, x.tag)?.kind === kind);
        if (!u || this.b.phase !== 'deploy') return false;
        this.chosen = String(u.tag);
        this.lightChosen();
        this.syncInspect(true);
        return true;
      },
      kinds: () => this.runeKinds(),
      // (ONE-RUNE: where each hero stands on the screen, for the marks over them while a rune is chosen)
      over: (kind) => {
        const u = this.b.units.find((x) => x.side === 'hero' && x.alive && x.owner === undefined && x.tag !== undefined && heroOf(this.run, x.tag)?.kind === kind);
        const sp = u && this.sprites.get(u.id);
        if (!sp || !sp.root.visible) return null;
        const box = this.canvasBox();
        const k = box.width / (this.app.renderer.screen.width || box.width);
        const [foot, head] = [this.world.toGlobal({ x: sp.x, y: sp.y }), this.world.toGlobal({ x: sp.x, y: sp.y - sp.tall })];
        return { x: box.left + foot.x * k, top: box.top + head.y * k, foot: box.top + foot.y * k };
      },
      chose: () => {
        if (this.chosen === null) return;
        this.chosen = null;
        this.lightChosen();
        this.syncInspect(true);
      },
      heroAt: (x, y) => {
        // (only where the board shows: the field runs on under the panel, where a point is over the bar, not a hero)
        if (document.elementFromPoint(x, y) !== this.app.canvas) return undefined;
        const id = this.heroAtScreen(x, y);
        const h = id ? heroOf(this.run, Number(id)) : undefined;
        return h && !h.guest ? h.kind : undefined;
      },
      light: (kinds, hot) => {
        this.runeLit = kinds ? { kinds, hot } : null;
        this.markTiles();
      },
      changed: (kinds) => this.refitRunes(kinds),
      // (the drop's show: a rune that floated up from a foe comes back up from the bottom of the screen to its place)
      arriveFrom: () => ({ x: winW() / 2, y: winH() + 40 }),
      holding: (id) => this.runeOrbit.hold(id),
    });
    $('satchelBtn').addEventListener('click', () => this.openSatchel());
    void loadRuneArt();
  }

  /** The kinds a rune can go on: the heroes on the field, or (none placed yet) the whole company; never a guest. */
  private runeKinds(): string[] {
    const placed = this.fielded().map((id) => heroOf(this.run, id)).filter((h) => h && !h.guest);
    const list = placed.length ? placed : this.run.roster.filter((h) => !h.guest);
    return [...new Set(list.map((h) => h!.kind))];
  }

  /** RUNE-FLOAT: the band over the bar shows in a rune run's deploy while the player places, with the Satchel beside it. */
  private syncRunes(): void {
    if (!this.runeFloat) return;
    const shown = bandShown(!!this.run.runes, this.b.phase === 'deploy', !!this.auto);
    $('satchelBtn').hidden = !shown;
    this.runeFloat.sync();
  }

  /** RUNE-FLOAT: the heroes on the board who wear runes, for their orbits. */
  private wearers(): Wearer[] {
    const runes = this.run.runes;
    if (!runes) return [];
    const out: Wearer[] = [];
    for (const u of this.b.units) {
      if (u.side !== 'hero' || u.tag === undefined || u.owner || !u.alive) continue;
      const h = heroOf(this.run, u.tag);
      const worn = h && !h.guest ? runes.worn[h.kind] : undefined;
      const sp = this.sprites.get(u.id);
      if (!worn?.length || !sp || !sp.root.visible) continue;
      // (HERO-LIFT: a lifted hero's ring is laid at its board size, and grows with the lifted root)
      out.push({ id: u.id, root: sp.root, size: (sp.root.scale.x || 1) / (sp.lifted ? this.liftK : 1), worn });
    }
    return out;
  }

  /** RUNE-FLOAT: the foes fallen this fight, and where the last of them (or the boss) fell, on the screen. */
  private foesDown = new WeakMap<Battle, Set<number>>();
  private lastFoeAt: { x: number; y: number; boss: boolean; world?: { layer: Container; x: number; y: number } } | null = null;
  /** Frames until a refresh put off is made (0: none is owed). */
  private oweRefresh = 0;

  /** BUZZ: the bosses of this fight whose fall has been felt (`fightBuzz`). */
  private bossFelt: { b: Battle; ids: Set<number> } | null = null;
  private bossesDown(b: Battle): Set<number> {
    if (this.bossFelt?.b !== b) this.bossFelt = { b, ids: new Set() };
    return this.bossFelt.ids;
  }

  private noteFoesDown(b: Battle): void {
    let seen = this.foesDown.get(b);
    if (!seen) {
      seen = new Set();
      this.foesDown.set(b, seen);
      this.lastFoeAt = null;
    }
    for (const u of b.units) {
      if (u.side !== 'foe' || u.alive || seen.has(u.id)) continue;
      seen.add(u.id);
      const sp = this.sprites.get(u.id);
      if (!sp) continue;
      const boss = isBoss(u.def);
      // (a boss's fall keeps the place: its rune is the boss's)
      if (this.lastFoeAt?.boss && !boss) continue;
      // (the box kept, not measured afresh: many falling on one frame had the page laid out again on it)
      const box = this.canvasBox();
      const k = box.width / (this.app.renderer.screen.width || box.width);
      const p = sp.root.toGlobal({ x: 0, y: -28 });
      // (RUNE-FLOAT 2: and where that is in the board's world, so a rune it drops stays over its tile as the camera moves)
      const layer = sp.root.parent;
      const w = layer ? layer.toLocal(p) : null;
      this.lastFoeAt = { x: box.left + p.x * k, y: box.top + p.y * k, boss, world: layer && w ? { layer, x: w.x, y: w.y } : undefined };
    }
  }

  /** RUNE-FLOAT: the runes a wave's settle dropped pop out of the foe whose fall gave them (or the board's middle if it was not seen). */
  private popRunes(before: ReadonlySet<number>): void {
    const runes = this.run.runes;
    if (!runes || this.auto) return;
    // (RUNE-FLOAT-END: a run that has ended has no next deploy to call a drop up to: none pops, and any still hanging goes)
    if (this.run.over) return this.runeFloat.dropAll();
    // (RUNE-FLOOR: each rune the wave dropped, one a full bag broke too; RUNE-FLOAT-END: only those the settle recorded, never a rune that
    // came into the bag some other way (taken off a hero, handed back), which would hang as a drop with nowhere to rise)
    const got = dropsShown(this.run.dropped ?? [], before, runes.bag);
    if (!got.length) return;
    const at = this.lastFoeAt ?? { x: winW() / 2, y: winH() * 0.4 };
    // (RUNE-FLOAT 2: anchored in the world: where the foe's tile is on the screen now, until that board is taken down)
    const world = this.lastFoeAt?.world;
    const anchor = world
      ? () => {
          if (world.layer.destroyed || !world.layer.parent) return null;
          const box = this.canvasBox();
          const k = box.width / (this.app.renderer.screen.width || box.width);
          const g = world.layer.toGlobal({ x: world.x, y: world.y });
          return { x: box.left + g.x * k, y: box.top + g.y * k };
        }
      : undefined;
    got.forEach((d, i) => this.runeFloat.pop(d.rune, at.x, at.y, i, got.length, anchor, d.breaks));
  }

  /** RUNE-FLOAT: each frame, the orbits laid round the heroes who wear runes (still for reduced motion). */
  private orbitRunes(): void {
    const box = this.canvasBox();
    const sx = box.width / (this.app.renderer.screen.width || box.width);
    this.runeOrbit.frame(performance.now(), this.chain.active ? [] : this.wearers(), reducedMotion(), (root, x, y) => {
      const p = root.toGlobal({ x, y });
      return { x: box.left + p.x * sx, y: box.top + p.y * sx };
    });
  }

  /** Runes moved (over the bar, or off a hero): the heroes of `kinds` on the field are set down again where they stand with their new runes (their
   *  stats follow the sockets), and the run is saved. */
  private refitRunes(kinds: readonly string[]): void {
    for (const u of this.b.units.filter((x) => x.side === 'hero' && x.tag !== undefined && !x.owner)) {
      const h = heroOf(this.run, u.tag!);
      if (!h || !kinds.includes(h.kind)) continue;
      const [cu, cv] = [u.u, u.v];
      unplace(this.b, u.def, h.id);
      place(this.b, h.kind, cu, cv, h.id, this.boostFor(h));
    }
    saveRun(this.run);
    this.syncSprites();
    this.refresh();
    this.markTiles();
  }

  /** The satchel (once the Pack): the run's relics, remedies and every fielded hero's sockets, in a card. */
  private openSatchel(): void {
    this.events.openPack(
      this.run,
      this.b.phase === 'deploy',
      () => {
        // (the gear changes the placed heroes' stats: the stage starts again with the squad where it stood)
        saveRun(this.run);
        this.newBattle();
      },
      // (only the heroes on the field are listed)
      this.fielded(),
    );
  }

  /* -------------------------------------------------------------- the king's spells */

  /** THUMB-HUD: the spell button's nodes, one for each spell equipped in the spellbook (the fan shuts). */
  private buildSpells(): void {
    this.fan.build();
  }

  /** THUMB-HUD: the king's spell button on the panel's top edge at the left (the board's bottom-left corner, the War Horn's mirror), its
   *  fan (KING-FIRST 6: no Auto spells switch beside it; the spells are cast by hand). The casting is the sim's own, as before. */
  private setUpFan(): void {
    this.fan = new SpellFan({
      battle: () => this.b,
      // (CASTLE-GATES: no king's spells before the Mage Tower stands)
      spells: () => (this.fall ? (this.run.stage > 1 ? [FALL_SPELL] : []) : featureOpen(this.meta, 'spells') ? kingCastList(this.meta, settings().ruler) : []),
      armed: () => this.spell,
      arm: (id) => {
        this.spell = id;
        this.hover = null;
      },
      castAll: (id) => {
        const plan = aimPlan(this.b, id, 0, 0);
        const done = castSpell(this.b, id, 0, 0);
        if (done) this.flashCast(plan);
        if (done) coach.event('spell');
        if (done) this.afterCast();
        return done;
      },
      aim: (id, x, y) => {
        const at = x < 0 ? null : this.spellTile(x, y);
        // (the tiles shown are where the soft snap will put it: KING-SPELLS batch 1; SPELL-AIM lights them and what they would strike)
        this.hover = at && snapSpell(this.b, id, ...at);
        this.markTiles();
        this.refreshSpells();
      },
      castAt: (id, x, y) => {
        const tile = this.spellTile(x, y);
        const to = tile && this.b.phase === 'fight' ? snapSpell(this.b, id, ...tile) : null;
        const plan = to && aimPlan(this.b, id, ...to);
        if (!to || !castSpell(this.b, id, ...to)) return false;
        if (plan) this.flashCast(plan);
        coach.event('spell');
        if (this.fall) fallDid(this.fall.kept, 'spell');
        this.afterCast();
        this.glanceAt(id, ...to);
        this.spell = null;
        this.hover = null;
        return true;
      },
      overBoard: (x, y) => !!this.spellTile(x, y),
      // (SPELL-AIM: a spell over the whole field lit under a dragging finger: the board shows what it would strike)
      preview: (id) => {
        if (this.previewAll === id) return;
        this.previewAll = id;
        this.markTiles();
      },
      reduced: () => reducedMotion(),
      changed: () => {
        this.refreshSpells();
        this.markTiles();
      },
    });
    $('panel').append(this.fan.root);
    this.fan.root.append(this.fan.hint);
    registerCamCover('#spellFan');
  }

  /** The tile a spell dragged to (x, y) would land on: the finger is over the grid (not the panel, nor on the spell button or its nodes: a
   *  cancel), the tile a little above it so it can be seen. */
  private spellTile(x: number, y: number): [number, number] | null {
    if (y >= $('panel').getBoundingClientRect().top || this.fan.over(x, y)) return null;
    return this.tileAtScreen(x, y - SPELL_LIFT);
  }

  /** While a spell is chosen, the finger or pointer shows the tiles it would strike and the fighters on them (SPELL-AIM). */
  private aim(e: PointerEvent): void {
    if (this.b.phase !== 'fight' || !this.spell) return;
    const at = this.tileAtScreen(e.clientX, e.clientY);
    this.hover = at && snapSpell(this.b, this.spell, ...at);
    this.markTiles();
  }

  private refreshSpells(): void {
    const b = this.b;
    // (a chosen spell that has become unaffordable, or a fight that has ended, is dropped)
    const dropped = this.spell && !canAfford(b, this.spell);
    if (dropped) this.spell = null;
    // (COMBAT-KING: the mana box at the top is gone, the owner's ask: the mana shows on the spell button's ring and number, and on each
    // node's cost and greying)
    // (THUMB-HUD: the fan shuts when the fight ends)
    if (b.phase !== 'fight' && (this.fan.open || this.fan.pressing)) this.fan.close();
    // (FIRST-HOUR-3: the spells came mid-run, as the Mage Tower stood: the book arrives with a flourish)
    if (!this.fan.open && !this.fan.pressing && this.fan.stale()) this.buildSpells();
    this.fan.refresh();
    // (one short line beside the spell button, off the board; the spell's full words are on its node's title and in the spellbook)
    const hint = this.spell ? (this.fan.pressing ? `${SPELLS[this.spell].name}: let go on the board · back here to cancel` : `${SPELLS[this.spell].name}: tap a tile · ✕ to cancel`) : '';
    if (this.fan.hint.textContent !== hint) this.fan.hint.textContent = hint;
    if (dropped) this.markTiles();
  }

  /** LAST-WAVE RETRY: the player has let the choice go, so the loss is settled as any is. */
  private heldGone = false;
  private lossHeld(ready: boolean): boolean {
    return ready && !this.settled && !this.heldGone && !this.auto && this.b.phase === 'lost' && !this.b.duel && mayFightAgain(this.run);
  }

  /** The loss card while the choice stands: its line, the try as its first button and the run's end as its second. */
  private drawHeld(held: boolean): void {
    const go = $('lastWave');
    go.hidden = !held;
    // (the run's end is the quieter button beside it)
    $('next').classList.toggle('primary', !held);
    $('next').classList.toggle('omPrimary', !held);
    $('next').classList.toggle('omBack', held);
    if (!held) return;
    const army = armyOfRun(this.run)!;
    $('banner').textContent = waveHeadline(this.run.stage, army.waves.length, false);
    $('banner').className = 'lost';
    $('summary').textContent = this.againWords(this.run);
    $('result').classList.add('short');
    $('joke').hidden = true;
    drawAgain(go, this.meta);
    $('next').textContent = END_WORD;
  }
  /** The card's words, and with too few ravens that the run waits. */
  private againWords(run: Run): string {
    return againShort(this.meta) > 0 ? `${againLine(run)} ${AGAIN_WAITS}` : againLine(run);
  }

  /** The last wave again: the run as that wave's deploy opened, saved before anything else, so a page closed now comes back to the try taken. */
  private takeLastWave(from: Run): void {
    if (!mayFightAgain(from) || !payAgain(this.meta)) return;
    this.closeResult();
    this.run = fightAgain(from);
    this.takeSpots();
    saveRun(this.run);
    // (read back as a saved run is: it may have been kept by an older version)
    this.run = loadRun() ?? this.run;
    saveMeta(this.meta);
    this.syncPool();
    this.newBattle();
    if (this.run.boons) this.offerBoonsWhenClear();
  }

  /** Continue, on a run closed while the choice stood: its loss card once more, over the camp. Closed without a choice, it waits. */
  private askLastWave(run: Run): void {
    this.home.open();
    const army = armyOfRun(run)!;
    const menu = ornateMenu({ id: 'lastWaveCard', title: waveHeadline(run.stage, army.waves.length, false), label: 'The run’s last wave', asked: true });
    menuNote(menu.body, this.againWords(run));
    const foot = menuFoot(menu, {
      primary: { label: AGAIN_WORD, onClick: () => {
        menu.close();
        if (againShort(this.meta) > 0) return;
        this.home.leave(() => this.takeLastWave(run));
      } },
      back: { word: END_WORD, onClick: () => {
        menu.close();
        this.letHeldGo();
        this.home.open(`${theArmy(army.name)} stopped you at wave ${run.stage}/${army.waves.length}. Heroes keep their levels: go again.`);
      } },
    });
    menu.foot.classList.add('lastWaveFoot');
    // (the phone's Back puts it away unanswered, and never presses End the run)
    menu.root.addEventListener('omback', (e) => {
      e.preventDefault();
      menu.close();
    });
    if (foot.primary) drawAgain(foot.primary, this.meta);
  }

  /** A run left waiting on its choice is ended as its loss would have ended it (declined at the camp, or another run begun in its place). */
  private letHeldGo(): void {
    const ended = settleFallen(this.meta, localStorage, true);
    for (const r of ended) if (r.mode?.kind === 'army') forgiveFirstLoss(this.meta, r.seed, Date.now());
    if (ended.length) saveMeta(this.meta);
  }

  /** The page and the board's lit tiles, after anything changes. */
  /** The ambience bed: the home tab or the armies while the home screen is up, else the field. */
  private syncScene(): void {
    // (a fight's ambience is its land's: the board's own `area`)
    setScene(sceneOf(this.home?.spot ?? null), this.b?.board?.area ?? null);
  }

  private refresh(): void {
    const b = this.b;
    const run = this.run;
    // (DEPLOY-INSPECT: the chosen hero's stats follow what changed: a merge, a rune, a move, the fight beginning)
    this.syncInspect(true);
    this.tactics.refresh(b);
    this.syncScene();
    const n = heroesPlaced(b);
    const ended = b.phase === 'won' || b.phase === 'lost';
    const ready = ended && (!!this.auto || this.endWait >= this.endWaitFor());
    // (the Nemesis War, phase 4: a duel lost or run out of time is not the wave lost: its own settle, then the wave's fight)
    if (ready && b.duel && b.phase === 'lost' && !this.settled) {
      this.settled = true;
      return this.endDuel();
    }
    // (LAST-WAVE RETRY: an army run lost on its last wave is held, nothing of it paid or recorded, until the player chooses on this card.
    //  An auto-replay ends at a loss, so it is never asked)
    if (this.fall && ended) return void (ready && this.fallWaveOver());
    const held = this.lossHeld(ready);
    // (the first defeat has its cinematic as the loss shows; TEN-LIVES: a fall the lives raise never ends the fight, so a lost fight is
    // a real defeat)
    if (ready && !held && b.phase === 'lost' && !this.lossScened && !this.auto) {
      const moments = lossMoments('end');
      if (moments.length) this.lossScened = true;
      for (const m of moments) void this.queueScene(m);
    }
    if (ready && !held && !this.settled) {
      this.settled = true;
      diagMark('the result worked out and shown');
      const won = b.phase === 'won';
      const stage = run.stage;
      const army = armyOfRun(run);
      const fixed = waveArmyOf(run);
      const daily = run.mode?.kind === 'daily';
      const rating = ratingOf(b, isBossRun(run));
      const before = run.gold;
      // (RECAP-REVEAL: what the save and run held before the wave is settled, so the card can list everything it brought in)
      const held = snapGains(this.meta, run);
      const runesBefore = new Set(run.runes?.bag.map((r) => r.id) ?? []);
      noteFight(run, b);
      // (phase 4: a duel won is this wave won: the run keeps its outcome)
      if (b.duel) settleDuelRun(run, b);
      // (the heroes' skills keep their charge for the next wave)
      if (won) keepCharges(run, b);
      finish(run, won, rating.stars);
      // (STAMINA: the save's first army run lost gives back what it took; saved with the wave's pay below)
      if (army && run.over && !run.cleared) forgiveFirstLoss(this.meta, run.seed, Date.now());
      // (LONG-ROAD: a stage won is the road's best; the stretch's last boss is a waystone: it pays once, ever, and the run is saved walked
      // on to the next stretch with its warband, so leaving for the camp carries on from there)
      this.roadPay = null;
      if (run.mode?.kind === 'road') {
        if (won) noteRoadStage(this.meta, roadStageOf(run) - (run.cleared ? 0 : 1));
        // (ROAD-BOONS: the stretch's mid-boss won: the pick of three Boons waits on the run)
        if (won) offerBoons(run, boundOf(this.meta));
        // (LONG-ROAD 5: a waystone is a checkpoint: it pays, the run walks straight on to the next stretch with all it holds, and the run as
        // it stands is kept as the waystone's snapshot to start again from; what it paid is told at the camp, and a banner marks it now)
        if (run.cleared) {
          const pay = passWaystone(this.meta, run.mode.leg);
          this.notices.owe((q) => oweWaystone(q, pay));
          this.roadPay = pay;
          saveMeta(this.meta);
        }
      }
      // (RUNE-FLOAT: a rune the wave dropped pops out of the foe whose fall gave it, hangs, floats up and fades)
      this.guard('the rune drop', () => this.popRunes(runesBefore));
      this.gain = run.gold - before;
      // (LONG-ROAD 5: past a waystone the next stretch is a new land: no march over this one's sections)
      if (won && fixed && !run.cleared && !run.over && !this.auto && !this.roadPay) this.startWalk(stage);
      const openBefore = army ? ARMIES.filter((a) => armyUnlocked(this.meta, a.id)).map((a) => a.id) : [];
      // (an army pays by wave, and its last boss a clear; any other run pays as it always did)
      // (TIER-CLEARS: on the tier the run is fought on, so a harder tier keeps its own waves won, its clears and its pay)
      this.pay = army ? settleWave(this.meta, army.id, stage, won, rating.stars, tierOfRun(run)) : null;
      // (DEPTH-BUILD: the march orders' crowns, applied once to what the wave paid)
      if (this.pay) marchCrowns(this.meta, this.pay, run.orders);
      // (KING-FIRST: the Spell Lectern was retired: `lectern.ts`; KEPT-RELICS 5: the Smithy's Field Anvil with the gear)
      // (a daily pays by wave and its boss a chest; a practice run pays nothing)
      this.dailyPay = daily ? settleDaily(this.meta, run, { won, stage }) : null;
      // (KING-FIRST 2: the king's XP: the wave, the king's casts in it, a first clear and the Daily's lump; a rise is told)
      const kingXp = waveXp({ won, tier: army ? tierOfRun(run) : 0, boss: isBossRun(run), auto: !!this.auto, casts: (b.log ?? []).filter((x) => x.kind === 'spell').length, firstClear: !!this.pay?.firstClear })
        + (this.dailyPay?.chest ? DAILY_XP : 0);
      // (KING-FIRST 8: a rise is the king's moment, a plate in the ruler's face over the result, in place of a line)
      const toldBefore = Math.max(1, this.meta.king?.told ?? 1);
      gainKingXp(this.meta, kingXp);
      // (KING-FIRST 9: the wave's casts by hand, for each spell's passives)
      countCasts(this.meta, b.log);
      // (FIRST-HOUR-4: told by a line on the wave's card, with its sound; the plate lay over the card's own lines)
      const risen = tellKing(this.meta).length ? levelMoment(toldBefore, kingLevel(this.meta)) : null;
      const kingRose = risen ? `${risen.title} · ${risen.line}` : '';
      if (risen && !this.auto) play('levelUp');
      // (KING-FIRST 4: a king won by this clear is told)
      toastLines(settleKings(this.meta, settings().ruler).map((id) => {
        const r = rulerOf(id);
        return `The ${r.name} answers your call · rule as ${r.female ? 'her' : 'him'} from Settings, Ruler`;
      }));
      // (KING-FIRST 7: an army's first clear sends its king's summons: the quest is on the board at the tavern)
      const summons = this.pay?.firstClear && run.mode?.kind === 'army' ? kingSummons(this.meta, run.mode.army) : null;
      if (summons) toastLines([`The ${rulerOf(summons).name} sends a summons · answer it on the quest board`]);
      // (a quest battle pays no crowns by the wave: its quest pays, QUEST-BATTLES)
      const quest = run.mode?.kind === 'quest';
      // (LONG-ROAD: the road pays crowns at its waystones, not by the wave)
      this.crownGain = this.pay ? this.pay.crowns : this.dailyPay ? this.dailyPay.crowns : quest || run.mode?.kind === 'road' ? 0 : earn(this.meta, stage, won, rating.stars);
      // (RUN-GEAR: a run that has ended brings its finds home, once: worn for real, to the stash, the cart or sold)
      // (LONG-ROAD 5: a waystone is no end: the run walks on with its finds)
      if (run.over && !(run.mode?.kind === 'road' && run.cleared)) settleFinds(this.meta, run);
      if (won && !army && !daily && !quest && run.mode?.kind !== 'road') recordStars(this.meta, stage, rating.stars);
      // (QUESTS: the quests this fight completes are told after the achievements' toasts)
      const readyBefore = readyQuests(this.meta);
      const questsBefore = questSnap(this.meta);
      // (EIDOLON-CHAINS: the pieces of a pact found by this fight show as a card over its result)
      const piecesBefore = [...(this.meta.quests?.pieces ?? [])];
      const offersBefore = (this.meta.quests?.offers ?? []).map((o) => o.id);
      // (HALL-OF-HEROES, FIX-PAID: who came to this army run rested, asked before the settle: a run's last fight starts their rest again
      // there, and its XP is paid further down)
      const cameRested = restedFor(this.meta, run);
      const settled: Parameters<typeof settleRun>[2] = { won, stage, stars: rating.stars, battle: b, stats: this.stats, ults: this.ultsFired, nemesis: this.nemTally, day: todayKey() };
      const earned = settleRun(this.meta, run, settled);
      // (NEMESIS-DEPTH, idea 6: an auto-replay never spares: one kneeling is slain at once)
      if (NEMESIS.on && this.auto && this.meta.war?.kneel) slayKneeler(this.meta);
      // (DEPTH-BUILD: a clue found or a Hunter's mark won, in the recap)
      noteLines([...weakLines(settled.weak), ...bondLines(settled.bonds, (k) => UNITS[k]?.name ?? k), ...(settled.trialShards ? [trialShardsLine(heroName(settled.trialShards.kind), settled.trialShards.n)] : [])]);
      // (the Nemesis War's lines go on the wave card below)
      this.nemNote = settled.war;
      // (and what slaying a nemesis paid counts in the wave's crowns)
      if (settled.war?.crowns) this.crownGain += settled.war.crowns;
      const questsDone = readyQuests(this.meta).filter((id) => !readyBefore.includes(id));
      // (QUESTS-1b: spoils found on a boss go on the board: a line says so)
      const questsFound = (this.meta.quests?.offers ?? []).filter((o) => !offersBefore.includes(o.id)).map((o) => o.id);
      this.runStars = settleArmyRun(this.meta, run);
      // (an army's boss waves now and then drop rift ores of its kinds, and a tier's first clear always: `awakenMats.ts`)
      this.oreGain = army ? settleArmyOres(this.meta, army.id, army.waves[stage - 1]?.boss, tierOfRun(run), won, !!this.runStars?.firstClear, run.seed, stage) : null;
      // (ARMY-DROPS: a won army wave now and then drops shards or a tome, from a side stream of the run's seed and the wave; `window.__forceDrop` = 'shards' | 'tome' | 'both' forces one for the screenshot tools, under automation only: `toolHooks.ts`)
      this.dropGain = army ? settleArmyDrop(this.meta, won, army.waves[stage - 1]?.boss, tierOfRun(run), run.seed, stage, toolsOn() ? (window as unknown as { __forceDrop?: 'shards' | 'tome' | 'both' }).__forceDrop : undefined) : null;
      // (the stars this run won may have opened an army: its banner rises when the run's result is left)
      if (this.pay) this.pay.unlocked = ARMIES.find((a) => !openBefore.includes(a.id) && armyUnlocked(this.meta, a.id));
      // (a milestone this fight reached may bring in a hero: its reveal tells it, UNLOCK-ONCE, as the result is left)
      const joined = grantContent(this.meta);
      // (and may teach a spell: QUIET-NOTICES, its card waits for the main menus)
      const taught = grantSpells(this.meta);
      if (taught.length) this.notices.owe((q) => oweSpells(q, taught));
      // (the fight's cinematics, one after another: an army's first clear, a hero earned has its own reveal)
      // (FILM-WIRE-2: the first time every army is beaten, the ending first, once: the player's ruler's cut, the Iron Stag's in its place;
      // in Auto it waits, and the camp owes its card)
      if (army && this.pay?.firstClear && storyFilmsOn(!!this.auto) && endingDue(clearedCount(this.meta), this.meta)) {
        const film = endingFilm(rulerOf(settings().ruler).id);
        markFilm(this.meta, 'the-ending');
        saveMeta(this.meta);
        this.sceneHold++;
        this.sceneChain = this.sceneChain.then(() => playStory(film)).catch(() => undefined).then(() => void this.sceneHold--);
      }
      if (army && this.pay?.firstClear) void this.queueScene({ kind: 'armyClear', army: army.id });
      this.earned.push(...joined);
      // (FIRST-HOUR 3: the hero a first clear gave has its join reveal with them)
      if (this.runStars?.hero) this.earned.push(this.runStars.hero);
      // (a quest battle replayed for practice pays nothing, XP neither; FIX-PAID 2: the sum is the sim's, the one the live stats show
      // mid-fight, `paidXp`: the Library's, the tier's and the run's rates, the bench's small share, the apprentices' and the rested)
      const xpPay = paidXp(this.meta, run, b, cameRested);
      const { gains, bench } = xpPay;
      // (JRPG-RECAP: each kind's XP before this fight paid, for the run's end screen)
      noteXpStart(run, Object.fromEntries(Object.keys({ ...gains, ...bench }).map((k) => [k, this.meta.xp[k] ?? 0])));
      const fielded = b.units.filter((u) => u.side === 'hero' && u.owner === undefined && !UNITS[u.def].summon && this.meta.unlocked.includes(u.def)).map((u) => u.def);
      // (HERO-RISE: the fielded heroes of the save as they stood before this wave's XP and skill use, for the plates over them after)
      const riseBefore = new Map([...new Set(fielded)].map((k) => [k, shotOfHero(this.meta, k, () => startBattle(1, []))] as const));
      // (GUEST-HERO: the guest's own share is kept on the guest, for this run, `splitGuestXp`; the save is paid the rest)
      splitGuestXp(run, gains);
      const ups = gainXp(this.meta, xpPay.lasting);
      this.noteRecap(gains, ups.filter((u) => !(u.kind in bench)), won);
      // (QUEST-COMPLETE 2: a quest battle's record, once its last fight is in the run's books)
      if (won && noteBattleHow(this.meta, run)) saveMeta(this.meta);
      // (SHOP-BOOKS-GEAR: the heroes placed on the board study a fight more of their books, in any mode; their lasting gear wears, half
      // under auto-replay, except in the runs whose heroes start bare, where it does not count)
      const placed = b.units.filter((u) => u.side === 'hero' && u.owner === undefined && !UNITS[u.def].summon && this.meta.unlocked.includes(u.def));
      const studied = studyWords(settleStudy(this.meta, placed.map((u) => u.def)), heroName);
      // (the skills overhaul's batch 5: the placed heroes' skills earn use points, half under auto-replay, none in a practice replay: the
      // owner's answers)
      const useCut = useShare(run.mode, !!this.auto);
      const skillUps = useCut > 0 ? levelUpWords(settleSkillUse(this.meta, fightUse(b, this.meta.unlocked), useCut)) : [];
      // (POPUP-GUARD: a skill's new level is on the wave's card; the run's recap lists it too, for a card tapped past)
      for (const w of skillUps) noteNotice(w);
      // (HERO-RISE: a plate over each hero who gained a level or a skill's level, where it stands on the board at the wave's end)
      if (riseBefore.size) this.showKindsRisen(riseBefore);
      // (WAVE-RECAP: the wave's line for the end recap's strip, and anything it found; the short card takes its moments from the same)
      noteWave(run, { wave: stage, won, stars: won ? rating.stars : 0, ms: b.t, mvp: mvpOf(this.stats)?.kind, ...(this.heartsBurned ? { hearts: this.heartsBurned } : {}) }, [...(this.dropGain?.words ?? []), ...(run.found ?? [])]);
      const fell = won ? b.units.filter((u) => u.side === 'hero' && u.owner === undefined && !u.alive && !UNITS[u.def].summon).map((u) => u.def) : [];
      this.passing = won && !run.over && !run.cleared && !this.auto ? { wait: 0, marched: false, shown: 0, read: 0 } : null;
      // (EIDOLONS: the War Horn takes the fight's share: a boss wave 100, each foe slain 1, an auto-replay half; nothing in a fight lost,
      // practised, or one in which it was blown)
      // (RELICS-3: a whole Eidolon's reliquary, with that Eidolon answering the horn, fills it 25% faster)
      const horn = addHorn(this.meta, hornGain(hornFightOf(run, stage, b, won, !!this.auto)) * hornEcho(run.relics, chosenOf(this.meta)));
      if (horn.added > 0) this.eid.gained(horn.added);
      const hornSaid = hornLine(horn);
      // (FIX-RUNS: the wave's rune took the bag's last place but one, or its last: said now, while one can still be set or merged)
      const bagSaid = won && !run.over && run.runes && run.runes.bag.some((r) => !runesBefore.has(r.id)) ? bagWords(run.runes.bag.length) : null;
      // (JRPG-RECAP: the quests the fight moved, a short line each on the card and in the results screen)
      const questMoved = questsMoved(this.meta, questsBefore, questsDone, questsFound);
      // (RECAP-SPOILS: the wave's gains go into the run's spoils, for its final recap)
      const waveGains = gainsSince(held, this.meta, run);
      // (phase 4: a challenge the next wave opens with is told on this wave's card)
      const next = won && !run.over && !this.auto ? duelOffer(run) : undefined;
      const nextSnap = next && offerSnap(run, next);
      // (NEMESIS-DEPTH, idea 4: and the hunt's quarry standing in the next wave)
      const ahead = next && nextSnap ? duelAhead(next, nextSnap) : won && !run.over && !this.auto ? huntAhead(run) ?? informantAhead(this.meta, run) : undefined;
      noteSpoils(recapOf(run), waveGains);
      this.waveCard = { quests: questLines(questMoved).map((l) => l.text), wave: stage, of: fixed ? fixed.waves.length : null, ups, fell, hearts: this.heartsBurned, heartsLeft: livesLeft(run), found: [...(run.found ?? [])], risen: won ? risenLine(run, heroName) : null, gains: waveGains.filter((g) => !this.dropGain || !(g.kind === 'shard' || g.kind === 'unlockShard' || g.kind === 'tome')), ...(this.dropGain ? { drops: this.dropGain.words } : {}), ...(bagSaid ? { bag: bagSaid } : {}), ...(hornSaid ? { horn: hornSaid } : {}), ...(studied.length ? { study: studied } : {}), ...(skillUps.length ? { skills: skillUps } : {}), ...(farewellOf(run) ? { farewell: farewellOf(run)! } : {}), ...(kingRose ? { king: kingRose } : {}), ...(this.pay?.unlocked ? { opened: this.pay.unlocked.name } : {}), ...(nemesisLines(this.nemNote).length || ahead ? { nemesis: [...nemesisLines(this.nemNote), ...(ahead ? [ahead] : [])] } : {}) };
      if (!this.auto) {
        const fought = b.units.filter((u) => u.side === 'hero' && !UNITS[u.def].summon).map((u) => u.def);
        endingQuip(fought, won, (k) => this.anchorOfKind(k));
        if (!won) this.goat.react('wipe');
      }
      if (this.auto) {
        // (no result screen to show: the fight's pay goes into the replay's totals)
        this.showStars(null);
        for (const id of ['armyStars', 'oreDrop', 'xp', 'fightStats']) $(id).hidden = true;
        const over = run.cleared || !won;
        this.autoNext = afterFight(this.auto, {
          won,
          cleared: !!run.cleared,
          wave: stage,
          crowns: this.crownGain,
          xp: Object.values(gains).reduce((n, x) => n + x, 0),
          chests: run.cleared ? (this.runStars?.chests.length ?? 0) + (this.runStars?.firstClear ? 1 : 0) : 0,
          gear: over ? gearCount(run) : 0,
          ores: this.oreGain?.drops.reduce((n, d) => n + d.n, 0) ?? 0,
          drops: this.dropGain?.words.length ?? 0,
        });
        this.autoWait = 900;
      } else {
        // (a quest battle's stars pay nothing, so it shows none: QUEST-BATTLES)
        this.showStars(won && !quest ? rating : null);
        drawRunStars($('armyStars'), army && run.cleared ? this.runStars : null, army ? tierOf(tierOfRun(run)).name : '');
        drawOreGain($('oreDrop'), this.oreGain);
        // (WAVE-RECAP: every card is short: its one-liners here, the performance table and each hero's XP in the end recap or summary)
        const notes = this.waveCard ? waveNotes(this.waveCard) : [];
        drawWaveNotes($('waveNotes'), notes, this.waveCard?.gains ?? []);
        if (this.passing && notes.length) this.passing.read = Math.min(CARD_READ_MAX_MS, readMs(notes.map((n) => n.text).join(' ')));
        for (const id of ['xp', 'fightStats']) $(id).hidden = true;
        // (JRPG-RECAP, the owner's call: between waves the short card above; the full results screen only where a run ends with no
        // end recap after it (a quest battle's end). An army's, the daily's and an endless run's
        // last card stays short too: their end recap, one tap on, is the results screen)
        const share = this.pay?.replay ? 'a replay pays a share' : run.mode?.kind === 'daily' && run.mode.practice ? 'practice' : '';
        if (run.over && quest) this.jrData = fightResult(
          { meta: this.meta, run, b, stats: this.stats, won, card: this.waveCard, gains, bench, gold: this.gain, crowns: quest ? null : this.crownGain, ...(share ? { crownNote: share } : {}), notes: this.pay?.firstClear ? ['First clear!'] : [], quests: questMoved },
          '',
          this.passing ? 'Tap to continue' : undefined,
        );
      }
      // (LONG-ROAD 5: once the stretch's end is settled (its quests, achievements and card read it as cleared), the run walks on past the
      // waystone, and is kept as its snapshot)
      if (this.roadPay && run.mode?.kind === 'road' && run.cleared) {
        walkOn(run);
        saveStone(this.roadPay.n, run);
        // (FIX-SPEED 2: the next stretch's army is fetched ahead of the queue)
        loadBehind(this.runSheets(run), true);
      }
      saveMeta(this.meta);
      saveRun(run);
      // (FIRST-HOUR-4: what a fight earned is told in the run's recap, and the trophy wears its mark at the camp: no toast crosses the next fight)
      noteAchievements(earned);
      noteQuests(questsDone);
      noteFound(questsFound);
      // (EIDOLON-CHAINS: a piece found: its card over the result, a moment after it shows; an auto-replay keeps going, and the log has it)
      const pieces = (this.meta.quests?.pieces ?? []).filter((id) => !piecesBefore.includes(id)).map(pieceInfo).filter((p) => !!p);
      // (a quest battle's piece waits for its beat after: the card shows over the quest log, `questEnd`)
      if (pieces.length && quest) this.pendingPiece = pieces[0];
      else if (pieces.length && !this.auto) setTimeout(() => this.showPartDone(pieces[0]), 900);
      // (a replay stops for no card: they are owed, and come at the camp once it is over, `noticeRules.ts`)
      else if (pieces.length) this.notices.owe((q) => oweFound(q, pieces));
    }
    document.body.dataset.phase = b.phase;
    document.body.dataset.roster = run.roster.length ? 'some' : 'none';
    const army = armyOfRun(run);
    const fixed = waveArmyOf(run);
    // (LONG-ROAD: the road counts its own stages, and the stage of its stretch)
    const stage = `${run.mode?.kind === 'road' ? `Stage ${roadStageOf(run)} · ${run.stage}/${fixed?.waves.length ?? 10}` : fixed ? `Wave ${run.stage}/${fixed.waves.length}` : `Stage ${run.stage}`}${isBossRun(run) ? ' · Boss' : ''}`;
    // (the five of a combo placed: the deploy line says so, so a player finds the combos by trying)
    const combo = b.phase === 'deploy' ? comboOf(b.units.filter((u) => u.side === 'hero' && !UNITS[u.def].summon).map((u) => u.def)) : undefined;
    const deployCombo = combo ? ` · ${COMBO_NAME}: ${combo.name}` : '';
    $('status').textContent =
      b.phase === 'deploy' ? (this.chosen ? `Place the ${this.defOf(this.chosen).name}` : this.questBlock() ? `${stage} · ${this.questBlock()}` : benchFull(run) ? `${stage} · bench full: merge or recycle a hero to hire` : n ? `${stage} · ${this.placedWords(n)}${deployCombo}` : run.roster.length ? `${stage} · drag heroes onto the blue tiles` : `${stage} · Hire from your warband`) : b.phase === 'fight' ? (b.tactic && b.tactic.metAt === undefined ? `${stage} · ${b.tactic.kind === 'hold' ? 'Holding the line' : 'The line advances'}` : `${stage} · Fight!`) : b.phase === 'won' ? 'Victory' : 'Defeat';
    // (ART-SWEEP: the run's gold with the painted coin before it)
    setSum($('gold'), 'coin', run.gold, 'gold');
    this.drawLives(run);
    const buy = $('summon') as HTMLButtonElement;
    const block = hireBlock(run);
    // (ART-SWEEP: the hire's price in coin)
    if (block === 'bench') clearSum(buy, 'Bench full');
    else setSum(buy, 'coin', summonCost(run), 'gold', 'Hire · ');
    buy.disabled = block !== null;
    // (UX-FIXES: an empty deploy board says what to do: hire. Hire is the lit button until a hero is on the bench, then Fight! takes over)
    const needHire = b.phase === 'deploy' && !run.roster.length && block === null;
    $('hireHint').hidden = !needHire;
    // (FIRST-HOUR: the hint counts the party picked for this run: a new save has three heroes, not five)
    if (needHire) $('hireHint').textContent = hireHintWords(run.pool?.length ?? 0);
    buy.classList.toggle('primary', needHire);
    // (FIX-RUNS: a hero hired and left on the bench, with room on the board: said on the Fight! button itself, so nothing moves for it)
    const waits = this.benchWaiting();
    const line = $('benchLine');
    line.hidden = !waits || !this.b.units.some((u) => u.side === 'hero');
    if (waits) line.textContent = waitingWords(waits);
    $('fight').classList.toggle('waits', !line.hidden);
    buy.title = block === 'bench' ? 'The bench holds 10 heroes: merge a pair, recycle one or send one to the field to hire another' : '';
    // (the Auto merge button shows while a pair is ready, with how many: MERGE-TWO)
    // (DEPLOY-ZOOM: Auto merge is earned by beating the second army, Auto place the fourth, `featureUnlocks.ts`; each is told once)
    const heroPairs = b.phase === 'deploy' && autoMergeOpen(this.meta) ? mergeReady(run).length : 0;
    // (RUNE-FLOAT: Auto merge also merges the rune twins, which are free and need no unlock, as the rune bench's Merge all was)
    const pairs = autoMergeCount(heroPairs, b.phase === 'deploy' && !this.auto && run.runes ? mergesReady(run.runes) : 0);
    $('auto').hidden = !autoPlaceOpen(this.meta);
    if (b.phase === 'deploy' && !this.auto && !this.homeUp && $('home').hidden) this.tellUnlocks();
    const mergeAll = $('mergeAll') as HTMLButtonElement;
    mergeAll.hidden = pairs === 0;
    // (EIDOLON-SMOOTH: the hint's room for the button is a class on the panel, not `#panel:has(#mergeAll…)`: that rule had the whole panel's
    //  styles worked out afresh at every change inside it, the fight's rows through a call among them)
    $('panel').classList.toggle('canMerge', pairs > 0);
    mergeAll.textContent = `Auto merge · ${pairs}`;
    mergeAll.dataset.n = String(pairs);
    mergeAll.title = pairs ? `Merge every pair ready (${pairs}), and the pairs those make, up to grade 4${run.runes ? '; and the runes\' twins' : ''}` : '';
    ($('fight') as HTMLButtonElement).disabled = b.phase !== 'deploy' || n === 0 || !!this.questBlock();
    $('clock').textContent = b.phase === 'deploy' ? '' : clock(b.t);
    const result = $('result');
    // (FIX-RUNS: nor under an auto-replay's summary: as a replay ended, the last fight's card came up as a flow screen of its own and
    // closed the summary before it was ever seen, `resultShown`)
    result.hidden = !resultShown({ done: this.resultDone, ready, auto: !!this.auto, summaryUp: !!this.autoSumCloser });
    // (CLOSE-SCREENS: the card is one step of the fight's end: in the screen stack while it is up, so the next screen closes it)
    if (!result.hidden && !this.resultCloser) {
      this.resultCloser = openScreen('result', () => this.dropResult());
      // (VOICE: a hero's word on the fight stands clear of the card: once the card is laid, and before it is first painted)
      queueMicrotask(() => reclearQuip());
    }
    if (!result.hidden) {
      const left = b.units.filter((x) => x.alive && x.side === 'hero' && !UNITS[x.def].summon).length;
      const daily = run.mode?.kind === 'daily';
      const practice = run.mode?.kind === 'daily' && run.mode.practice;
      const qrun = run.mode?.kind === 'quest';
      $('banner').textContent = daily && run.cleared ? 'Daily cleared!' : daily && run.over ? 'Daily over' : run.cleared ? (qrun ? 'Quest battle won!' : run.mode?.kind === 'muster' ? 'The Warchief falls!' : 'Army defeated!') : b.phase === 'won' ? 'Victory!' : 'Defeat';
      $('banner').className = `${b.phase}${daily ? ' daily' : ''}`;
      // (a daily's fall names the wave under its heading: "Daily over · wave 6/10")
      // (WAVE-RECAP: a short card's heading names the wave and how it went, "Wave 4 of 15 won", bar the end of a cleared run)
      const card = this.waveCard;
      if (card && !run.cleared) {
        $('banner').textContent = waveHeadline(card.wave, card.of, b.phase === 'won');
        $('banner').className = b.phase;
      } else if (daily && run.over && !run.cleared) $('banner').append(Object.assign(document.createElement('small'), { textContent: `wave ${run.best}/${DAILY_WAVES}` }));
      const share = this.pay?.replay ? ' (a replay pays a share)' : practice ? ' (practice)' : '';
      const clear = this.pay?.firstClear ? ' · first clear!' : '';
      // (ART-SWEEP: the sums in the line drawn with their currencies' pictures)
      moneyText($('summary'),
        b.phase === 'won'
          ? `${left} of ${count(heroesPlaced(b), 'hero', 'heroes')} standing · +${this.gain} gold · +${this.crownGain} crowns${share}${clear} · ${clock(b.t)}${run.found?.length ? ` · found: ${run.found.join(', ')}` : ''}`
          : `${lostToTime(b, TIME_LIMIT_MS) ? 'Time ran out. ' : ''}${daily
            ? `The ${this.dailyBossOf(run)} holds at wave ${run.best} of ${DAILY_WAVES} · ${count(dailyCleared(run), 'wave')} cleared · ${practice ? 'practice, no reward' : `+${dailyCrowns(dailyCleared(run))} crowns`}`
            : army
            ? `${theArmy(army.name)} holds at wave ${run.best} of ${army.waves.length}. It starts again from wave 1; your heroes keep their levels.`
            : `The run ends at stage ${endStage(run)} · ${count(run.roster.length, 'hero', 'heroes')} owned · ${count(run.summons, 'hire')} · +${count(this.crownGain, 'crown')}${modeNote(run)}`}`);
      // (a short card's pay line drops the finds, which have lines of their own, and the dry aside)
      // (FIX-RUNS: the Long Road pays its crowns at the waystones, never by the wave: its card names no "+0 crowns" either)
      if (card && b.phase === 'won') moneyText($('summary'), qrun || run.mode?.kind === 'road' ? `+${this.gain} gold · ${clock(b.t)}` : `+${this.gain} gold · +${this.crownGain} crowns${share}${clear} · ${clock(b.t)}`);
      result.classList.toggle('short', !!card);
      // (JRPG-RECAP: the results screen, started the first time the card shows; it keeps the card's heading as its line)
      if (this.jrData && !this.jr) this.jr = playResults({ head: $('jrHead'), body: $('jrBody') }, this.jrData);
      this.jr?.setSub($('banner').textContent ?? '');
      result.classList.toggle('jr', !!this.jr);
      result.classList.toggle('jrWon', !!this.jr && b.phase === 'won');
      result.classList.toggle('passing', !!this.passing && !this.jr);
      if (card) $('joke').hidden = true;
      else this.showJoke(b.phase === 'won');
      this.drawDailyResult(run);
      // (QUEST-BATTLES: a quest battle's last wave won goes on to its beat; one lost for good is tried again, free, or left)
      if (qrun && run.over && !run.cleared) $('summary').textContent = questBattleOfRun(run)?.id === 'oldRoad' ? `${roadLost(this.meta.quests?.chains?.duchess?.lost ?? 1).card} Losing costs nothing: she will go up again.` : `${this.questBossName(questBossOf(questBattleOfRun(run)!) ?? '') ?? 'The foe'} holds. Losing costs nothing: try again with a new board, or come back to it from the quest log.`;
      $('qbLeave').hidden = !(qrun && run.over && !run.cleared);
      $('seeRecap').hidden = !(run.over && this.armyDone());
      // (LONG-ROAD 5: past a waystone, the run walks straight on)
      $('next').textContent = qrun && run.over ? (run.cleared ? 'Onward' : 'Try again') : run.over ? (this.armyDone() ? 'Continue' : 'Run recap') : b.phase === 'won' && this.roadPay ? `Walk on (stage ${roadStageOf(run)})` : b.phase === 'won' ? (fixed ? `Next wave (${run.stage})` : `Next stage (${run.stage})`) : 'Home';
    }
    if (!result.hidden) this.drawHeld(held);
    this.frameResult();
    this.refreshAuto();
    this.markTiles();
    // (WAVE-START: as a deploy opens after a march, the bench's cards, the runes' row and the synergies are made on the next frame)
    this.oweBench = this.openingDeploy;
    if (!this.oweBench) this.drawBench();
    this.events.drawStrip(run);
    // (THUMB-HUD: a chosen hero's matches lit, on the board and the bench as it now stands; none once the fight is on)
    this.lightChosen();
  }

  /** The name of a daily run's boss of the day (its own host: a run begun before the themes keeps the old one). */
  private dailyBossOf(run: Run): string {
    const army = waveArmyOf(run);
    return army ? UNITS[bossOf(army)].name : '';
  }
  /** A themed daily's theme (DAILY-BUILDS), or null for any other run. */
  private theme() {
    return runTheme(this.run);
  }
  /** A themed daily's banner over the deploy board, with its goal counted from the heroes placed. */
  private showTheme(): void {
    const t = this.theme();
    if (t && this.b.phase === 'deploy') showThemeBanner(t, kindsOf(this.b.units), isBossRun(this.run));
  }

  /** The trait strip: the traits of the heroes placed, lit when their bonus is on; a tap says what one does. */
  private traitPick?: string;
  /** The tier each trait stood at the last time the strip was drawn, so a tier that just woke can light up once. */
  private traitTiers = new Map<string, number>();
  private refreshTraits(): void {
    const strip = $('traits');
    const hint = $('traitHint');
    // (a themed daily's featured trait leads the strip)
    const lead = this.theme()?.trait;
    // (TRAIT-PERKS: the featured trait counts one hero more today)
    const counts = countTraits(kindsOf(this.b.units), lead).sort((a, b) => Number(b.trait.id === lead) - Number(a.trait.id === lead));
    // (DEPTH-BUILD: the bonded and rival pairs placed, from the run's snapshot, as a Bonds chip at the end)
    const pairs = placedPairs(this.run.bonds, kindsOf(this.b.units));
    // (ARMY-WEAKNESS: the army faced leads the strip, its weaknesses and resistances counted among the heroes placed)
    const facing = this.run.mode?.kind === 'army' ? this.run.mode.army : undefined;
    const chip = deployChip(facing, kindsOf(this.b.units), heroName);
    const key = counts.map((c) => `${c.trait.id}${c.count}`).join() + this.traitPick + pairs.map((p) => p.key).join() + (chip ? chip.head + chip.line : '');
    if (strip.dataset.key === key) return;
    strip.dataset.key = key;
    const featured = lead;
    this.showTheme();
    strip.replaceChildren();
    const woke: string[] = [];
    if (chip && facing) {
      const pill = document.createElement('button');
      pill.className = `trait armyMatch on${chip.up ? ' up' : ''}${chip.down && !chip.up ? ' down' : ''}`;
      const head = document.createElement('span');
      head.className = 'thead';
      for (const c of ARMY_MATCH[facing].weak) head.append(classSigil(c, 16));
      // (ART-SWEEP: the ▲ and ▼ drawn as the painted arrows)
      head.append(...iconNodes(chip.head));
      const fx = document.createElement('small');
      iconText(fx, chip.line);
      pill.append(head, fx);
      pill.setAttribute('aria-label', chip.said);
      pill.addEventListener('click', () => openArmyMatchCard(facing, kindsOf(this.b.units), heroName, armyById(facing)?.name ?? facing));
      strip.append(pill);
    }
    for (const c of counts) {
      const was = this.traitTiers.get(c.trait.id) ?? -1;
      const lit = c.tier > was && strip.dataset.drawn === '1';
      if (lit) woke.push(`${c.trait.name} ${ROMAN[c.tier]}, ${c.trait.tiers[c.tier].name}: ${c.trait.tiers[c.tier].text}`);
      const pill = document.createElement('button');
      pill.className = `trait ${c.trait.kind}${c.active ? ' on' : ''}${lit ? ' wake' : ''}${this.traitPick === c.trait.id ? ' picked' : ''}${featured === c.trait.id ? ' featured' : ''}`;
      // (the chip says the count and what the next tier gives; a trait at its top tier shows just the count)
      const next = c.trait.tiers[c.tier + 1];
      const head = document.createElement('span');
      head.className = 'thead';
      head.append(battleTraitBadge(c.trait.id), document.createTextNode(`${c.trait.name} ${c.count}/${c.goal}`));
      // (TRAIT-PERKS: a pip for each of the three tiers, lit when reached)
      const pips = document.createElement('i');
      pips.className = 'tpips';
      // (FIX-EYES: the count before them says it; read out, they were "pip empty pip empty pip empty")
      pips.setAttribute('aria-hidden', 'true');
      iconText(pips, tierPips(c.trait.id, kindsOf(this.b.units), lead));
      head.append(pips);
      pill.append(head);
      // (the perk awake, by name, and what the next tier gives)
      const fx = document.createElement('small');
      fx.textContent = c.active ? `${c.trait.tiers[c.tier].name}${next ? ` · next: ${next.text}` : ''}` : next ? next.text : '';
      if (fx.textContent) pill.append(fx);
      // (a tap, or a long press, opens the trait's whole ladder in its card)
      const open = () => openTraitCard(c.trait.id, kindsOf(this.b.units), lead);
      pill.addEventListener('click', open);
      pill.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        open();
      });
      strip.append(pill);
    }
    if (pairs.length) {
      const pill = document.createElement('button');
      pill.className = `trait bonds on${this.traitPick === 'bonds' ? ' picked' : ''}`;
      const head = document.createElement('span');
      head.className = 'thead';
      head.append(battleTraitBadge(pairs.some((p) => p.lv < 0) ? 'rival' : 'bonds'), document.createTextNode(`Bonds ${pairs.length}`));
      const fx = document.createElement('small');
      fx.textContent = pairs.map((p) => p.key.split('|').map((k) => UNITS[k]?.name ?? k).join(' & ')).join(', ');
      pill.append(head, fx);
      pill.addEventListener('click', () => {
        this.traitPick = this.traitPick === 'bonds' ? undefined : 'bonds';
        this.refreshTraits();
      });
      strip.append(pill);
    }
    this.traitTiers = new Map(counts.map((c) => [c.trait.id, c.tier]));
    strip.dataset.drawn = '1';
    if (this.traitPick === 'bonds' && pairs.length) {
      hint.classList.remove('wake');
      hint.textContent = pairs.map((p) => `${p.key.split('|').map((k) => UNITS[k]?.name ?? k).join(' and ')}, ${pairWords(p.lv)}`).join('; ');
      return;
    }
    const picked = counts.find((c) => c.trait.id === this.traitPick);
    const near = closestTrait(counts);
    hint.classList.toggle('wake', woke.length > 0);
    // (FIX-SOUND: a trait's perk waking is heard, softly; not in an auto-replay, nor under the camp)
    if (woke.length && this.b.phase === 'deploy' && !this.auto && !this.homeUp) playAll([{ cue: 'shieldHum', gain: 0.6 }]);
    hint.textContent = woke.length
      ? `Synergy active! ${woke.join('; ')}`
      : picked
        ? `${picked.trait.name}: ${picked.trait.tiers.map((t) => `${t.need} heroes, ${t.name}: ${t.text}`).join('; ')}`
        : near
          ? `${near.trait.name}: ${nextTierLine(near)}`
          : counts.length
            ? 'Different heroes of a trait wake its perks: tap a trait for its three'
            : '';
  }

  /** WAVE-START: the deploy is opening after a march, in this frame; and the bench is still to be drawn, on the next. */
  private openingDeploy = false;
  private oweBench = false;
  private drawBench(): void {
    this.oweBench = false;
    this.buildBench();
    this.refreshBench();
    this.refreshTraits();
  }

  private refreshBench(): void {
    for (const card of $('bench').children as HTMLCollectionOf<HTMLElement>) {
      const id = card.dataset.id!;
      const u = this.b.units.find((x) => x.side === 'hero' && String(x.tag) === id);
      card.classList.toggle('placed', !!u);
      card.classList.toggle('chosen', this.chosen === id);
      card.classList.toggle('fallen', !!u && !u.alive);
      // (ONE-OF-EACH: another of its kind stands on the field and this one cannot merge into it)
      const twin = !u && this.b.phase === 'deploy' ? fieldTwin(this.b, this.run, Number(id)) : undefined;
      card.classList.toggle('twinOn', !!twin && !(twin.tag !== undefined && canMerge(this.run, Number(id), twin.tag)));
      const mark = card.querySelector<HTMLElement>('.twinMark');
      const down = isDown(this.run, Number(id));
      if (down) card.classList.add('twinOn');
      const markText = down ? 'Fallen' : sitsOut(this.run, Number(id)) ? 'Sits out' : 'On field';
      if (mark && mark.textContent !== markText) mark.textContent = markText;
      // (SEVEN-SLOT GEAR batch 6: a hero risen at half shows its wound before the fight, with a bandage mark)
      const wound = !u ? hpShare(this.run, Number(id)) : 1;
      const share = u ? u.hp / u.maxHp : wound;
      (card.querySelector('i span') as HTMLElement).style.width = `${Math.round(share * 100)}%`;
      card.classList.toggle('wounded', !u && wound < 1);
    }
  }

  /** SPELL-AIM: light a plan: its tiles on the board, and which fighters it would strike (each sprite reads `aimHits` as it is drawn). */
  private showAim(plan: AimPlan): void {
    // (the tiles drawn again only when they change: a refresh with the finger still only reckons the fighters again)
    const key = `${plan.colour}:${+plan.whole}:${plan.tiles.map((p) => p.v * 64 + p.u).join(',')}`;
    if (key !== this.aimKey) this.boardView.aimTiles(plan.tiles, plan.colour, plan.whole);
    this.aimKey = key;
    this.aimHits.clear();
    for (const h of plan.hits) this.aimHits.set(h.id, h.how);
    this.aimAt = performance.now();
  }

  /** SPELL-AIM: a spell has landed: its tiles and the fighters it struck flash for a beat (the plan reckoned as it was cast). */
  private flashCast(plan: AimPlan): void {
    const now = performance.now();
    this.boardView.flashTiles(plan.tiles, plan.colour, plan.whole, now);
    for (const h of plan.hits) this.sprites.get(h.id)?.flashAim(h.how, now);
  }

  /** SPELL-AIM: what the aimed spell would strike, reckoned again (the fighters walk in and out; the finger is still). */
  private refreshAim(): void {
    const b = this.b;
    if (this.spell && this.hover) this.showAim(aimPlan(b, this.spell, this.hover[0], this.hover[1]));
    else if (this.previewAll) this.showAim(aimPlan(b, this.previewAll, 0, 0));
  }

  private markTiles(): void {
    const b = this.b;
    this.boardView.clearMarks();
    this.aimKey = '';
    if (b.phase === 'fight' && this.spell && this.hover) {
      // (SPELL-AIM: the tiles the spell will strike, lit in its school's colour, and the fighters it would strike, marked: `aimPlan`)
      this.showAim(aimPlan(b, this.spell, this.hover[0], this.hover[1]));
    } else if (b.phase === 'fight' && this.previewAll) {
      // (a spell over the whole field, its node lit under the finger: the whole board softly, and every fighter it would strike)
      this.showAim(aimPlan(b, this.previewAll, 0, 0));
    } else this.aimHits.clear();
    if (b.phase !== 'deploy') return;
    // (RUNE-FLOAT: a rune held lights the heroes that can take it, the one under the finger gold or red)
    if (this.runeLit) {
      const lit = this.runeLit;
      for (const x of b.units) {
        const h = x.side === 'hero' && x.tag !== undefined && !x.owner ? heroOf(this.run, x.tag) : undefined;
        if (!h) continue;
        if (lit.hot?.kind === h.kind) this.boardView.mark(x.u, x.v, lit.hot.ok ? 'hover' : 'bad');
        else if (lit.kinds.includes(h.kind)) this.boardView.mark(x.u, x.v, 'merge');
      }
      return;
    }
    const who = this.chosen;
    // (a hero on the field with a match ready to merge stands on a gold tile; with a hero chosen, only its own matches do: MERGE-TWO)
    const matches = mergeMatches(this.run);
    for (let v = 0; v < b.board.d; v++)
      for (let u = 0; u < b.board.w; u++) {
        if (!isDeployTile(v, b.board.d) || !standable(tileAt(b.board, u, v))) continue;
        const here = unitAt(b, u, v);
        const tag = here?.side === 'hero' ? here.tag : undefined;
        const mergeHere = tag !== undefined && (who ? canMerge(this.run, Number(who), tag) : matches.has(tag));
        const ok = who ? this.canPut(who, [u, v]) : !here;
        // (ONE-OF-EACH: the twin of the hero held stands on a lit tile (drop there to swap), as does one a refused copy just met)
        const twinHere = tag !== undefined && ((!!who && !mergeHere && fieldTwin(b, this.run, Number(who))?.tag === tag && !this.onBoard(who)) || this.twinLit?.tag === tag);
        // (EASY-MERGE: the match a drop would merge into burns brighter gold than the others)
        if (this.hover && this.hover[0] === u && this.hover[1] === v) this.boardView.mark(u, v, who && mergeHere && this.drag ? 'mergeHot' : who && (ok || mergeHere || twinHere) ? 'hover' : 'bad');
        else if (twinHere) this.boardView.mark(u, v, 'twin');
        else if (here && who && String(here.tag) === who) this.boardView.mark(u, v, 'chosen');
        else if (mergeHere) this.boardView.mark(u, v, 'merge');
        else if (ok) this.boardView.mark(u, v, 'deploy');
      }
    if (this.hover && !isDeployTile(this.hover[1], b.board.d)) this.boardView.mark(this.hover[0], this.hover[1], 'bad');
  }
}

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** RECYCLE-SPOT: the recycle zone as drawn (a circle), while it shows. */
function recycleZoneNow(): Zone | null {
  const z = $('recycleZone');
  if (z.hidden) return null;
  const r = z.getBoundingClientRect();
  return r.width ? { cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: Math.min(r.width, r.height) / 2 } : null;
}

/** The bottom panel's box (BENCH-TITLES: the bench's drop area is built on it, `benchDrop.ts`). */
function panelBox(): DOMRect {
  return $('panel').getBoundingClientRect();
}

/** Over the bench's wide drop area: the whole panel and a little of the board above it (BENCH-TITLES). */
function overReturn(x: number, y: number): boolean {
  return inReturnZone(x, y, panelBox());
}

function overBench(x: number, y: number): boolean {
  const r = $('panel').getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

// (FIX-SOUND: the sound's own ear for a tap comes before the guards that may swallow it)
listenForTaps();
// (MENU-GLITCH: a tap that opens a panel does not also press what of it is under the finger)
// (POPUP-GUARD: first in line, before the ghost-click guard and the page's own listeners)
installPopupGuard();
installTapGuard();
// (FIX-SPEED 2: the browser lists only the first 250 files it fetched unless told; the list is what the offline worker is handed, below)
performance.setResourceTimingBufferSize?.(5000);
/** FIX-SPEED 2: settles when the game is up (its first screens' pictures in, the loading card gone). */
let gameIsUp: () => void = () => undefined;
const gameUp = new Promise<void>((ok) => (gameIsUp = ok));
// (FIX-SOUND: before the game is loaded: it was set up only once a new player had met the title, the film, the king's pick and the heroes', all
//  of them silent to every tap)
setup();
// (REPORT: the faults the page meets are kept from its start, for Settings' "Report a problem": `report.ts`)
watchFaults();
new Game().start().catch((err) => {
  noteFault(err, 'the start');
  // (FIX-SAVES 2: the line stays for the tools that look for it; the card over it is the player's way back: try again, copy the save
  // code, or start over, none of which needs the game to have started: `startFailed.ts`)
  $('loading').textContent = `Could not start: ${err}`;
  try {
    showStartFailed(err);
  } catch {
    /* (the line above is all there is) */
  }
});

/** FIX-SPEED 2: ask again, through a worker that has just taken charge, for every file fetched before it did, a few at a time. */
async function handOver(): Promise<void> {
  const sw = navigator.serviceWorker;
  await sw.ready;
  for (let i = 0; i < 100 && !sw.controller; i++) await new Promise((ok) => setTimeout(ok, 200));
  if (!sw.controller) return;
  const had = [...new Set(performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin)))];
  for (let i = 0; i < had.length; i += 4) await Promise.all(had.slice(i, i + 4).map((u) => fetch(u, { cache: 'force-cache' }).then((r) => r.arrayBuffer()).catch(() => undefined)));
}

// (the app bundles every file itself, so its page skips the service worker; the web page keeps it)
checkAppUpdate(__GAME_VERSION__);
if (!inApp() && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  // (IPHONE-MEMORY: opened from the Home Screen, or as an installed app, the worker is told so and keeps the whole game for offline play;
  // a browser tab keeps only what it has used, `sw.js`)
  // (QUICK-UPDATES: said again every minute for the first half hour: a browser stops a worker's work a few minutes after the last word to
  //  it, and a first install of the whole game on a slow connection takes longer; the worker fetches only what is still missing)
  const sayInstalled = (): void => {
    if (browserFlags().standalone) {
      const say = (): void => void navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage({ kind: 'installed' })).catch(() => {});
      say();
      let said = 0;
      const again = setInterval(() => (++said > 30 ? clearInterval(again) : say()), 60000);
    }
  };
  // (FIX-SPEED 2, docs/notes/fix-speed.md: on a first visit the worker's own fetching shares the line with the pictures the first screens
  //  are waiting for. With no worker in charge yet it is registered once the game is up, or after two minutes whatever happens; a visit
  //  that already has its worker registers at once, as before. Only the moment changes, never the worker)
  if (navigator.serviceWorker.controller) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    sayInstalled();
  } else
    void Promise.race([gameUp, new Promise((ok) => setTimeout(ok, 120000))]).then(() => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
      // (what the page fetched before the worker took charge is asked for again through it: the browser's own cache answers, and the
      //  worker keeps each file only if its hash is the one it lists (`own`). So a tab has the first screens' files too; and an installed
      //  game is told so only after, or its worker, which fetches afresh whatever it lacks, would fetch all of them a second time)
      void handOver().catch(() => undefined).then(sayInstalled);
    });
}

/** FIX-SAVES 2: where the heroes stand, for the run about to be written (the page's, set as the game starts): the tiles the player set
 *  them on are kept with the run, so a deploy loaded again looks as it was left. */
let spotsFor: ((run: Run) => Run['spots']) | null = null;
/** Save a run where it belongs (`saveSlot`: a mode with a slot of its own in it, any other in the ordinary one), with its heroes' places. */
/** Where an element lies on the page when it is not slid away: its box less its own shift. */
function atRest(e: HTMLElement): { top: number; bottom: number } {
  const r = e.getBoundingClientRect();
  const shift = new DOMMatrixReadOnly(getComputedStyle(e).transform).m42;
  return { top: r.top - shift, bottom: r.bottom - shift };
}

function saveRun(run: Run): boolean {
  // (THE FALL: its run is never written)
  if (isFall(run)) return true;
  const spots = spotsFor?.(run);
  // (none placed: none kept; a run that is not the one on the screen is written as it is)
  if (spots && Object.keys(spots).length) run.spots = spots;
  else if (spots) delete run.spots;
  return saveSlot(run);
}

/** FIX-SAVES: the text saved under `key`, or null (none, or a storage that will not be read). */
function rawOf(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** FIX-SAVES: keep a damaged run's text aside (`RUN_UNREADABLE_KEY`, the first only) and, once that very text is safe there, take it out
 *  of the slot it was in, so the game is not told of the same damaged run at every visit. True if a damaged run is kept aside. */
function setAside(raw: string, from: string): boolean {
  const kept = keepUnreadable(raw, localStorage, RUN_UNREADABLE_KEY);
  try {
    if (kept && localStorage.getItem(RUN_UNREADABLE_KEY) === raw && localStorage.getItem(from) === raw) localStorage.removeItem(from);
  } catch {
    /* (a storage that will not let go: the run is told of again next time) */
  }
  return kept;
}

/** A run in progress in the camp's words: "Beast Packs · wave 4/15", "daily · wave 3/10". */
function campRunLabel(r: Run): string {
  const army = armyOfRun(r);
  return army ? `${army.name} · wave ${r.stage}/${army.waves.length}` : r.mode?.kind === 'daily' ? `daily · wave ${r.stage}/${DAILY_WAVES}` : r.mode?.kind === 'road' ? `The Long Road · stage ${roadStageOf(r)}` : r.mode?.kind === 'muster' ? `The Warchief’s Muster · wave ${r.stage}` : `stage ${r.stage}`;
}

/** IPHONE-SAVES 2: whether the storage already holds `run`, under its own key (an army's or the daily's under `RUN_KEY`, a mode with a
 *  slot of its own in that slot, as `saveSlot` writes it): only then is it written as the page is hidden (a run never begun, the board
 *  behind the home screen, is not). */
function runSavedHere(run: Run | undefined): boolean {
  if (!run) return false;
  const kind = run.mode?.kind;
  const key = kind && kind in SLOT_KEYS ? SLOT_KEYS[kind as keyof typeof SLOT_KEYS] : RUN_KEY;
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}
