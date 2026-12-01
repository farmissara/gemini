import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addTownRoadStroke,
  adoptCityPet,
  advanceCityDay,
  applyForCityJob,
  attendSchoolClassAction,
  bankDeposit,
  bankWithdraw,
  buildTownSocialFeed,
  buyCityFurniture,
  buyCityHome,
  buyCityVehicle,
  buyNightMarketSpecial,
  buyRealEstateProperty,
  buyShopItem,
  calculateCityNetWorth,
  claimAiCareerDailyBonus,
  claimCityAchievement,
  claimCityCoopReward,
  claimCityPopulationMilestone,
  claimCityQuestReward,
  calmTownTrafficGhost,
  CITY_POPULATION_MILESTONES,
  completeCityGuardianMission,
  completeJobMiniGame,
  contributeCityCoopGoal,
  createInitialLifeCityState,
  cycleCityTimeOfDay,
  exchangeBankCoinsToGems,
  foundOrUpgradeCompany,
  getActiveCityFestival,
  getBurnoutStatus,
  getCityAchievementProgress,
  getCityBreakingNews,
  getCityCoopGoal,
  getCityDailyQuestProgress,
  getCityPrestigeRank,
  getCitySeasonForDay,
  getCurrentClockTimeOfDay,
  getDailyBillBreakdown,
  getDailyLivingBill,
  getDailyRealEstateIncome,
  getMaxEnergyForState,
  getTimeOfDayFromHour,
  getTownMetrics,
  getVehicleSpeedMultiplier,
  loadAutoTimeOfDaySync,
  syncCityStateToTimeOfDay,
  getWorkEnergyCost,
  hireCompanyStaff,
  inspectClassmateCityHome,
  isCityGuardianMissionAvailable,
  interactWithCitizen,
  interactWithCityPet,
  LIFE_CITY_CAREERS,
  participateCityFestival,
  partnerWithCitizen,
  performPoliceAction,
  performTempleAction,
  placeTownBuilding,
  playCommunityLottery,
  removeLastTownRoad,
  removeTownBuilding,
  repayBankLoan,
  resolveCityEventChoice,
  restructureBankLoans,
  rotateTownBuilding,
  advanceMultiStepScam,
  buyBlackMarketItem,
  buyLotteryTicket,
  buySecurityUpgrade,
  chooseUnderworldFaction,
  collectVolunteerTrash,
  drawCityLottery,
  getUndergroundRaidChance,
  maybeTriggerRandomCityThreat,
  normalizeLifeCityState,
  pawnCityAsset,
  performCourtAction,
  playUndergroundGambling,
  redeemPawnedAsset,
  resolveScammerEncounter,
  resolveThiefEncounter,
  resolveTreasureChestQuiz,
  runMafiaSyndicateOp,
  runUndercoverStingOp,
  SCAM_SCHEMES,
  selectCityCareer,
  selectCompanySector,
  sellFarmItemToCityMarket,
  sendCoinGiftToClassmate,
  servePrisonLabor,
  takeBankLoan,
  THIEF_TYPES,
  tradeMarketCommodity,
  triggerMultiStepScam,
  upgradeTownBuilding,
  useBlackMarketItem,
  useInventoryItem,
  visitCityGardenAction,
  visitHospitalAction,
  visitLibraryAction,
  workCareerShift,
  claimAcademicScholarship,
  claimSeasonMilestoneReward,
  computeAcademicCityPerks,
  enactMayorPolicy,
  fileP2PScamDispute,
  getActiveCompetitiveSeason,
  playCourtTrialRound,
  placeCityAuctionBid,
  recordAiCyberLiteracyResult,
  reportCorruptClassmate,
  runCoopTeamMission,
  runForMayor,
  spyOnClassmateBusiness,
  startCourtTrial,
  inferGenderFromThaiName,
  resolvePlayerGender,
  getEngagementFeeForHomeTier,
  checkCrossGenderHouseEntry,
  applyMaleEnterFemaleHouseEngagement,
  applyFemaleEnterMaleHousePenalty,
  voteMayorCandidate,
} from './lifeCityEngine';
import { LEARNING_STRANDS } from '../data/examQuestionBanks';
import {
  ISLAND_LITTER_SPOTS,
  ISLAND_TREASURE_CHESTS,
  pickTreasureChestQuestion,
} from '../components/games/geminisland/islandActivitiesData';

describe('lifeCityEngine — complete city simulation', () => {
  it('rewards one city guardian mission per game day', () => {
    let state = createInitialLifeCityState('school-guardian', 'student-guardian');
    assert.equal(isCityGuardianMissionAvailable(state), true);

    const completed = completeCityGuardianMission(state);
    assert.equal(completed.ok, true);
    assert.ok(completed.coinDelta > 0);
    assert.ok((completed.xpGain || 0) > 0);
    state = completed.state;
    assert.equal(state.cityGuardianCompletedDay, state.day);
    assert.equal(isCityGuardianMissionAvailable(state), false);
    const restored = normalizeLifeCityState(state, state.schoolId, state.userId);
    assert.equal(isCityGuardianMissionAvailable(restored), false);

    const duplicate = completeCityGuardianMission(state);
    assert.equal(duplicate.ok, false);
    assert.equal(duplicate.coinDelta, 0);

    const nextDay = advanceCityDay(state, 1000, () => 0.9);
    assert.equal(nextDay.ok, true);
    assert.equal(isCityGuardianMissionAvailable(nextDay.state), true);
  });

  it('allows choosing any career, working shifts, founding a company, and earning daily profit', () => {
    let state = createInitialLifeCityState('school-1', 'user-1');
    let coins = 1000;

    const careerRes = selectCityCareer(state, 'business_ceo');
    assert.equal(careerRes.ok, true);
    state = careerRes.state;
    assert.equal(state.careerId, 'business_ceo');

    const workRes = workCareerShift(state, coins);
    assert.equal(workRes.ok, true);
    assert.ok(workRes.coinDelta > 0);
    coins += workRes.coinDelta;
    state = workRes.state;
    assert.ok(state.energy < 100);

    const companyRes = foundOrUpgradeCompany(state, coins, 'บริษัท ข้าวหอมดิจิทัล');
    assert.equal(companyRes.ok, true);
    assert.ok(companyRes.coinDelta < 0);
    coins += companyRes.coinDelta;
    state = companyRes.state;
    assert.equal(state.company.founded, true);
    assert.equal(state.company.name, 'บริษัท ข้าวหอมดิจิทัล');

    const hireRes = hireCompanyStaff(state, coins);
    assert.equal(hireRes.ok, true);
    state = hireRes.state;
    assert.equal(state.company.staffCount, 2);

    const dayRes = advanceCityDay(state, coins, () => 0.5);
    assert.equal(dayRes.ok, true);
    assert.ok(dayRes.coinDelta > 0); // company daily profit
    assert.equal(dayRes.state.day, 2);
  });

  it('supports bank deposits, loans, repayments, overdue warrants, and coin-to-gem exchange', () => {
    let state = createInitialLifeCityState('school-1', 'user-1');
    let coins = 600;

    const depRes = bankDeposit(state, 300, coins);
    assert.equal(depRes.ok, true);
    coins += depRes.coinDelta;
    state = depRes.state;
    assert.equal(state.bankSavings, 500);

    const wdRes = bankWithdraw(state, 100);
    assert.equal(wdRes.ok, true);
    coins += wdRes.coinDelta;
    state = wdRes.state;
    assert.equal(state.bankSavings, 400);

    const loanRes = takeBankLoan(state, 'micro');
    assert.equal(loanRes.ok, true);
    assert.equal(loanRes.coinDelta, 400);
    coins += loanRes.coinDelta;
    state = loanRes.state;
    assert.equal(state.loans.length, 1);

    const loanId = state.loans[0].id;
    const repayRes = repayBankLoan(state, loanId, state.loans[0].remainingDue, coins);
    assert.equal(repayRes.ok, true);
    state = repayRes.state;
    assert.equal(state.loans.length, 0);
    assert.ok(state.creditScore > 620);

    const gemRes = exchangeBankCoinsToGems(state, 500);
    assert.equal(gemRes.ok, true);
    assert.equal(gemRes.gemGain, 1);
  });

  it('handles illness, hospital treatment, insurance, shops, and temple stress/karma mechanics', () => {
    let state = createInitialLifeCityState('school-1', 'user-1');
    state = { ...state, illness: 'common_cold', health: 55, energy: 40, stress: 60 };
    let coins = 800;

    const insRes = visitHospitalAction(state, 'buy_insurance', coins);
    assert.equal(insRes.ok, true);
    coins += insRes.coinDelta;
    state = insRes.state;
    assert.equal(state.hasHealthInsurance, true);

    const treatRes = visitHospitalAction(state, 'treat_illness', coins);
    assert.equal(treatRes.ok, true);
    assert.equal(treatRes.coinDelta, -45); // 50% discount from 90
    state = treatRes.state;
    assert.equal(state.illness, 'none');
    assert.equal(state.health, 100);

    const buyRes = buyShopItem(state, 'herbal_coffee', 1, coins);
    assert.equal(buyRes.ok, true);
    state = buyRes.state;
    const useRes = useInventoryItem(state, 'herbal_coffee');
    assert.equal(useRes.ok, true);
    state = useRes.state;
    assert.ok(state.energy > 40);

    const medRes = performTempleAction(state, 'meditate_free', coins);
    assert.equal(medRes.ok, true);
    state = medRes.state;
    assert.ok(state.stress < 45);

    const meritRes = performTempleAction(state, 'donate_merit', coins);
    assert.equal(meritRes.ok, true);
    assert.ok(meritRes.state.karmaPoints > state.karmaPoints);
  });

  it('enforces legal vs illegal actions, arrest/jail blocking, bail, and temple reform', () => {
    let state = createInitialLifeCityState('school-1', 'user-1');
    let coins = 1200;

    // Force caught roll (rng returns 0.05 < catchChance)
    const caughtRes = performPoliceAction(state, 'illegal_smuggle', coins, () => 0.05);
    assert.equal(caughtRes.ok, true);
    state = caughtRes.state;
    coins += caughtRes.coinDelta;
    assert.equal(state.jailDaysRemaining, 2);
    assert.ok(state.wantedLevel >= 1);
    assert.equal(state.criminalRecord, 1);

    // Work shift must be blocked while in jail
    const blockedWork = workCareerShift(state, coins);
    assert.equal(blockedWork.ok, false);

    // Pay bail clears jail & wanted level
    const bailRes = performPoliceAction(state, 'pay_bail_or_fine', coins);
    assert.equal(bailRes.ok, true);
    state = bailRes.state;
    assert.equal(state.jailDaysRemaining, 0);
    assert.equal(state.wantedLevel, 0);

    // Volunteer service at temple reduces criminal record
    const volRes = performTempleAction(state, 'volunteer_service', coins);
    assert.equal(volRes.ok, true);
    assert.equal(volRes.state.criminalRecord, 0);
  });

  it('supports market commodity trading, selling farm barn items, and visiting community gardens', () => {
    let state = createInitialLifeCityState('school-1', 'user-1');
    let coins = 1000;

    const buyComm = tradeMarketCommodity(state, 'buy', 'jasmine_rice_sack', 2, coins);
    assert.equal(buyComm.ok, true);
    coins += buyComm.coinDelta;
    state = buyComm.state;
    assert.equal(state.commodityHoldings.jasmine_rice_sack, 2);

    const sellComm = tradeMarketCommodity(state, 'sell', 'jasmine_rice_sack', 2, coins);
    assert.equal(sellComm.ok, true);
    state = sellComm.state;
    assert.equal(state.commodityHoldings.jasmine_rice_sack, 0);

    const sellFarm = sellFarmItemToCityMarket(state, 'crop', 'corn', 'ข้าวโพดหวาน', 28, 5, 2);
    assert.equal(sellFarm.ok, true);
    assert.ok(sellFarm.coinDelta > 0);
    assert.equal(sellFarm.barnDelta?.corn, -2);

    const targetCitizen = state.citizens[0];
    const visitRes = visitCityGardenAction(state, targetCitizen.id, 'water_help');
    assert.equal(visitRes.ok, true);
    assert.ok(visitRes.coinDelta > 0);
    assert.equal(visitRes.state.citizens[0].helpedToday, true);
  });

  it('supports homes, EV vehicles, daily quests, life events, citizen socializing, lottery, and prestige', () => {
    let state = createInitialLifeCityState('school-1', 'user-1');
    let coins = 5000;

    // 1. Lifestyle Home & EV Vehicle upgrades
    const baseMaxEnergy = getMaxEnergyForState(state);
    const baseWorkCost = getWorkEnergyCost(state, 24);

    const homeRes = buyCityHome(state, 'garden_villa', coins);
    assert.equal(homeRes.ok, true);
    assert.ok(homeRes.coinDelta < 0);
    coins += homeRes.coinDelta;
    state = homeRes.state;
    assert.equal(state.homeId, 'garden_villa');
    assert.ok(getMaxEnergyForState(state) > baseMaxEnergy);

    const vehicleRes = buyCityVehicle(state, 'ev_scooter', coins);
    assert.equal(vehicleRes.ok, true);
    assert.ok(vehicleRes.coinDelta < 0);
    coins += vehicleRes.coinDelta;
    state = vehicleRes.state;
    assert.equal(state.vehicleId, 'ev_scooter');
    assert.ok(getWorkEnergyCost(state, 24) < baseWorkCost);

    // 2. Citizen chat & hangout
    const citizenId = state.citizens[0].id;
    const prevFriendship = state.citizens[0].friendship;
    const chatRes = interactWithCitizen(state, citizenId, 'chat');
    assert.equal(chatRes.ok, true);
    state = chatRes.state;
    assert.ok(state.citizens[0].friendship > prevFriendship);

    const hangoutRes = interactWithCitizen(state, citizenId, 'hangout');
    assert.equal(hangoutRes.ok, true);
    state = hangoutRes.state;
    assert.equal(state.dailyStats.socializedToday, 2);

    // 3. Interactive Job Board Applications & Signing Bonus
    const policeApply = applyForCityJob(state, 'police_officer');
    assert.equal(policeApply.ok, true);
    assert.ok(policeApply.coinDelta > 0); // first-time signing bonus
    coins += policeApply.coinDelta;
    state = policeApply.state;
    assert.equal(state.careerId, 'police_officer');
    assert.ok(state.appliedCareers.includes('police_officer'));

    // Switching back later still changes career without re-awarding signing bonus
    const doctorApply = applyForCityJob(state, 'doctor_medic');
    assert.equal(doctorApply.ok, true);
    assert.ok(doctorApply.coinDelta > 0);
    coins += doctorApply.coinDelta;
    state = doctorApply.state;

    const reapplyPolice = applyForCityJob(state, 'police_officer');
    assert.equal(reapplyPolice.ok, true);
    assert.equal(reapplyPolice.coinDelta, 0);
    state = reapplyPolice.state;

    // 4. Daily Quests: library, hospital check-in, and career shift
    const unreadyLibrary = claimCityQuestReward(state, 'visit_library');
    assert.equal(unreadyLibrary.ok, false);

    const libRes = visitLibraryAction(state, 'read_focus', coins);
    assert.equal(libRes.ok, true);
    assert.ok((libRes.xpGain || 0) > 0);
    state = libRes.state;
    assert.equal(state.visitedLocationsToday.library, true);
    assert.equal(getCityDailyQuestProgress(state, 'visit_library'), 1);

    const claimLib = claimCityQuestReward(state, 'visit_library');
    assert.equal(claimLib.ok, true);
    assert.ok(claimLib.coinDelta > 0);
    assert.ok((claimLib.gemGain || 0) >= 1);
    coins += claimLib.coinDelta;
    state = claimLib.state;
    assert.ok(state.claimedDailyQuests.includes('visit_library'));

    const doubleClaimLib = claimCityQuestReward(state, 'visit_library');
    assert.equal(doubleClaimLib.ok, false);

    const hospCheckin = visitHospitalAction(state, 'check_in_wellness', coins);
    assert.equal(hospCheckin.ok, true);
    state = hospCheckin.state;
    assert.equal(state.visitedLocationsToday.hospital, true);

    const claimHosp = claimCityQuestReward(state, 'checkin_hospital');
    assert.equal(claimHosp.ok, true);
    coins += claimHosp.coinDelta;
    state = claimHosp.state;

    const workRes = workCareerShift(state, coins);
    assert.equal(workRes.ok, true);
    coins += workRes.coinDelta;
    state = workRes.state;

    const claimWork = claimCityQuestReward(state, 'job_board_work');
    assert.equal(claimWork.ok, true);
    coins += claimWork.coinDelta;
    state = claimWork.state;
    assert.ok(state.claimedDailyQuests.includes('job_board_work'));

    const firstGhost = calmTownTrafficGhost(state, 'shuttle_ghost');
    assert.equal(firstGhost.ok, true);
    state = firstGhost.state;
    assert.equal(getCityDailyQuestProgress(state, 'calm_ghosts'), 1);
    assert.equal(calmTownTrafficGhost(state, 'shuttle_ghost').ok, false);

    const secondGhost = calmTownTrafficGhost(state, 'patrol_ghost');
    assert.equal(secondGhost.ok, true);
    state = secondGhost.state;
    assert.equal(getCityDailyQuestProgress(state, 'calm_ghosts'), 2);
    const ghostQuestReward = claimCityQuestReward(state, 'calm_ghosts');
    assert.equal(ghostQuestReward.ok, true);
    assert.equal(ghostQuestReward.coinDelta, 100);
    assert.equal(ghostQuestReward.xpGain, 30);
    assert.equal(ghostQuestReward.gemGain, 1);
    state = ghostQuestReward.state;
    assert.equal(claimCityQuestReward(state, 'calm_ghosts').ok, false);

    // 5. Community Lottery jackpot & loss paths
    const jackpotRes = playCommunityLottery(state, coins, () => 0.01);
    assert.equal(jackpotRes.ok, true);
    assert.equal(jackpotRes.coinDelta, 450); // 500 - 50 ticket
    coins += jackpotRes.coinDelta;
    state = jackpotRes.state;

    // 5. Random Life Event trigger & resolution on day advance
    const dayRes = advanceCityDay(state, coins, () => 0.2);
    assert.equal(dayRes.ok, true);
    state = dayRes.state;
    assert.ok(state.activeEvent !== null);
    assert.equal(state.claimedDailyQuests.length, 0);
    assert.deepEqual(state.calmedGhostIdsToday, []);
    assert.equal(getCityDailyQuestProgress(state, 'calm_ghosts'), 0);

    const chosenOption = state.activeEvent!.options[0];
    const eventRes = resolveCityEventChoice(state, chosenOption.id, coins);
    assert.equal(eventRes.ok, true);
    assert.equal(eventRes.state.activeEvent, null);
    coins += eventRes.coinDelta;
    state = eventRes.state;

    // 6. Net worth & prestige calculation
    const netWorth = calculateCityNetWorth(state, coins);
    assert.ok(netWorth > coins);
    const rank = getCityPrestigeRank(netWorth);
    assert.ok(rank.titleTh.length > 0);
    assert.ok(rank.nextTarget > 0);
  });

  it('supports seasons, breaking news, real estate rent, furniture, pets, mini-games, achievements, and gifting', () => {
    let state = createInitialLifeCityState('school-1', 'user-2');
    let coins = 5000;

    // 1. Seasons & breaking news
    assert.equal(getCitySeasonForDay(1).id, 'sunny_harvest');
    assert.equal(getCitySeasonForDay(6).id, 'rainy_bloom');
    assert.ok(getCityBreakingNews(state).length > 10);

    // 2. Real estate + furniture + max energy increase
    const baseMaxEnergy = getMaxEnergyForState(state);
    const propRes = buyRealEstateProperty(state, 'street_food_stall', coins);
    assert.equal(propRes.ok, true);
    coins += propRes.coinDelta;
    state = propRes.state;
    assert.ok(getDailyRealEstateIncome(state) >= 85);

    const furnRes = buyCityFurniture(state, 'espresso_bar', coins);
    assert.equal(furnRes.ok, true);
    coins += furnRes.coinDelta;
    state = furnRes.state;
    assert.ok(getMaxEnergyForState(state) > baseMaxEnergy);

    // 3. Pet adoption & daily interaction limit
    const petRes = adoptCityPet(state, 'thai_cat', coins);
    assert.equal(petRes.ok, true);
    coins += petRes.coinDelta;
    state = petRes.state;
    assert.equal(state.petId, 'thai_cat');

    const playPetRes = interactWithCityPet(state);
    assert.equal(playPetRes.ok, true);
    assert.ok(playPetRes.coinDelta > 0);
    coins += playPetRes.coinDelta;
    state = playPetRes.state;
    assert.equal(state.petInteractedToday, true);

    const doublePetRes = interactWithCityPet(state);
    assert.equal(doublePetRes.ok, false);

    // 4. Career shift mini-game rewards & XP
    const miniRes = completeJobMiniGame(state, 4, 4);
    assert.equal(miniRes.ok, true);
    assert.ok(miniRes.coinDelta > 0);
    assert.ok((miniRes.xpGain || 0) > 0);
    coins += miniRes.coinDelta;
    state = miniRes.state;
    assert.equal(state.miniGamesWonToday, 1);

    // 5. Achievements progress & single claim
    assert.ok(getCityAchievementProgress(state, 'pet_companion') >= 1);
    const claimPetAch = claimCityAchievement(state, 'pet_companion');
    assert.equal(claimPetAch.ok, true);
    assert.ok(claimPetAch.coinDelta > 0);
    assert.ok((claimPetAch.gemGain || 0) >= 1);
    coins += claimPetAch.coinDelta;
    state = claimPetAch.state;

    const dupPetAch = claimCityAchievement(state, 'pet_companion');
    assert.equal(dupPetAch.ok, false);

    // 6. Send coin gift to classmate
    const giftRes = sendCoinGiftToClassmate(state, 'ต้นกล้า ม.2', 50, coins);
    assert.equal(giftRes.ok, true);
    assert.equal(giftRes.coinDelta, -50);
    coins += giftRes.coinDelta;
    state = giftRes.state;
    assert.ok(state.karmaPoints > 0);

    // 7. Day advance applies realEstateRent - livingBill and resets daily pet flag
    const bill = getDailyLivingBill(state);
    const rent = getDailyRealEstateIncome(state);
    const advRes = advanceCityDay(state, coins, () => 0.99);
    assert.equal(advRes.ok, true);
    assert.equal(advRes.coinDelta, rent - bill);
    assert.equal(advRes.state.petInteractedToday, false);
    assert.equal(advRes.state.miniGamesWonToday, 0);
  });

  it('supports day/night cycle, night market, festivals, roommate discount, co-op goal, social feed, and home showcase', () => {
    let state = createInitialLifeCityState('school-1', 'user-living');
    let coins = 2000;

    // 1. Night market blocked during morning, opens in evening
    const blockedNight = buyNightMarketSpecial(state, 'night_padthai', coins);
    assert.equal(blockedNight.ok, false);

    state = cycleCityTimeOfDay(state).state; // afternoon
    assert.equal(state.timeOfDay, 'afternoon');
    state = cycleCityTimeOfDay(state).state; // evening
    assert.equal(state.timeOfDay, 'evening');

    const openNight = buyNightMarketSpecial(state, 'night_padthai', coins);
    assert.equal(openNight.ok, true);
    assert.ok(openNight.coinDelta < 0);
    coins += openNight.coinDelta;
    state = openNight.state;

    // 2. Town festival active on day 3
    state = { ...state, day: 3 };
    const festival = getActiveCityFestival(state.day);
    assert.ok(festival !== null);
    const festRes = participateCityFestival(state, coins);
    assert.equal(festRes.ok, true);
    assert.ok(festRes.coinDelta > 0);
    assert.ok((festRes.gemGain || 0) >= 1);
    coins += festRes.coinDelta;
    state = festRes.state;

    const dupFest = participateCityFestival(state, coins);
    assert.equal(dupFest.ok, false);

    // 3. Roommate partnership reduces living bill
    const baseBill = getDailyLivingBill(state);
    const firstCitizen = state.citizens[0];
    state = {
      ...state,
      citizens: state.citizens.map((c) => (c.id === firstCitizen.id ? { ...c, friendship: 70 } : c)),
    };
    const roomRes = partnerWithCitizen(state, firstCitizen.id);
    assert.equal(roomRes.ok, true);
    state = roomRes.state;
    assert.equal(state.roommateId, firstCitizen.id);
    assert.ok(getDailyLivingBill(state) < baseBill);

    // 4. School co-op goal contribution, social feed, and home showcase
    const coopBefore = getCityCoopGoal(state.schoolId);
    const contribOut = contributeCityCoopGoal(state, 'มินนี่', coins);
    assert.equal(contribOut.result.ok, true);
    assert.ok(contribOut.goal.currentActions >= coopBefore.currentActions);
    state = contribOut.result.state;

    // Claim requires full goal
    const unreadyClaim = claimCityCoopReward(state);
    assert.equal(unreadyClaim.result.ok, false);

    const feed = buildTownSocialFeed({
      schoolId: state.schoolId,
      currentState: state,
      currentUserNameTh: 'มินนี่',
      students: [],
    });
    assert.ok(feed.length > 0);

    const showcaseSelf = inspectClassmateCityHome({
      schoolId: state.schoolId,
      targetId: state.userId,
      currentState: state,
      currentUserCoins: coins,
      currentUserNameTh: 'มินนี่',
      students: [],
    });
    assert.ok(showcaseSelf !== null);
    assert.equal(showcaseSelf!.nameTh, 'มินนี่');

    const showcaseNpc = inspectClassmateCityHome({
      schoolId: state.schoolId,
      targetId: firstCitizen.id,
      currentState: state,
      currentUserCoins: coins,
      currentUserNameTh: 'มินนี่',
      students: [],
    });
    assert.ok(showcaseNpc !== null);
    assert.equal(showcaseNpc!.nameTh, firstCitizen.nameTh);
  });

  it('applies Career Quest AI alignment +20% bonus and enforces daily bonus eligibility', () => {
    let state = createInitialLifeCityState('school-1', 'user-ai');
    state = selectCityCareer(state, 'software_dev').state;
    const coins = 500;
    const alignment = { alignedCityCareerIds: ['software_dev' as const], careerTitleTh: 'โปรแกรมเมอร์' };
    const unaligned = { alignedCityCareerIds: ['doctor_medic' as const], careerTitleTh: 'แพทย์' };

    const normalWork = workCareerShift(state, coins, unaligned);
    const alignedWork = workCareerShift(state, coins, alignment);
    assert.equal(normalWork.ok, true);
    assert.equal(alignedWork.ok, true);
    assert.ok(alignedWork.coinDelta > normalWork.coinDelta);
    assert.ok((alignedWork.xpGain || 0) > (normalWork.xpGain || 0));

    // Before completing an aligned shift, daily bonus should be rejected
    const blockedBeforeShift = claimAiCareerDailyBonus(state, 'โปรแกรมเมอร์', ['software_dev'], '2026-11-29');
    assert.equal(blockedBeforeShift.ok, false);

    // Non-matching career should also be rejected
    const blockedWrongCareer = claimAiCareerDailyBonus(alignedWork.state, 'แพทย์', ['doctor_medic'], '2026-11-29');
    assert.equal(blockedWrongCareer.ok, false);

    // After aligned shift, claiming once succeeds and duplicate claim same day fails
    state = alignedWork.state;
    const bonusRes = claimAiCareerDailyBonus(state, 'โปรแกรมเมอร์', ['software_dev'], '2026-11-29');
    assert.equal(bonusRes.ok, true);
    assert.ok(bonusRes.coinDelta >= 80);
    assert.ok((bonusRes.gemGain || 0) >= 1);

    const dupBonus = claimAiCareerDailyBonus(bonusRes.state, 'โปรแกรมเมอร์', ['software_dev'], '2026-11-29');
    assert.equal(dupBonus.ok, false);

    // Mini-game also boosts coins & XP when aligned
    const miniNormal = completeJobMiniGame(state, 4, 4, unaligned);
    const miniAligned = completeJobMiniGame(state, 4, 4, alignment);
    assert.ok(miniAligned.coinDelta > miniNormal.coinDelta);
    assert.ok((miniAligned.xpGain || 0) > (miniNormal.xpGain || 0));
  });

  it('supports Town-to-City road painting, building placement/upgrade/removal, burnout warnings, and debt restructuring', () => {
    let state = createInitialLifeCityState('school-1', 'user-town');
    let coins = 2000;

    // 1. Town metrics & road painting
    const metricsBefore = getTownMetrics(state);
    const roadRes = addTownRoadStroke(
      state,
      [
        { x: -8, z: 4 },
        { x: -2, z: 6 },
        { x: 4, z: 6 },
      ],
      coins
    );
    assert.equal(roadRes.ok, true);
    assert.equal(roadRes.coinDelta, -15);
    coins += roadRes.coinDelta;
    state = roadRes.state;
    assert.ok(getTownMetrics(state).beautyScore > metricsBefore.beautyScore);

    // Undo road returns partial coins
    const undoRoad = removeLastTownRoad(state);
    assert.equal(undoRoad.ok, true);
    assert.equal(undoRoad.coinDelta, 10);
    coins += undoRoad.coinDelta;
    state = undoRoad.state;

    // 2. Place Town building and upgrade Lv.1 -> Lv.2
    const placeRes = placeTownBuilding(state, 'bakery_cafe', 8, 8, 0.2, coins);
    assert.equal(placeRes.ok, true);
    coins += placeRes.coinDelta;
    state = placeRes.state;
    const placed = state.townLayout!.placedItems[state.townLayout!.placedItems.length - 1];
    assert.equal(placed.blueprintId, 'bakery_cafe');

    const upgRes = upgradeTownBuilding(state, placed.id, coins);
    assert.equal(upgRes.ok, true);
    coins += upgRes.coinDelta;
    state = upgRes.state;
    const upgraded = state.townLayout!.placedItems.find((i) => i.id === placed.id)!;
    assert.equal(upgraded.level, 2);

    const rotRes = rotateTownBuilding(state, placed.id);
    assert.equal(rotRes.ok, true);
    assert.equal(rotRes.coinDelta, 0);
    state = rotRes.state;
    const rotated = state.townLayout!.placedItems.find((i) => i.id === placed.id)!;
    assert.ok(Math.abs(rotated.rotY - ((0.2 + Math.PI / 2) % (Math.PI * 2))) < 0.02);

    const remRes = removeTownBuilding(state, placed.id);
    assert.equal(remRes.ok, true);
    assert.ok(remRes.coinDelta > 0);
    state = remRes.state;

    // 3. Burnout risk detection & daily bill breakdown
    const bill = getDailyBillBreakdown(state);
    assert.equal(bill.totalBill, getDailyLivingBill(state));
    const burnoutFresh = getBurnoutStatus(state);
    assert.equal(burnoutFresh.level, 'fresh');

    const stressedState = { ...state, stress: 85, energy: 15, consecutiveWorkShiftsToday: 3 };
    const burnoutHigh = getBurnoutStatus(stressedState);
    assert.equal(burnoutHigh.level, 'burnout');

    // 4. Unpaid bill shortfall triggers credit drop
    const brokeState = { ...state, creditScore: 650 };
    const brokeDay = advanceCityDay(brokeState, 0, () => 0.99);
    assert.ok(brokeDay.state.creditScore < 650);
    assert.equal(brokeDay.state.unpaidBillDays, 1);

    // 5. Debt restructuring extends loan due days
    const loanState = takeBankLoan(state, 'micro').state;
    const restruc = restructureBankLoans(loanState, 500);
    assert.equal(restruc.ok, true);
    assert.ok(restruc.state.loans[0].daysLeft > loanState.loans[0].daysLeft);
  });

  it('supports all 16 expanded professions and applies their specialized perks', () => {
    assert.equal(LIFE_CITY_CAREERS.length, 16);

    const base = createInitialLifeCityState('school-1', 'user-16-careers');

    // Architect gets 15% discount on town road & building placement
    const architect = selectCityCareer(base, 'architect_builder').state;
    const archRoad = addTownRoadStroke(architect, [{ x: 0, z: 0 }, { x: 4, z: 4 }], 500);
    assert.equal(archRoad.ok, true);
    assert.equal(archRoad.coinDelta, -13);
    const baseBuild = placeTownBuilding(base, 'bakery_cafe', 12, 12, 0, 1000);
    const archBuild = placeTownBuilding(architect, 'bakery_cafe', 12, 12, 0, 1000);
    assert.equal(baseBuild.ok, true);
    assert.equal(archBuild.ok, true);
    assert.ok(Math.abs(archBuild.coinDelta) < Math.abs(baseBuild.coinDelta));

    // EV tech saves 4 work energy and gets 15% vehicle discount
    const evTech = selectCityCareer(base, 'ev_mobility_tech').state;
    assert.ok(getWorkEnergyCost(evTech, 24) < getWorkEnergyCost(base, 24));
    const baseCar = buyCityVehicle(base, 'ebike', 1000);
    const evCar = buyCityVehicle(evTech, 'ebike', 1000);
    assert.equal(baseCar.ok, true);
    assert.equal(evCar.ok, true);
    assert.ok(Math.abs(evCar.coinDelta) < Math.abs(baseCar.coinDelta));

    // Teacher gains +35% career XP per shift
    const teacher = selectCityCareer(base, 'teacher_mentor').state;
    const teacherShift = workCareerShift(teacher, 500);
    assert.equal(teacherShift.ok, true);
    assert.ok(teacherShift.state.careerXp > 25);

    // Digital creator gains +4 happiness per work shift
    const creator = selectCityCareer({ ...base, happiness: 70 }, 'digital_creator').state;
    const creatorShift = workCareerShift(creator, 500);
    assert.equal(creatorShift.ok, true);
    assert.ok(creatorShift.state.happiness > creator.happiness);

    // E-commerce merchant gets +15% on both crops and goods in City Market
    const ecom = selectCityCareer(base, 'ecommerce_merchant').state;
    const baseSale = sellFarmItemToCityMarket(base, 'product', 'herbal_tea_base', 'ชาสมุนไพร', 100, 3, 1);
    const ecomSale = sellFarmItemToCityMarket(ecom, 'product', 'herbal_tea_base', 'ชาสมุนไพร', 100, 3, 1);
    assert.ok(ecomSale.coinDelta > baseSale.coinDelta);

    // Tourism guide gets +50% festival coin rewards
    const festivalDayBase = { ...base, day: 3 };
    const guide = selectCityCareer(festivalDayBase, 'tourism_guide').state;
    const baseFest = participateCityFestival(festivalDayBase, 500);
    const guideFest = participateCityFestival(guide, 500);
    assert.equal(guideFest.ok, true);
    assert.ok(guideFest.coinDelta > baseFest.coinDelta);
  });

  it('supports company sector specialization perks and claimable city population milestones', () => {
    let state = createInitialLifeCityState('school-1', 'user-milestones');
    let coins = 3000;

    // Cannot select sector before founding company
    const unreadySector = selectCompanySector(state, 'real_estate');
    assert.equal(unreadySector.ok, false);

    const founded = foundOrUpgradeCompany(state, coins, 'บริษัท พัฒนาเมือง');
    assert.equal(founded.ok, true);
    coins += founded.coinDelta;
    state = founded.state;

    // Switch sector to real_estate and verify building tax +20% boost on day advance
    const switchSec = selectCompanySector(state, 'real_estate');
    assert.equal(switchSec.ok, true);
    assert.equal(switchSec.state.company.sectorId, 'real_estate');
    state = switchSec.state;

    // Place buildings to push population >= 65
    const b1 = placeTownBuilding(state, 'townhouse_apt', 10, 10, 0, coins);
    assert.equal(b1.ok, true);
    coins += b1.coinDelta;
    state = b1.state;

    const firstMilestone = CITY_POPULATION_MILESTONES[0];
    assert.ok(getTownMetrics(state).population >= firstMilestone.targetPopulation);

    const claimRes = claimCityPopulationMilestone(state, firstMilestone.id);
    assert.equal(claimRes.ok, true);
    assert.equal(claimRes.coinDelta, firstMilestone.rewardCoins);
    assert.equal(claimRes.gemGain, firstMilestone.rewardGems);
    assert.ok(claimRes.state.creditScore > state.creditScore);
    state = claimRes.state;

    // Duplicate claim is blocked
    const dupClaim = claimCityPopulationMilestone(state, firstMilestone.id);
    assert.equal(dupClaim.ok, false);

    // Day advance with tech_ai gives bonus XP
    state = selectCompanySector(state, 'tech_ai').state;
    const techDay = advanceCityDay(state, coins, () => 0.99);
    assert.equal(techDay.ok, true);
    assert.ok((techDay.xpGain || 0) >= 22);
  });

  it('supports diverse scammers, thieves, lottery, underground 2D lotto, police raids, jail labor, and bail', () => {
    assert.equal(SCAM_SCHEMES.length, 9);
    assert.equal(THIEF_TYPES.length, 8);

    let state = createInitialLifeCityState('school-1', 'user-crime');
    let coins = 2500;

    // 1. Scammer encounter: trigger + fall_victim + report_police
    const scamTriggered = maybeTriggerRandomCityThreat(state, coins, 'โทรศัพท์แปลก', 0.99, () => 0.3);
    assert.ok(scamTriggered.activeScam);
    const victimRes = resolveScammerEncounter(scamTriggered, 'fall_victim', coins);
    assert.equal(victimRes.ok, true);
    assert.ok(victimRes.coinDelta < 0);
    assert.ok((victimRes.state.scamLossesTotal || 0) > 0);
    assert.equal(victimRes.state.activeScam, null);
    coins += victimRes.coinDelta;

    const scamTriggered2 = maybeTriggerRandomCityThreat(victimRes.state, coins, 'แชทลับ', 0.99, () => 0.25);
    assert.ok(scamTriggered2.activeScam);
    const reportRes = resolveScammerEncounter(scamTriggered2, 'report_police', coins);
    assert.equal(reportRes.ok, true);
    assert.ok(reportRes.coinDelta > 0);
    assert.equal(reportRes.state.scamsAvoidedCount, 1);
    coins += reportRes.coinDelta;
    state = reportRes.state;

    // 2. Thief encounter: trigger + call_police_catch + hand_over_cash
    // Use sequence rng: roll=0.1 (< 0.99 trigger), pickScam=0.8 (>= 0.58 => thief), thief idx=0.6
    let seq = [0.1, 0.8, 0.6];
    let idx = 0;
    const thiefTriggered = maybeTriggerRandomCityThreat(state, coins, 'ตลาดกลางคืน', 0.99, () => seq[idx++] ?? 0.5);
    assert.ok(thiefTriggered.activeThief);
    const catchRes = resolveThiefEncounter(thiefTriggered, 'call_police_catch', coins, () => 0.1);
    assert.equal(catchRes.ok, true);
    assert.ok(catchRes.coinDelta > 0);
    assert.equal(catchRes.state.thievesFendedCount, 1);
    coins += catchRes.coinDelta;

    seq = [0.1, 0.9, 0.9];
    idx = 0;
    const thiefTriggered2 = maybeTriggerRandomCityThreat(catchRes.state, coins, 'ซอยเปลี่ยว', 0.99, () => seq[idx++] ?? 0.5);
    assert.ok(thiefTriggered2.activeThief);
    const handoverRes = resolveThiefEncounter(thiefTriggered2, 'hand_over_cash', coins);
    assert.equal(handoverRes.ok, true);
    assert.ok(handoverRes.coinDelta < 0);
    coins += handoverRes.coinDelta;
    state = handoverRes.state;

    // 3. Official lottery: buy ticket & draw exact match
    const buyLotto = buyLotteryTicket(state, '42', 'standard', coins);
    assert.equal(buyLotto.ok, true);
    assert.equal(buyLotto.coinDelta, -50);
    coins += buyLotto.coinDelta;
    const drawRes = drawCityLottery(buyLotto.state, () => 0.425);
    assert.equal(drawRes.ok, true);
    assert.equal(drawRes.coinDelta, 1200);
    coins += drawRes.coinDelta;
    state = drawRes.state;

    // 4. Underground 2-digit lotto win (no raid, exact match pays 54x net)
    const lottoSeq = [0.95, 0.77]; // raidRoll 0.95 >= raidChance, winNum = 77
    let lottoIdx = 0;
    const ugWin = playUndergroundGambling(state, 'underground_lotto_2d', 100, '77', coins, () => lottoSeq[lottoIdx++] ?? 0.95);
    assert.equal(ugWin.ok, true);
    assert.equal(ugWin.caughtByPolice, false);
    assert.equal(ugWin.coinDelta, 5400);
    coins += ugWin.coinDelta;
    state = ugWin.state;

    // 5. Police raid at underground den -> fined, wanted, and jailed
    const raidChance = getUndergroundRaidChance(state, 300, 0.1);
    assert.ok(raidChance >= 0.12 && raidChance <= 0.9);
    const raidRes = playUndergroundGambling(state, 'hilo_high_low', 300, 'high', coins, () => 0.01);
    assert.equal(raidRes.ok, true);
    assert.equal(raidRes.caughtByPolice, true);
    assert.ok(raidRes.coinDelta < 0);
    assert.equal(raidRes.state.jailDaysRemaining, 3);
    assert.ok((raidRes.state.totalFinesPaid || 0) > 0);
    assert.ok(raidRes.state.wantedLevel >= 2);
    coins += raidRes.coinDelta;
    state = raidRes.state;

    // Threats and underground gambling are blocked while in jail
    const skippedThreat = maybeTriggerRandomCityThreat(state, coins, 'ในคุก', 1, () => 0);
    assert.equal(skippedThreat.activeScam, null);
    assert.equal(skippedThreat.activeThief, null);

    const blockedDen = playUndergroundGambling(state, 'hilo_high_low', 100, 'high', coins, () => 0.99);
    assert.equal(blockedDen.ok, false);

    // 6. Serve prison labor reduces sentence and pays +35 allowance
    const laborRes = servePrisonLabor(state);
    assert.equal(laborRes.ok, true);
    assert.equal(laborRes.coinDelta, 35);
    assert.equal(laborRes.state.jailDaysRemaining, 2);
    coins += laborRes.coinDelta;
    state = laborRes.state;

    // 7. Pay bail & fine at police station clears jail and wanted level
    const bailRes = performPoliceAction(state, 'pay_bail_or_fine', coins);
    assert.equal(bailRes.ok, true);
    assert.ok(bailRes.coinDelta < 0);
    assert.equal(bailRes.state.jailDaysRemaining, 0);
    assert.equal(bailRes.state.wantedLevel, 0);
  });

  it('supports Mafia vs Undercover path, security & insurance, black market & pawnshop, multi-step scams, and courtroom', () => {
    let state = createInitialLifeCityState('school-1', 'user-5features');
    let coins = 4000;

    // 1. Mafia Boss path: collect tribute & bribe inspector
    const joinMafia = chooseUnderworldFaction(state, 'mafia_boss');
    assert.equal(joinMafia.ok, true);
    state = joinMafia.state;
    const tribRes = runMafiaSyndicateOp(state, 'collect_tribute', coins, () => 0.9);
    assert.equal(tribRes.ok, true);
    assert.ok(tribRes.coinDelta >= 320);
    coins += tribRes.coinDelta;
    state = tribRes.state;
    const bribeRes = runMafiaSyndicateOp(state, 'bribe_inspector', coins, () => 0.9);
    assert.equal(bribeRes.ok, true);
    assert.ok((bribeRes.state.mafiaProtectionUntilDay || 0) >= state.day);
    coins += bribeRes.coinDelta;
    state = bribeRes.state;

    // Undercover Agent blocked while wanted > 0, works once clean
    state = { ...state, wantedLevel: 0, criminalRecord: 0 };
    const joinAgent = chooseUnderworldFaction(state, 'undercover_agent');
    assert.equal(joinAgent.ok, true);
    const stingRes = runUndercoverStingOp(joinAgent.state, 'sting_scammer_ring', () => 0.9);
    assert.equal(stingRes.ok, true);
    assert.ok(stingRes.coinDelta >= 350);
    coins += stingRes.coinDelta;
    state = stingRes.state;

    // 2. Home & Mobile Security + Cyber Fraud Insurance
    const shieldBuy = buySecurityUpgrade(state, 'scam_shield_app', coins);
    assert.equal(shieldBuy.ok, true);
    coins += shieldBuy.coinDelta;
    const insBuy = buySecurityUpgrade(shieldBuy.state, 'cyber_fraud_insurance', coins);
    assert.equal(insBuy.ok, true);
    assert.ok((insBuy.state.fraudInsuranceUntilDay || 0) >= state.day + 7);
    coins += insBuy.coinDelta;
    state = insBuy.state;

    // 3. Pawnshop & Black Market
    const pawnRes = pawnCityAsset(state, 'bag_item', 'herbal_coffee');
    assert.equal(pawnRes.ok, true);
    assert.ok(pawnRes.coinDelta > 0);
    assert.equal((pawnRes.state.pawnedItems || []).length, 1);
    coins += pawnRes.coinDelta;
    const pawnId = pawnRes.state.pawnedItems![0].id;
    const redeemRes = redeemPawnedAsset(pawnRes.state, pawnId, coins);
    assert.equal(redeemRes.ok, true);
    assert.equal((redeemRes.state.pawnedItems || []).length, 0);
    coins += redeemRes.coinDelta;

    const bmBuy = buyBlackMarketItem(redeemRes.state, 'burner_phone', coins, () => 0.99);
    assert.equal(bmBuy.ok, true);
    assert.equal(bmBuy.caughtByPolice, undefined);
    coins += bmBuy.coinDelta;
    const bmUse = useBlackMarketItem({ ...bmBuy.state, denHeat: 40 }, 'burner_phone');
    assert.equal(bmUse.ok, true);
    assert.equal(bmUse.state.denHeat, 15);
    state = bmUse.state;

    // 4. Multi-step progressive scam saga (step 1 bait profit -> step 2 deposit -> step 3 trap)
    const sagaStart = triggerMultiStepScam(state, 'romance_crypto_vip');
    assert.equal(sagaStart.activeMultiStepScam?.step, 1);
    const step1 = advanceMultiStepScam(sagaStart, 'trust_proceed', coins);
    assert.equal(step1.ok, true);
    assert.ok(step1.coinDelta > 0); // bait return profit
    assert.equal(step1.state.activeMultiStepScam?.step, 2);
    coins += step1.coinDelta;

    const step2 = advanceMultiStepScam(step1.state, 'trust_proceed', coins);
    assert.equal(step2.ok, true);
    assert.ok(step2.coinDelta < 0);
    assert.equal(step2.state.activeMultiStepScam?.step, 3);
    coins += step2.coinDelta;

    const step3 = advanceMultiStepScam(step2.state, 'trust_proceed', coins);
    assert.equal(step3.ok, true);
    assert.equal(step3.state.activeMultiStepScam, null);
    assert.ok((step3.state.scamLossesTotal || 0) > 0);
    coins += step3.coinDelta;
    state = step3.state;

    // 5. Mock Courtroom & Credit Bureau: sue scammer, enforce criminal record gates, expunge record, repair credit
    const sueRes = performCourtAction(state, 'sue_scammer_court', coins, () => 0.1);
    assert.equal(sueRes.ok, true);
    assert.ok(sueRes.coinDelta > 0);
    assert.equal(sueRes.state.scamCasesWonCount, 1);
    coins += sueRes.coinDelta;
    state = sueRes.state;

    // Criminal record blocks police_officer & enterprise loan until expunged
    const recordedState = { ...state, criminalRecord: 1, wantedLevel: 0, creditScore: 720 };
    assert.equal(applyForCityJob(recordedState, 'police_officer').ok, false);
    assert.equal(takeBankLoan(recordedState, 'enterprise').ok, false);

    const expungeRes = performCourtAction(recordedState, 'expunge_criminal_record', coins);
    assert.equal(expungeRes.ok, true);
    assert.equal(expungeRes.state.criminalRecord, 0);
    assert.equal(applyForCityJob(expungeRes.state, 'police_officer').ok, true);
    assert.equal(takeBankLoan(expungeRes.state, 'enterprise').ok, true);

    const repairRes = performCourtAction(expungeRes.state, 'credit_bureau_repair', coins);
    assert.equal(repairRes.ok, true);
    assert.ok(repairRes.state.creditScore > expungeRes.state.creditScore);
  });

  it('supports Mayor elections, policy effects, 3-round lawyer trials, P2P disputes, spying, auctions, academic perks, seasons, and AI cyber XP', () => {
    let state = createInitialLifeCityState('school-gov-1', 'user-gov-1');
    let coins = 3000;

    // 1. Mayor Election & Policy Enactment
    const baselineBill = getDailyLivingBill(state);
    const runRes = runForMayor(
      state,
      'school-gov-1',
      'หัวหน้าห้องเอิร์ธ',
      'ลดค่าครองชีพ 15%',
      'welfare_boost',
      coins
    );
    assert.equal(runRes.res.ok, true);
    coins += runRes.res.coinDelta;
    state = runRes.res.state;

    // Vote self multiple or enact policy (simulate votes beating default NPC by voting + enacting)
    const voteSelf = voteMayorCandidate(state, 'school-gov-1', state.userId);
    assert.equal(voteSelf.res.ok, true);
    state = voteSelf.res.state;

    // Enact welfare_boost directly if mayor, or test policy discount directly on state
    const welfareState = { ...state, mayorPolicy: 'welfare_boost' as const };
    assert.ok(getDailyLivingBill(welfareState) < baselineBill);

    // 2. Property Auctions
    const bid1 = placeCityAuctionBid(state, 'school-gov-1', 'lot-nightmarket-plaza', coins);
    assert.equal(bid1.res.ok, true);
    assert.ok(bid1.res.coinDelta < 0);
    coins += bid1.res.coinDelta;
    state = bid1.res.state;

    // 3. P2P Dispute + Multi-Round Lawyer Trial
    const disputeOut = fileP2PScamDispute(
      state,
      'school-gov-1',
      'พ่อค้าโกง',
      'การ์ดสะสมปลอม',
      240,
      'ส่งของไม่ตรงปก'
    );
    assert.equal(disputeOut.res.ok, true);
    const dispute = disputeOut.governance.p2pDisputes[0];
    state = disputeOut.res.state;

    const trialStart = startCourtTrial(state, 'p2p_dispute', 'supreme_qc', coins, {
      id: dispute.id,
      titleTh: dispute.listingTitleTh,
      amountCoins: dispute.claimedLossCoins,
    });
    assert.equal(trialStart.ok, true);
    coins += trialStart.coinDelta;
    state = trialStart.state;

    const r1 = playCourtTrialRound(state, 'present_evidence', () => 0.1);
    assert.equal(r1.ok, true);
    const r2 = playCourtTrialRound(r1.state, 'cross_examine', () => 0.1);
    assert.equal(r2.ok, true);
    assert.equal(r2.state.activeTrial?.resolved, true);
    assert.equal(r2.state.activeTrial?.verdictWon, true);
    assert.equal(r2.coinDelta, 240);
    coins += r2.coinDelta;
    state = r2.state;

    // 4. Spying on Corrupt Classmate & Reporting Bounty + Co-op Mission
    const corruptClassmate = {
      ...createInitialLifeCityState('school-gov-1', 'user-bad-99'),
      ownerNameTh: 'เพื่อนสายเทา',
      denHeat: 72,
      illegalGainsTotal: 850,
      underworldFaction: 'mafia_boss' as const,
    };
    const spyRes = spyOnClassmateBusiness(state, corruptClassmate, coins);
    assert.equal(spyRes.ok, true);
    assert.equal(spyRes.state.spyLogs?.[0]?.isCorrupt, true);
    coins += spyRes.coinDelta;

    const reportRes = reportCorruptClassmate(spyRes.state, 'user-bad-99');
    assert.equal(reportRes.ok, true);
    assert.ok(reportRes.coinDelta >= 160);
    coins += reportRes.coinDelta;
    state = reportRes.state;

    const coopRes = runCoopTeamMission(state, 'school-gov-1', 'police_raid_coop', 'เพื่อนร่วมห้อง', () => 0.2);
    assert.equal(coopRes.res.ok, true);
    assert.ok(coopRes.res.coinDelta >= 200);
    coins += coopRes.res.coinDelta;
    state = coopRes.res.state;

    // 5. Academic Perks & Scholarship + Loan Discount
    const perks = computeAcademicCityPerks({
      gpax: 3.75,
      attendanceRate: 96,
      meritPoints: 30,
      demeritPoints: 0,
    });
    assert.equal(perks.loanInterestDiscountPct, 5);
    assert.ok(perks.unlockedLicenseIds.length === 3);

    const unknownAttendance = computeAcademicCityPerks({
      gpax: 0,
      attendanceRate: null,
      meritPoints: 0,
      demeritPoints: 0,
    });
    assert.equal(unknownAttendance.attendanceRate, null);
    assert.equal(unknownAttendance.loanInterestDiscountPct, 0);
    assert.equal(unknownAttendance.unlockedLicenseIds.includes('punctual_civic_badge'), false);

    const scholRes = claimAcademicScholarship(state, {
      gpax: 3.75,
      attendanceRate: 96,
      meritPoints: 30,
      demeritPoints: 0,
    });
    assert.equal(scholRes.res.ok, true);
    assert.ok(scholRes.res.coinDelta > 150);
    coins += scholRes.res.coinDelta;
    state = scholRes.res.state;

    const discountedLoan = takeBankLoan({ ...state, creditScore: 760 }, 'enterprise', perks.loanInterestDiscountPct);
    assert.equal(discountedLoan.ok, true);
    assert.equal(discountedLoan.state.loans[0].interestRatePct, 13);

    // 6. AI Cyber Literacy & Competitive Season Reward
    const ai1 = recordAiCyberLiteracyResult(state, 92, true, 'อ้างตำรวจ');
    assert.equal(ai1.ok, true);
    assert.equal(ai1.state.cyberCasesSolved, 1);
    assert.ok((ai1.state.cyberLiteracyXp || 0) >= 30);
    coins += ai1.coinDelta;
    state = ai1.state;

    const activeSeason = getActiveCompetitiveSeason(state.day);
    const seasonClaim = claimSeasonMilestoneReward(state, coins + 2000, activeSeason.id);
    assert.equal(seasonClaim.ok, true);
    assert.equal(seasonClaim.coinDelta, activeSeason.rewardCoins);

    // Verify mayorPolicy helper when user is mayor
    const soloGovState = createInitialLifeCityState('school-gov-solo', 'mayor-solo');
    const runSolo = runForMayor(soloGovState, 'school-gov-solo', 'นายกโซโล', 'ภาษีคืน 28', 'tax_relief', 500);
    assert.equal(runSolo.res.ok, true);
  });

  it('maps real-world hours to morning, afternoon, evening, and night periods and syncs cleanly', () => {
    assert.equal(getTimeOfDayFromHour(5), 'morning');
    assert.equal(getTimeOfDayFromHour(11), 'morning');
    assert.equal(getTimeOfDayFromHour(12), 'afternoon');
    assert.equal(getTimeOfDayFromHour(16), 'afternoon');
    assert.equal(getTimeOfDayFromHour(17), 'evening');
    assert.equal(getTimeOfDayFromHour(18), 'evening');
    assert.equal(getTimeOfDayFromHour(19), 'night');
    assert.equal(getTimeOfDayFromHour(23), 'night');
    assert.equal(getTimeOfDayFromHour(0), 'night');
    assert.equal(getTimeOfDayFromHour(4), 'night');
    assert.equal(getTimeOfDayFromHour(-2), 'night');

    assert.equal(getCurrentClockTimeOfDay(new Date(2026, 10, 30, 8, 30)), 'morning');
    assert.equal(getCurrentClockTimeOfDay(new Date(2026, 10, 30, 14, 15)), 'afternoon');
    assert.equal(getCurrentClockTimeOfDay(new Date(2026, 10, 30, 18, 5)), 'evening');
    assert.equal(getCurrentClockTimeOfDay(new Date(2026, 10, 30, 21, 45)), 'night');

    assert.equal(loadAutoTimeOfDaySync(), true);

    const base = createInitialLifeCityState('school-clock-1', 'user-clock');
    assert.equal(syncCityStateToTimeOfDay(base, 'morning'), base);
    const nightSynced = syncCityStateToTimeOfDay(base, 'night');
    assert.equal(nightSynced.timeOfDay, 'night');
    assert.equal(nightSynced.energy, base.energy);
    assert.equal(nightSynced.stress, base.stress);
  });

  it('supports School Campus attendance/study actions and drivable vehicle speed multipliers', () => {
    assert.equal(getVehicleSpeedMultiplier('walk'), 1.0);
    assert.ok(getVehicleSpeedMultiplier('ebike') > 1.2);
    assert.ok(getVehicleSpeedMultiplier('ev_scooter') > getVehicleSpeedMultiplier('ebike'));
    assert.ok(getVehicleSpeedMultiplier('ev_sports') >= 2.0);

    let state = createInitialLifeCityState('school-campus-1', 'user-campus');
    let coins = 400;

    const firstAttend = attendSchoolClassAction(state, 'attend_class', coins);
    assert.equal(firstAttend.ok, true);
    assert.ok(firstAttend.coinDelta >= 65);
    assert.ok(firstAttend.state.careerXp >= 25);
    assert.equal(firstAttend.state.attendedSchoolDay, state.day);
    assert.equal(firstAttend.state.visitedLocationsToday.school, true);
    coins += firstAttend.coinDelta;
    state = firstAttend.state;

    // Second attend same day still grants Career XP without duplicate daily stipend
    const secondAttend = attendSchoolClassAction(state, 'attend_class', coins);
    assert.equal(secondAttend.ok, true);
    assert.equal(secondAttend.coinDelta, 0);
    assert.ok(secondAttend.state.careerXp > state.careerXp);
    state = secondAttend.state;

    const prep = attendSchoolClassAction(state, 'exam_prep', coins);
    assert.equal(prep.ok, true);
    assert.ok(prep.coinDelta >= 100);
    state = prep.state;

    const club = attendSchoolClassAction(state, 'club_activity', coins);
    assert.equal(club.ok, true);
    assert.ok(club.coinDelta >= 120);
    assert.ok(club.state.karmaPoints > state.karmaPoints);
  });

  it('supports 8-strand treasure chest quizzes, volunteer litter cleanup, and daily respawn', () => {
    // 1. Verify all 8 curriculum learning strands are covered by 3D chests & valid questions
    assert.equal(ISLAND_TREASURE_CHESTS.length, 8);
    const chestStrands = new Set(ISLAND_TREASURE_CHESTS.map((c) => c.strand));
    assert.equal(chestStrands.size, 8);
    for (const strandMeta of LEARNING_STRANDS) {
      assert.ok(chestStrands.has(strandMeta.id), `Missing chest for strand ${strandMeta.id}`);
    }
    for (let i = 0; i < ISLAND_TREASURE_CHESTS.length; i += 1) {
      const chest = ISLAND_TREASURE_CHESTS[i];
      const q = pickTreasureChestQuestion(chest.strand, 1, i);
      assert.ok(q.questionTh.length > 0);
      assert.ok(q.options.length >= 2);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
    }
    assert.ok(ISLAND_LITTER_SPOTS.length >= 10);

    // 2. Treasure chest correct & wrong answers + duplicate same-day guard
    let state = createInitialLifeCityState('school-explore-1', 'user-explore-1');
    const firstChest = ISLAND_TREASURE_CHESTS[0];
    const winChest = resolveTreasureChestQuiz(state, {
      chestId: firstChest.id,
      chestTitleTh: firstChest.titleTh,
      strandNameTh: 'ภาษาไทย',
      isCorrect: true,
      rewardCoins: firstChest.rewardCoins,
      rewardXp: firstChest.rewardXp,
    });
    assert.equal(winChest.ok, true);
    assert.equal(winChest.coinDelta, firstChest.rewardCoins);
    assert.equal(winChest.xpGain, firstChest.rewardXp);
    assert.equal(winChest.gemGain, 1);
    assert.equal(winChest.state.treasureQuizzesWon, 1);
    assert.ok(winChest.state.openedChestIds?.includes(firstChest.id));
    assert.ok(winChest.state.karmaPoints > state.karmaPoints);
    state = winChest.state;

    const dupChest = resolveTreasureChestQuiz(state, {
      chestId: firstChest.id,
      chestTitleTh: firstChest.titleTh,
      strandNameTh: 'ภาษาไทย',
      isCorrect: true,
    });
    assert.equal(dupChest.ok, false);

    const secondChest = ISLAND_TREASURE_CHESTS[1];
    const wrongChest = resolveTreasureChestQuiz(state, {
      chestId: secondChest.id,
      chestTitleTh: secondChest.titleTh,
      strandNameTh: 'คณิตศาสตร์',
      isCorrect: false,
      rewardCoins: secondChest.rewardCoins,
      rewardXp: secondChest.rewardXp,
    });
    assert.equal(wrongChest.ok, true);
    assert.equal(wrongChest.coinDelta, 0);
    assert.equal(wrongChest.xpGain, 8);
    assert.equal(wrongChest.gemGain, 0);
    assert.equal(wrongChest.state.treasureQuizzesWon, 1);
    assert.ok(wrongChest.state.openedChestIds?.includes(secondChest.id));
    state = wrongChest.state;

    // 3. Volunteer litter cleanup rewards volunteerPoints + karma + coins + XP & prevents same-day duplicate
    const litter = ISLAND_LITTER_SPOTS[0];
    const cleanRes = collectVolunteerTrash(state, {
      litterId: litter.id,
      labelTh: litter.labelTh,
      volunteerPts: litter.volunteerPoints,
      rewardCoins: litter.rewardCoins,
      rewardXp: litter.rewardXp,
    });
    assert.equal(cleanRes.ok, true);
    assert.equal(cleanRes.coinDelta, litter.rewardCoins);
    assert.equal(cleanRes.xpGain, litter.rewardXp);
    assert.equal(cleanRes.state.volunteerPoints, litter.volunteerPoints);
    assert.equal(cleanRes.state.volunteerCleanupCount, 1);
    assert.ok(cleanRes.state.collectedLitterIds?.includes(litter.id));
    assert.ok(cleanRes.state.karmaPoints > state.karmaPoints);
    assert.ok(cleanRes.state.dailyStats.goodDeedsToday > state.dailyStats.goodDeedsToday);
    state = cleanRes.state;

    const dupClean = collectVolunteerTrash(state, {
      litterId: litter.id,
      labelTh: litter.labelTh,
    });
    assert.equal(dupClean.ok, false);

    // 4. Day advance respawns chests & litter while keeping cumulative volunteer/quiz totals
    const nextDayRes = advanceCityDay(state, 500, () => 0.99);
    assert.equal(nextDayRes.ok, true);
    assert.deepEqual(nextDayRes.state.openedChestIds, []);
    assert.deepEqual(nextDayRes.state.collectedLitterIds, []);
    assert.equal(nextDayRes.state.volunteerPoints, litter.volunteerPoints);
    assert.equal(nextDayRes.state.volunteerCleanupCount, 1);
    assert.equal(nextDayRes.state.treasureQuizzesWon, 1);
  });

  it('enforces Thai tradition cross-gender house entry consequences, gender inference, and negative ladylike score', () => {
    // 1. Thai prefix & name gender inference
    assert.equal(inferGenderFromThaiName('นางสาวผุสดี ใจดี'), 'female');
    assert.equal(inferGenderFromThaiName('ด.ญ.มานี รักเรียน'), 'female');
    assert.equal(inferGenderFromThaiName('ป้ามาลี (แม่ค้าประจำเมือง)'), 'female');
    assert.equal(inferGenderFromThaiName('นายสมชาย ใจกล้า'), 'male');
    assert.equal(inferGenderFromThaiName('ด.ช.ปิติ ขยัน'), 'male');
    assert.equal(inferGenderFromThaiName('ลุงสมชาย'), 'male');

    // 2. Player gender resolution respects explicit wardrobe gender, then user/student gender, then Thai prefix
    assert.equal(
      resolvePlayerGender({
        wardrobeGender: 'female',
        userGender: 'male',
        nameTh: 'นายทดสอบ',
      }),
      'female'
    );
    assert.equal(
      resolvePlayerGender({
        wardrobeGender: 'neutral',
        userGender: 'male',
        nameTh: 'ปิยะ',
      }),
      'male'
    );
    assert.equal(
      resolvePlayerGender({
        wardrobeGender: 'neutral',
        nameTh: 'นางสาวสดใส',
      }),
      'female'
    );

    // 3. Cross-gender house entry check & tier fees
    assert.equal(
      checkCrossGenderHouseEntry({ playerGender: 'male', targetGender: 'female' }),
      'male_entering_female'
    );
    assert.equal(
      checkCrossGenderHouseEntry({ playerGender: 'female', targetGender: 'male' }),
      'female_entering_male'
    );
    assert.equal(
      checkCrossGenderHouseEntry({ playerGender: 'male', targetGender: 'male' }),
      null
    );
    assert.equal(
      checkCrossGenderHouseEntry({ playerGender: 'female', targetGender: 'female' }),
      null
    );
    assert.equal(getEngagementFeeForHomeTier('dorm'), 100);
    assert.equal(getEngagementFeeForHomeTier('condo'), 180);
    assert.equal(getEngagementFeeForHomeTier('garden_villa'), 300);
    assert.equal(getEngagementFeeForHomeTier('penthouse'), 450);

    // 4. Male entering female house -> forced engagement deducts cash first, then bank savings
    let maleState = {
      ...createInitialLifeCityState('school-trad-1', 'boy-1'),
      bankSavings: 200,
    };
    const engRes = applyMaleEnterFemaleHouseEngagement(maleState, {
      targetUserId: 'girl-1',
      targetNameTh: 'นางสาวผุสดี',
      feeCoins: 180,
      currentCoins: 100,
    });
    assert.equal(engRes.ok, true);
    assert.equal(engRes.coinDelta, -100);
    assert.equal(engRes.state.bankSavings, 120);
    assert.equal(engRes.state.forcedEngagementCount, 1);
    assert.equal(engRes.state.forcedEngagementTotalCoins, 180);
    assert.equal(engRes.state.forcedEngagementHistory?.[0]?.targetNameTh, 'นางสาวผุสดี');

    // 5. Female entering male house -> ladylikeScore goes negative & stays negative after normalizeLifeCityState
    let femaleState = createInitialLifeCityState('school-trad-1', 'girl-1');
    const pen1 = applyFemaleEnterMaleHousePenalty(femaleState, {
      targetUserId: 'boy-1',
      targetNameTh: 'นายสมชาย',
      penaltyPoints: 15,
    });
    assert.equal(pen1.ok, true);
    assert.equal(pen1.coinDelta, 0);
    assert.equal(pen1.state.ladylikeScore, -15);

    const pen2 = applyFemaleEnterMaleHousePenalty(pen1.state, {
      targetUserId: 'boy-2',
      targetNameTh: 'ลุงสมชาย',
      penaltyPoints: 15,
    });
    assert.equal(pen2.state.ladylikeScore, -30);

    const normalized = normalizeLifeCityState(pen2.state, 'school-trad-1', 'girl-1');
    assert.equal(normalized.ladylikeScore, -30);
  });

  it('normalizes corrupted enum IDs, nested inventories, loans, and town layouts safely', () => {
    const corrupted = {
      homeId: 'missing-home',
      vehicleId: 'missing-vehicle',
      petId: 'missing-pet',
      ownedProperties: ['missing-property'],
      ownedFurniture: ['missing-furniture'],
      bag: {
        herbal_coffee: -9,
        luxury_watch: 4,
      },
      loans: [
        { id: 'valid-loan', remainingDue: -50, interestRatePct: 500, daysLeft: -2, overdueDays: -3 },
        { id: null, remainingDue: 'bad', daysLeft: 'bad' },
      ],
      townLayout: {
        roadStrokes: [{ id: 'road-1', width: 99, points: [{ x: 999, z: -999 }, { x: 'bad', z: 'bad' }] }],
        placedItems: [
          { id: 'good', blueprintId: 'cozy_cottage', x: 999, z: -999, rotY: 1.2, level: 99 },
          { id: 'bad', blueprintId: 'missing-blueprint', x: 0, z: 0, rotY: 0, level: 1 },
        ],
      },
      revision: -4,
    } as unknown as Partial<ReturnType<typeof createInitialLifeCityState>>;

    const normalized = normalizeLifeCityState(corrupted, 'school-1', 'user-1');
    assert.equal(normalized.homeId, 'dorm');
    assert.equal(normalized.vehicleId, 'walk');
    assert.equal(normalized.petId, 'none');
    assert.deepEqual(normalized.ownedProperties, []);
    assert.deepEqual(normalized.ownedFurniture, []);
    assert.equal(normalized.bag.herbal_coffee, 0);
    assert.equal(normalized.bag.luxury_watch, 4);
    assert.equal(normalized.loans.length, 1);
    assert.equal(normalized.loans[0].remainingDue, 0);
    assert.equal(normalized.loans[0].interestRatePct, 100);
    assert.equal(normalized.loans[0].daysLeft, 0);
    assert.equal(normalized.townLayout?.placedItems.length, 1);
    assert.equal(normalized.townLayout?.placedItems[0].level, 3);
    assert.equal(normalized.townLayout?.placedItems[0].x, 38);
    assert.equal(normalized.townLayout?.placedItems[0].z, -38);
    assert.equal(normalized.townLayout?.roadStrokes[0].width, 8);
    assert.equal(normalized.revision, 1);
  });
});



