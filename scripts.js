const textToType = document.getElementById('text-to-type');
const userInput = document.getElementById('user-input');
const wpmValue = document.getElementById('wpm-value');
const accuracyValue = document.getElementById('accuracy-value');
const resultsContainer = document.getElementById('results-container');
const restartButton = document.getElementById('restart-button');
const nextButton = document.getElementById('next-button');
const menuButton = document.getElementById('menu-button');
const menuContent = document.getElementById('menu-content');
const easyMode = document.getElementById('easy-mode');
const mediumMode = document.getElementById('medium-mode');
const hardMode = document.getElementById('hard-mode');
const timeDisplay = document.getElementById('time-display');
const progressBar = document.getElementById('progress-bar');
const milestone50 = document.getElementById('milestone-50');
const dailyChallengeBanner = document.getElementById('daily-challenge-banner');
const dailyChallengeResult = document.getElementById('daily-challenge-result');
const leftMenu = document.getElementById('left-menu');
const toggleLeftMenu = document.getElementById('toggle-left-menu');
const closeLeftMenu = document.getElementById('close-left-menu');
const bestWpm = document.getElementById('best-wpm');
const testsCount = document.getElementById('tests-count');
const avgAccuracy = document.getElementById('avg-accuracy');
const totalTime = document.getElementById('total-time');
const profileName = document.getElementById('profile-name');
const profileLevel = document.getElementById('profile-level');

const STORAGE_KEY = 'typingTestStats';
let soundEnabled = localStorage.getItem('soundEnabled') === 'true';
const keySound = new Audio('https://www.soundjay.com/buttons/sounds/button-10.mp3');
const errorSound = new Audio('https://www.soundjay.com/buttons/sounds/button-21.mp3');

const sampleTexts = {
    easy: [
        "The quick brown fox jumps over the lazy dog with a swift leap across the grassy field.",
        "Pack my box with five dozen liquor jugs, then place them carefully on the shelf by the door.",
        "How much wood would a woodchuck chuck if a woodchuck could chuck wood and not tire?",
        "Silly Sally swiftly shooed seven silly sheep through the field, making sure none got lost or strayed."
    ],
    medium: [
        "How razorback-jumping frogs can level six piqued gymnasts with incredible skill and precision, especially when they need to land on the highest platforms.",
        "Amazingly few discotheques provide jukeboxes that play all the songs you love and cherish, bringing back memories of past dances and music-filled nights.",
        "Zany yellow jackets waxed a big jeep for kids quickly, driving down a winding road where the trees seemed to whisper secrets of the past.",
        "Two lazy dogs slept soundly under the big tree near the fence, basking in the warm sunlight while birds chirped softly above them in the branches.",
        "The weather today is cold, but the sun is shining brightly, making it an unusual sight for the time of year, as the frost melts away slowly.",
        "A sharp wind blew through the forest, causing the leaves to scatter everywhere as the storm approached, darkening the sky and bringing with it an eerie stillness in the air that was felt deep in the bones.",
        "The giant mountain loomed in the distance, its peak hidden in the misty clouds that hung ominously above, as if concealing secrets that only the bravest adventurers dared to uncover with each passing day and daring step.",
        "The city streets were bustling with life, yet a sense of mystery hung in the air as if everyone had a secret, and every corner held an untold story waiting to unfold, just beyond the reach of ordinary eyes and inquisitive minds.",
        "The old library stood at the edge of the town, its ancient oak doors creaking open as the wind howled through the empty halls, a silent witness to the countless stories that had been read and forgotten within its walls over the years, waiting for the next curious visitor.",
        "After hours of driving through the barren desert, the group finally stumbled upon a small oasis, where the shimmering water provided a fleeting glimpse of hope before the relentless heat of the sun took over once more, overwhelming their senses with its intensity and leaving them longing for relief."
    ],
    hard: [
        "Jovial jock drives big Ford quiz taxi, as the crowd watches in admiration and awe, cheering loudly from the sidelines while he speeds through the streets.",
        "Grumpy wizards make toxic brew for the evil Queen and Jack, who seek vengeance on the one who betrayed them long ago under the light of the full moon.",
        "Twelve crazy zebras fought a big monster with ferocity and zeal, without hesitation, running and leaping with determination, ready to defend their home at any cost.",
        "The six slippery snails slid swiftly southward while staying in formation, moving with precision as the thick fog began to roll in, cloaking the path ahead.",
        "Under the blazing sun, fourteen hefty foxes swiftly jumped over high fences, their tails trailing behind like comets in the night sky, as the cool breeze from the distant mountains filled the air.",
        "The majestic eagle soared high above the rugged cliffs, casting a shadow over the vast, desolate desert below as the winds howled through the canyon like wolves on a hunt, echoing off the walls of the canyon as if calling to one another.",
        "In the darkened alleyways, a group of mysterious figures huddled around a glowing map, plotting their next great adventure in an ancient, forgotten city that had been lost for centuries, its secrets buried beneath layers of time.",
        "The ancient city was abandoned centuries ago, its towering stone walls now crumbled into ruins, covered by an overgrowth of vines and moss, yet its stories remained hidden deep within the earth, waiting to be uncovered by the bravest of explorers with a thirst for discovery and a will to conquer the unknown.",
        "A massive storm surged through the open ocean, its monstrous waves crashing against the sides of the ship as the crew scrambled to secure the rigging, knowing that they had only moments before the tempest would swallow them whole, leaving no trace behind in the vast, unforgiving waters of the sea, where no man had ever sailed before.",
        "The sprawling, futuristic metropolis glittered under the neon lights, its towering skyscrapers reaching into the sky like silver fingers, while the streets below bustled with a frenetic energy, as people from all walks of life hurried through the maze of interconnected alleys, each corner holding a new mystery or adventure to uncover that could change the future forever."
    ]
};

const punctuationTexts = [
    `Wait... did you hear that?`,
    `Maya asked, "Are we ready?"`,
    `I can't believe it; we finished first!`,
    `Pack these items: pens, paper, and a ruler.`
];

const numberTexts = [
    `At 8:45, bus 27 carried 14 people past 3rd Street.`,
    `Invoice #5842: 6 notebooks at $3.25 each = $19.50.`,
    `The recipe needs 250 g of flour, 2 eggs, and 180 ml of milk.`,
    `Room 204 is on floor 3; take elevator 2 after 9:15.`
];

const dailyChallenges = [
    { type: 'speed', target: 25, prompt: `Type steadily and keep your rhythm as you make each word clear and accurate.` },
    { type: 'accuracy', target: 95, prompt: `Careful fingers win this round: every character matters, so take your time.` },
    { type: 'speed', target: 30, prompt: `A quick, consistent pace comes from relaxed hands and smooth movement across the keyboard.` },
    { type: 'accuracy', target: 98, prompt: `Precision is the goal today; read each phrase closely and avoid small mistakes.` },
    { type: 'speed', target: 35, prompt: `Stay focused from the first letter to the last, and keep your typing flow moving.` },
    { type: 'accuracy', target: 95, prompt: `Accuracy challenge: match every word exactly, including its punctuation and spacing.` },
    { type: 'speed', target: 30, prompt: `Find a comfortable rhythm, keep your eyes on the prompt, and let your fingers follow.` }
];

let difficulty = 'easy';  // Set default difficulty to easy
let startTime;
let timer;
let timerInterval;
let typingStarted = false;
let practiceText = '';
let activeDailyChallenge = null;
let selectedPracticeModes = new Set();
let activePracticeModes = new Set();
let timedLimit = 0;
let timedRemaining = 0;

let personalBests = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');

// Add after other constants
const ACHIEVEMENTS_KEY = 'typingAchievements';
const achievements = {
    speedDemons: [
        { id: 'speed_20', name: 'Quick Fingers', description: 'Reach 20 WPM', icon: '🏃', requirement: wpm => wpm >= 20 },
        { id: 'speed_40', name: 'Speed Demon', description: 'Reach 40 WPM', icon: '⚡', requirement: wpm => wpm >= 40 },
        { id: 'speed_60', name: 'Sonic Typer', description: 'Reach 60 WPM', icon: '🚀', requirement: wpm => wpm >= 60 },
        { id: 'speed_80', name: 'Lightning Hands', description: 'Reach 80 WPM', icon: '⚡', requirement: wpm => wpm >= 80 },
        { id: 'speed_100', name: 'Typing God', description: 'Reach 100 WPM', icon: '👑', requirement: wpm => wpm >= 100 }
    ],
    accuracy: [
        { id: 'accuracy_perfect', name: 'Perfect Run', description: 'Complete a test with 100% accuracy', icon: '✨', requirement: accuracy => accuracy === 100 },
        { id: 'accuracy_95', name: 'Sharp Shooter', description: 'Complete a test with 95%+ accuracy', icon: '🎯', requirement: accuracy => accuracy >= 95 },
        { id: 'accuracy_90_fast', name: 'Precise Speedster', description: 'Complete a test with 90%+ accuracy at 50+ WPM', icon: '⚡', 
            requirement: (accuracy, wpm) => accuracy >= 90 && wpm >= 50 }
    ],
    consistency: [
        { id: 'streak_3', name: 'Hat Trick', description: 'Complete 3 tests in a row with 40+ WPM', icon: '🎩', count: 3, wpmThreshold: 40 },
        { id: 'streak_5', name: 'Consistency King', description: 'Complete 5 tests in a row with 50+ WPM', icon: '👑', count: 5, wpmThreshold: 50 }
    ],
    challenges: [
        { id: 'marathon_typer', name: 'Marathon Typer', description: 'Type for over 60 minutes total', icon: '🏃‍♂️', requirement: time => time >= 3600 },
        { id: 'night_owl', name: 'Night Owl', description: 'Complete a test between midnight and 4 AM', icon: '🦉', 
            requirement: () => {
                const hour = new Date().getHours();
                return hour >= 0 && hour < 4;
            }
        },
        { id: 'early_bird', name: 'Early Bird', description: 'Complete a test between 5 AM and 8 AM', icon: '🐦', 
            requirement: () => {
                const hour = new Date().getHours();
                return hour >= 5 && hour < 8;
            }
        }
    ],
    difficulty: [
        { id: 'master_easy', name: 'Easy Master', description: 'Get 50+ WPM on all easy texts', icon: '🎓', completed: false },
        { id: 'master_medium', name: 'Medium Master', description: 'Get 45+ WPM on all medium texts', icon: '🏆', completed: false },
        { id: 'master_hard', name: 'Hard Master', description: 'Get 40+ WPM on all hard texts', icon: '👑', completed: false }
    ],
    elite: [
        { id: 'elite_speed_120', name: 'Velocity Crown', description: 'Reach 120 WPM in a completed test', icon: '💎', tier: 'elite', requirement: wpm => wpm >= 120 },
        { id: 'elite_speed_150', name: 'Overclocked', description: 'Reach 150 WPM in a completed test', icon: '⚡', tier: 'elite', requirement: wpm => wpm >= 150 },
        { id: 'elite_precision', name: 'Surgical Precision', description: 'Reach 90+ WPM with at least 99% accuracy', icon: '🎯', tier: 'elite', requirement: (wpm, accuracy) => wpm >= 90 && accuracy >= 99 },
        { id: 'elite_hard_speed', name: 'Hard-Mode Champion', description: 'Reach 80+ WPM on hard difficulty', icon: '🔥', tier: 'elite', requirement: wpm => difficulty === 'hard' && wpm >= 80 },
        { id: 'elite_hard_perfect', name: 'Flawless on Hard', description: 'Complete a hard test with 100% accuracy', icon: '👑', tier: 'elite', requirement: (wpm, accuracy) => difficulty === 'hard' && accuracy === 100 },
        { id: 'elite_century', name: 'Century Club', description: 'Complete 100 typing tests', icon: '🏅', tier: 'elite', requirement: () => userStats.testsCompleted >= 100 },
        { id: 'elite_marathon', name: 'Ten-Hour Typist', description: 'Accumulate 10 hours of typing practice', icon: '⏳', tier: 'elite', requirement: () => userStats.totalTime >= 36000 }
    ]
};

const TITLE_COLLECTION = [
    { id: 'learner', rank: 0, name: 'Learner', icon: '🌱', difficulty: 'Starter', style: 'starter', description: 'Your typing journey begins here.', always: true },
    { id: 'focus_scout', rank: 1, name: 'Focus Scout', icon: '🧭', difficulty: 'Focus modes', style: 'special', description: 'Earn 1 achievement in a focused practice mode.', difficultyKey: 'special', minDifficulty: 1 },
    { id: 'mode_specialist', rank: 2, name: 'Mode Specialist', icon: '🧩', difficulty: 'Focus modes', style: 'special', description: 'Earn 3 achievements in focused practice modes.', difficultyKey: 'special', minDifficulty: 3 },
    { id: 'focus_virtuoso', rank: 3, name: 'Focus Virtuoso', icon: '🎼', difficulty: 'Focus modes', style: 'special', description: 'Earn 5 achievements in focused practice modes.', difficultyKey: 'special', minDifficulty: 5 },
    { id: 'key_scout', rank: 4, name: 'Key Scout', icon: '🔎', difficulty: 'Easy', style: 'easy', description: 'Earn an achievement on Easy.', difficultyKey: 'easy', minDifficulty: 1 },
    { id: 'keystroke_adept', rank: 5, name: 'Keystroke Adept', icon: '⌨️', difficulty: 'Easy', style: 'easy', description: 'Earn 2 achievements on Easy.', difficultyKey: 'easy', minDifficulty: 2 },
    { id: 'word_weaver', rank: 6, name: 'Word Weaver', icon: '🪡', difficulty: 'Easy', style: 'easy', description: 'Earn 3 achievements on Easy.', difficultyKey: 'easy', minDifficulty: 3 },
    { id: 'easy_ace', rank: 7, name: 'Easy Ace', icon: '🥉', difficulty: 'Easy', style: 'easy', description: 'Earn 5 achievements on Easy.', difficultyKey: 'easy', minDifficulty: 5 },
    { id: 'rhythm_seeker', rank: 8, name: 'Rhythm Seeker', icon: '🎵', difficulty: 'Medium', style: 'medium', description: 'Earn an achievement on Medium.', difficultyKey: 'medium', minDifficulty: 1 },
    { id: 'precision_scribe', rank: 9, name: 'Precision Scribe', icon: '🖋️', difficulty: 'Medium', style: 'medium', description: 'Earn 2 achievements on Medium.', difficultyKey: 'medium', minDifficulty: 2 },
    { id: 'flow_architect', rank: 10, name: 'Flow Architect', icon: '🌊', difficulty: 'Medium', style: 'medium', description: 'Earn 3 achievements on Medium.', difficultyKey: 'medium', minDifficulty: 3 },
    { id: 'medium_virtuoso', rank: 11, name: 'Medium Virtuoso', icon: '🥈', difficulty: 'Medium', style: 'medium', description: 'Earn 5 achievements on Medium.', difficultyKey: 'medium', minDifficulty: 5 },
    { id: 'iron_fingertips', rank: 12, name: 'Iron Fingertips', icon: '🛡️', difficulty: 'Hard', style: 'hard', description: 'Earn an achievement on Hard.', difficultyKey: 'hard', minDifficulty: 1 },
    { id: 'storm_scribe', rank: 13, name: 'Storm Scribe', icon: '⛈️', difficulty: 'Hard', style: 'hard', description: 'Earn 2 achievements on Hard.', difficultyKey: 'hard', minDifficulty: 2 },
    { id: 'nightmare_breaker', rank: 14, name: 'Nightmare Breaker', icon: '🌋', difficulty: 'Hard', style: 'hard', description: 'Earn 3 achievements on Hard.', difficultyKey: 'hard', minDifficulty: 3 },
    { id: 'hard_sovereign', rank: 15, name: 'Hard Sovereign', icon: '🥇', difficulty: 'Hard', style: 'hard', description: 'Earn 5 achievements on Hard.', difficultyKey: 'hard', minDifficulty: 5 },
    { id: 'limit_breaker', rank: 16, name: 'Limit Breaker', icon: '💠', difficulty: 'Elite', style: 'elite', description: 'Earn 1 Elite achievement.', minElite: 1 },
    { id: 'apex_typist', rank: 17, name: 'Apex Typist', icon: '🦅', difficulty: 'Elite', style: 'elite', description: 'Earn 2 Elite achievements.', minElite: 2 },
    { id: 'velocity_monarch', rank: 18, name: 'Velocity Monarch', icon: '⚡', difficulty: 'Elite', style: 'elite', description: 'Earn 4 Elite achievements.', minElite: 4 },
    { id: 'transcendent_keymaster', rank: 19, name: 'Transcendent Keymaster', icon: '👑', difficulty: 'Elite', style: 'elite', description: 'Earn 6 Elite achievements.', minElite: 6 }
];

let userAchievements = JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY) || '{"unlocked": [], "streakData": {"count": 0, "lastWpm": 0}}');
if (!Array.isArray(userAchievements.unlocked)) userAchievements.unlocked = [];
if (!userAchievements.difficultyByAchievement) userAchievements.difficultyByAchievement = {};
if (!Array.isArray(userAchievements.earnedTitles)) userAchievements.earnedTitles = [];
userAchievements.earnedTitles = userAchievements.earnedTitles.filter(id => id !== 'achievement_keeper');
userAchievements.unlocked.forEach(id => {
    if (!userAchievements.difficultyByAchievement[id]) {
        userAchievements.difficultyByAchievement[id] = 'legacy';
    }
});

// Add after other constants
const charactersValue = document.getElementById('characters-value');
const timeValue = document.getElementById('time-value');
const resultsAchievements = document.getElementById('results-achievements');

// Add after other constants
const currentWpm = document.getElementById('current-wpm');
const currentAccuracy = document.getElementById('current-accuracy');

// Add after other constants
function checkAchievements(wpm, accuracy, timeSpent) {
    const newAchievements = [];
    accuracy = parseFloat(accuracy); // Convert accuracy to number to ensure proper comparison
    const unlockAchievement = achievement => {
        newAchievements.push(achievement);
        userAchievements.unlocked.push(achievement.id);
        userAchievements.difficultyByAchievement[achievement.id] = difficulty;
    };
    
    // Check speed achievements
    achievements.speedDemons.forEach(achievement => {
        if (!userAchievements.unlocked.includes(achievement.id) && achievement.requirement(wpm)) {
            unlockAchievement(achievement);
        }
    });

    // Check accuracy achievements - fixed comparison
    achievements.accuracy.forEach(achievement => {
        const requirementMet = achievement.id === 'accuracy_90_fast' ?
            achievement.requirement(accuracy, wpm) :
            achievement.requirement(accuracy);
            
        if (!userAchievements.unlocked.includes(achievement.id) && requirementMet) {
            unlockAchievement(achievement);
        }
    });

    // Update streak data
    const streakData = userAchievements.streakData;
    if (wpm >= streakData.lastWpm) {
        streakData.count++;
    } else {
        streakData.count = 1;
    }
    streakData.lastWpm = wpm;

    // Check consistency achievements
    achievements.consistency.forEach(achievement => {
        if (!userAchievements.unlocked.includes(achievement.id) && 
            streakData.count >= achievement.count && 
            wpm >= achievement.wpmThreshold) {
            unlockAchievement(achievement);
        }
    });

    // Check time-based challenges
    achievements.challenges.forEach(achievement => {
        if (!userAchievements.unlocked.includes(achievement.id) && achievement.requirement(userStats.totalTime)) {
            unlockAchievement(achievement);
        }
    });

    achievements.elite.forEach(achievement => {
        if (!userAchievements.unlocked.includes(achievement.id) && achievement.requirement(wpm, accuracy, timeSpent)) {
            unlockAchievement(achievement);
        }
    });

    syncTypingTitles(true);

    // Save achievements
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(userAchievements));

    // Show notifications for new achievements
    if (newAchievements.length > 0) {
        showAchievementNotifications(newAchievements);
    }

    return newAchievements;
}

function getTitleDifficultyCounts() {
    const counts = { easy: 0, medium: 0, hard: 0, special: 0 };
    userAchievements.unlocked.forEach(id => {
        const category = getTitleDifficultyGroup(userAchievements.difficultyByAchievement[id]);
        if (category) counts[category]++;
    });
    return counts;
}

function getTitleDifficultyGroup(difficultyEarned) {
    if (['easy', 'medium', 'hard'].includes(difficultyEarned)) return difficultyEarned;
    return difficultyEarned && difficultyEarned !== 'legacy' ? 'special' : null;
}

function syncTypingTitles(showPromotion) {
    const difficultyCounts = getTitleDifficultyCounts();
    const unlockedIds = new Set(userAchievements.unlocked);
    const eliteCount = achievements.elite.filter(achievement => unlockedIds.has(achievement.id)).length;
    const eligibleTitles = TITLE_COLLECTION.filter(title => title.always ||
        (title.difficultyKey && difficultyCounts[title.difficultyKey] >= title.minDifficulty) ||
        (title.minElite && eliteCount >= title.minElite));
    const previouslyEarned = new Set(userAchievements.earnedTitles);

    eligibleTitles.forEach(title => {
        if (!userAchievements.earnedTitles.includes(title.id)) {
            userAchievements.earnedTitles.push(title.id);
        }
    });
    const validTitleIds = new Set(TITLE_COLLECTION.map(title => title.id));
    userAchievements.earnedTitles = [...new Set(userAchievements.earnedTitles.filter(id => validTitleIds.has(id)))];

    const previousTitle = TITLE_COLLECTION.find(title => title.id === userAchievements.equippedTitleId)
        || TITLE_COLLECTION.find(title => title.id === userAchievements.currentTitleId)
        || TITLE_COLLECTION[0];
    const currentTitle = TITLE_COLLECTION
        .filter(title => userAchievements.earnedTitles.includes(title.id))
        .sort((a, b) => b.rank - a.rank)[0] || TITLE_COLLECTION[0];
    let equippedTitle = TITLE_COLLECTION.find(title =>
        title.id === userAchievements.equippedTitleId && userAchievements.earnedTitles.includes(title.id));
    const newHigherTitleEarned = eligibleTitles.some(title =>
        !previouslyEarned.has(title.id) && title.rank > previousTitle.rank);

    userAchievements.currentTitleId = currentTitle.id;
    if (!equippedTitle || (showPromotion && newHigherTitleEarned)) {
        equippedTitle = currentTitle;
    }
    userAchievements.equippedTitleId = equippedTitle.id;
    userStats.level = equippedTitle.name;
    profileLevel.textContent = `${equippedTitle.icon} ${equippedTitle.name}`;
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(userAchievements));
    localStorage.setItem(STATS_KEY, JSON.stringify(userStats));

    if (showPromotion && equippedTitle.rank > previousTitle.rank) {
        showLevelUpNotification(equippedTitle);
    }

    return {
        currentTitle,
        equippedTitle,
        earnedTitles: TITLE_COLLECTION.filter(title => userAchievements.earnedTitles.includes(title.id))
    };
}

function getTitleRequirementProgress(title) {
    const earnedIds = new Set(userAchievements.unlocked);
    if (title.always) {
        return { progress: 1, target: 1, requirement: 'Starting title, unlocked automatically.', achievements: [] };
    }

    const eligibleAchievements = title.minElite
        ? achievements.elite
        : [...achievements.speedDemons, ...achievements.accuracy, ...achievements.consistency, ...achievements.challenges, ...achievements.elite];
    const earnedAchievements = eligibleAchievements.filter(achievement => {
        if (!earnedIds.has(achievement.id)) return false;
        if (title.minElite) return true;
        return getTitleDifficultyGroup(userAchievements.difficultyByAchievement[achievement.id]) === title.difficultyKey;
    });

    return {
        progress: earnedAchievements.length,
        target: title.minElite || title.minDifficulty,
        requirement: title.minElite
            ? `Earn ${title.minElite} Elite achievements.`
            : `Earn ${title.minDifficulty} achievement${title.minDifficulty === 1 ? '' : 's'} in ${title.difficulty}.`,
        achievements: earnedAchievements,
        eligibleAchievements
    };
}

function renderTitleRoadmap() {
    const earnedTitleIds = new Set(userAchievements.earnedTitles);
    return `
        <section class="title-roadmap-section">
            <div class="title-roadmap-heading">
                <h3>Title rank requirements</h3>
                <p>Achievements count toward the difficulty where you first earn them.</p>
            </div>
            <div class="title-roadmap-list">
                ${TITLE_COLLECTION.map(title => {
                    const details = getTitleRequirementProgress(title);
                    const earned = earnedTitleIds.has(title.id);
                    return `
                        <article class="title-roadmap-card title-glow-${title.style} ${earned ? 'earned' : ''}">
                            <div class="title-roadmap-title">
                                <span class="title-rank-number">RANK ${String(title.rank).padStart(2, '0')}</span>
                                <span class="title-roadmap-difficulty">${title.difficulty}</span>
                                <strong>${title.icon} ${title.name}</strong>
                            </div>
                            <div class="title-roadmap-progress">
                                <span>${details.requirement}</span>
                                <strong>${Math.min(details.progress, details.target)} / ${details.target}</strong>
                            </div>
                            <div class="title-progress-track"><span style="width:${Math.min(100, details.progress / details.target * 100)}%"></span></div>
                            <div class="title-required-achievements">
                                ${details.achievements.length
                                    ? details.achievements.map(achievement => `<span>${achievement.icon} ${achievement.name}</span>`).join('')
                                    : '<span>No achievements credited yet</span>'}
                            </div>
                            ${title.always ? '' : `
                                <details class="title-achievement-requirements">
                                    <summary>View eligible achievements (${details.eligibleAchievements.length})</summary>
                                    <ul>
                                        ${details.eligibleAchievements.map(achievement => {
                                            const earnedDifficulty = userAchievements.difficultyByAchievement[achievement.id];
                                            const countsHere = title.minElite
                                                ? userAchievements.unlocked.includes(achievement.id)
                                                : getTitleDifficultyGroup(earnedDifficulty) === title.difficultyKey;
                                            const status = countsHere
                                                ? `Earned for ${title.difficulty}`
                                                : earnedDifficulty && earnedDifficulty !== 'legacy'
                                                    ? 'Earned in another mode'
                                                    : 'Not earned';
                                            return `
                                                <li class="${countsHere ? 'counts-toward-title' : ''}">
                                                    <span>${achievement.icon} ${achievement.name}</span>
                                                    <small>${achievement.description}</small>
                                                    <em>${status}</em>
                                                </li>
                                            `;
                                        }).join('')}
                                    </ul>
                                </details>
                            `}
                            ${earned ? '<span class="title-earned-mark">TITLE EARNED</span>' : ''}
                        </article>
                    `;
                }).join('')}
            </div>
        </section>
    `;
}

function showAchievementNotifications(newAchievements) {
    newAchievements.forEach((achievement, index) => {
        setTimeout(() => {
            const notification = document.createElement('div');
            notification.className = `achievement-notification achievement-unlock ${achievement.tier === 'elite' ? 'elite-achievement-notification' : ''}`;
            notification.innerHTML = `
                <div class="achievement-icon">${achievement.icon}</div>
                <div class="achievement-info">
                    <div class="achievement-unlock-title">${achievement.tier === 'elite' ? 'ELITE ACHIEVEMENT UNLOCKED!' : 'Achievement Unlocked! 🎉'}</div>
                    <div class="achievement-name">${achievement.name}</div>
                    <div class="achievement-description">${achievement.description}</div>
                </div>
            `;
            document.body.appendChild(notification);

            // Play achievement sound if enabled
            if (soundEnabled) {
                const achievementSound = new Audio('https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3');
                achievementSound.play();
            }

            gsap.fromTo(notification, 
                { x: 300, opacity: 0 },
                { 
                    duration: 0.5, 
                    x: 0, 
                    opacity: 1, 
                    ease: "elastic.out(1, 0.7)",
                    onComplete: () => {
                        setTimeout(() => {
                            gsap.to(notification, {
                                duration: 0.5,
                                x: 300,
                                opacity: 0,
                                ease: "back.in(1.7)",
                                onComplete: () => notification.remove()
                            });
                        }, 4000);
                    }
                }
            );

            // Update achievement in panel if it's open
            const achievementItem = document.querySelector(`.achievement-item[data-id="${achievement.id}"]`);
            if (achievementItem) {
                achievementItem.classList.remove('locked');
                achievementItem.classList.add('unlocked', 'golden');
                gsap.from(achievementItem, {
                    duration: 0.5,
                    scale: 1.1,
                    brightness: 1.5,
                    ease: "elastic.out(1, 0.7)"
                });
            }
        }, index * 1500); // Stagger notifications
    });
}

menuButton.addEventListener('click', () => {
    menuContent.classList.toggle('hidden');
});

easyMode.addEventListener('click', () => {
    setDifficulty('easy');
    startTest();
});

mediumMode.addEventListener('click', () => {
    setDifficulty('medium');
    startTest();
});

hardMode.addEventListener('click', () => {
    setDifficulty('hard');
    startTest();
});

document.getElementById('timed-mode').addEventListener('change', (e) => {
    timedLimit = Number(e.target.value);
    timedRemaining = timedLimit;
    localStorage.setItem('timedLimit', String(timedLimit));
    startTest();
});

function setDifficulty(level) {
    activeDailyChallenge = null;
    activePracticeModes.clear();
    selectedPracticeModes.clear();
    dailyChallengeBanner.classList.add('hidden');
    difficulty = level;
    const randomText = sampleTexts[difficulty][Math.floor(Math.random() * sampleTexts[difficulty].length)];
    practiceText = randomText;
    renderWordHighlighting('');
    updatePracticeModeSelection();
}

function getDailyChallenge() {
    const today = new Date().toISOString().slice(0, 10);
    const dayIndex = Math.floor(Date.parse(`${today}T00:00:00Z`) / 86400000);
    return { ...dailyChallenges[dayIndex % dailyChallenges.length], date: today };
}

function getWeakKeyPracticeText() {
    const weakKeys = getWeakKeys();
    const source = Object.values(sampleTexts).flat();
    const ranked = source
        .filter(text => weakKeys.length === 0 || weakKeys.some(key => text.toLowerCase().includes(key)))
        .sort((a, b) => {
            const score = text => weakKeys.reduce((sum, key) => sum + (text.toLowerCase().includes(key) ? 1 : 0), 0);
            return score(b) - score(a);
        });
    return ranked[Math.floor(Math.random() * ranked.length)] || source[0];
}

function buildPracticePrompt(modes) {
    const promptParts = [];
    const dailyChallenge = modes.has('daily') ? getDailyChallenge() : null;
    if (dailyChallenge) promptParts.push(dailyChallenge.prompt);
    if (modes.has('weak')) promptParts.push(getWeakKeyPracticeText());
    if (modes.has('punctuation')) {
        promptParts.push(punctuationTexts[Math.floor(Math.random() * punctuationTexts.length)]);
    }
    if (modes.has('numbers')) {
        promptParts.push(numberTexts[Math.floor(Math.random() * numberTexts.length)]);
    }
    return { text: promptParts.join(' '), dailyChallenge };
}

function updateDailyChallengeBanner() {
    if (!activeDailyChallenge) {
        dailyChallengeBanner.classList.add('hidden');
        return;
    }
    const targetText = activeDailyChallenge.type === 'speed'
        ? `Target: ${activeDailyChallenge.target} WPM`
        : `Target: ${activeDailyChallenge.target}% accuracy`;
    const alreadyCompleted = userStats.dailyChallengeDate === activeDailyChallenge.date;
    dailyChallengeBanner.textContent = `Daily Challenge · ${targetText}${alreadyCompleted ? ' · Completed today — try to beat your run!' : ''}`;
    dailyChallengeBanner.classList.remove('hidden');
}

function updatePracticeModeSelection() {
    if (typeof settingsPanel === 'undefined') return;
    const modeButtons = settingsPanel.querySelectorAll('[data-practice-mode]');
    modeButtons.forEach(button => {
        const selected = selectedPracticeModes.has(button.dataset.practiceMode);
        button.setAttribute('aria-pressed', String(selected));
    });
    const startButton = settingsPanel.querySelector('#start-practice-modes');
    const clearButton = settingsPanel.querySelector('#clear-practice-modes');
    if (startButton) startButton.disabled = selectedPracticeModes.size === 0;
    if (clearButton) clearButton.disabled = selectedPracticeModes.size === 0;
}

function startSelectedPractice() {
    if (selectedPracticeModes.size === 0) return;
    activePracticeModes = new Set(selectedPracticeModes);
    const modes = [...activePracticeModes].sort();
    const prompt = buildPracticePrompt(activePracticeModes);
    practiceText = prompt.text;
    activeDailyChallenge = prompt.dailyChallenge;
    difficulty = modes.length === 1 ? modes[0] : `practice-${modes.join('-')}`;
    updateDailyChallengeBanner();
    renderWordHighlighting('');
    menuContent.classList.add('hidden');
    settingsPanel.classList.add('hidden');
    leftMenu.classList.add('-translate-x-full');
    gsap.to(resultsContainer, { duration: 0.25, opacity: 0, display: 'none' });
    startTest();
}

function setCustomPractice(text) {
    const cleaned = text.trim().replace(/\s+/g, ' ');
    if (!cleaned) return;
    activeDailyChallenge = null;
    activePracticeModes.clear();
    selectedPracticeModes.clear();
    dailyChallengeBanner.classList.add('hidden');
    difficulty = 'custom';
    practiceText = cleaned;
    renderWordHighlighting('');
    updatePracticeModeSelection();
    menuContent.classList.add('hidden');
    startTest();
}

function startTest() {
    userInput.value = '';
    userInput.disabled = false;
    userInput.focus();
    clearInterval(timer);
    clearInterval(timerInterval);
    typingStarted = false;
    timedRemaining = timedLimit;
    timeDisplay.textContent = timedLimit ? formatCountdown(timedRemaining) : "00:00";
    updateProgressBar(0);
    dailyChallengeResult.textContent = '';
    dailyChallengeResult.classList.add('hidden');
    dailyChallengeResult.classList.remove('passed', 'failed');
    renderWordHighlighting('');
}

function startTimer() {
    let seconds = 0;
    let minutes = 0;

    timerInterval = setInterval(() => {
        seconds++;
        if (seconds === 60) {
            seconds = 0;
            minutes++;
        }
        if (timedLimit) {
            timedRemaining = Math.max(0, timedRemaining - 1);
            timeDisplay.textContent = formatCountdown(timedRemaining);
            if (timedRemaining === 0) endTest();
        } else {
            timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
    }, 1000);
}

function formatCountdown(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
}

// Modify updateWPM function
function updateWPM() {
    const elapsedSeconds = Math.max((Date.now() - startTime) / 1000, 1);
    const wordsTyped = userInput.value.length / 5;
    const wpm = (wordsTyped / (elapsedSeconds / 60)).toFixed(2);
    currentWpm.textContent = wpm;  // Update real-time display
    wpmValue.textContent = wpm;    // Update for final results
}

// Add real-time accuracy calculation
function updateRealTimeStats() {
    if (!typingStarted) return;
    
    // Update accuracy
    const accuracy = calculateAccuracy();
    currentAccuracy.textContent = accuracy;
    
    // Update WPM
    updateWPM();
}

function endTest() {
    if (userInput.disabled || !typingStarted) return;
    clearInterval(timer);
    clearInterval(timerInterval);
    userInput.disabled = true;
    
    const wpm = parseFloat(wpmValue.textContent);
    const accuracy = calculateAccuracy();
    const timeSpent = (new Date() - startTime) / 1000;
    const characterCount = userInput.value.length;
    const completedPrompt = userInput.value.length >= practiceText.length;
    let dailyChallengePassed = false;

    if (activeDailyChallenge) {
        dailyChallengePassed = completedPrompt && (activeDailyChallenge.type === 'speed'
            ? wpm >= activeDailyChallenge.target
            : parseFloat(accuracy) >= activeDailyChallenge.target);
        if (dailyChallengePassed) {
            userStats.dailyChallengeDate = activeDailyChallenge.date;
        }
        dailyChallengeResult.textContent = dailyChallengePassed
            ? `Daily challenge complete! You reached ${activeDailyChallenge.type === 'speed' ? `${wpm.toFixed(1)} WPM` : `${accuracy}% accuracy`}.`
            : `Daily challenge not completed. ${completedPrompt ? 'Try again to reach the target.' : 'Finish the full prompt to qualify.'}`;
        dailyChallengeResult.classList.remove('hidden', 'passed', 'failed');
        dailyChallengeResult.classList.add(dailyChallengePassed ? 'passed' : 'failed');
    } else {
        dailyChallengeResult.classList.add('hidden');
    }
    
    // Update all result values
    wpmValue.textContent = wpm.toFixed(1);
    accuracyValue.textContent = accuracy;
    charactersValue.textContent = characterCount;
    timeValue.textContent = formatTime(timeSpent);
    
    showMisspelledWords();
    savePersonalBest(difficulty, wpm, accuracy);
    updateStats(wpm, accuracy, timeSpent);
    
    // Check and display achievements
    const newAchievements = checkAchievements(wpm, accuracy, timeSpent);
    displayResultsAchievements(newAchievements);
    
    gsap.to(resultsContainer, { 
        duration: 0.5, 
        opacity: 1, 
        display: 'block',
        onComplete: () => {
            // Animate stats cards one by one
            gsap.from('.stat-card', {
                duration: 0.4,
                y: 20,
                opacity: 0,
                stagger: 0.1
            });
        }
    });
}

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

function displayResultsAchievements(newAchievements) {
    resultsAchievements.innerHTML = '';
    if (newAchievements.length === 0) {
        resultsAchievements.innerHTML = '<p class="text-gray-400">No new achievements this time. Keep practicing!</p>';
        return;
    }
    
    newAchievements.forEach(achievement => {
        const achievementEl = document.createElement('div');
        achievementEl.className = `achievement-badge bg-gray-600 rounded-full px-3 py-1 flex items-center gap-2 ${achievement.tier === 'elite' ? 'elite-achievement-badge' : ''}`;
        achievementEl.innerHTML = `
            <span class="achievement-icon">${achievement.icon}</span>
            ${achievement.tier === 'elite' ? '<span class="achievement-tier">ELITE</span>' : ''}
            <span class="achievement-name text-sm">${achievement.name}</span>
        `;
        resultsAchievements.appendChild(achievementEl);
    });
}

function calculateAccuracy() {
    const typedText = userInput.value.trim().split(/\s+/);
    const originalText = textToType.textContent.trim().split(/\s+/);
    const correctWords = typedText.filter((word, idx) => word === originalText[idx]).length;
    return ((correctWords / originalText.length) * 100).toFixed(2);
}

function showMisspelledWords() {
    const typedText = userInput.value.trim().split(/\s+/);
    const originalText = textToType.textContent.trim().split(/\s+/);
    textToType.innerHTML = originalText.map((word, idx) => {
        if (word !== typedText[idx]) {
            return `<span class="misspelled">${word}</span>`;
        }
        return word;
    }).join(' ');
}

function updateProgressBar(progress) {
    progressBar.style.width = `${progress}%`;

    if (progress >= 50) {
        milestone50.classList.remove('hidden');
    } else {
        milestone50.classList.add('hidden');
    }
}

function renderWordHighlighting(typedValue) {
    if (!practiceText) {
        practiceText = textToType.textContent;
    }
    if (localStorage.getItem('wordHighlighting') !== 'true') {
        textToType.textContent = practiceText;
        return;
    }
    const words = practiceText.split(/(\s+)/);
    let characterPosition = 0;
    textToType.innerHTML = words.map(part => {
        if (/^\s+$/.test(part)) {
            characterPosition += part.length;
            return part;
        }
        const start = characterPosition;
        const end = start + part.length;
        let className = '';
        if (typedValue.length > start) {
            if (typedValue.length >= end) {
                className = typedValue.substring(start, end) === part ? 'word-complete' : 'word-misspelled';
            } else if (start === typedValue.length - typedValue.trimStart().length + practiceText.indexOf(part)) {
                className = 'word-active';
            } else if (typedValue.length > start) {
                className = 'word-active';
            }
        } else if (start === typedValue.length) {
            className = 'word-active';
        }
        characterPosition = end;
        return `<span class="${className}">${part}</span>`;
    }).join('');
}

function getWeakKeys() {
    const keyErrors = userStats.keyErrors || {};
    return Object.entries(keyErrors)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([key]) => key);
}

// Modify userInput event listener
userInput.addEventListener('input', (e) => {
    if (!typingStarted) {
        startTime = new Date();
        typingStarted = true;
        timer = setInterval(updateRealTimeStats, 1000);
        startTimer();
    }
    
    // Update immediately for responsive feel
    updateRealTimeStats();
    renderWordHighlighting(userInput.value);
    
    const typedLength = userInput.value.length;
    const totalLength = textToType.textContent.length;
    const progress = (typedLength / totalLength) * 100;
    updateProgressBar(progress);

    if (userInput.value.length >= practiceText.length) {
        endTest();
    }

    if (soundEnabled) {
        const isCorrect = e.target.value[e.target.value.length - 1] === 
            textToType.textContent[e.target.value.length - 1];
        if (e.inputType === 'insertText') {
            if (isCorrect) {
                keySound.currentTime = 0;
                keySound.play();
            } else {
                errorSound.currentTime = 0;
                errorSound.play();
            }
        }
    }

    validateInput(userInput.value, textToType.textContent);
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && document.activeElement === userInput &&
        localStorage.getItem('allowBackspace') === 'false') {
        e.preventDefault();
    }

    if (e.key.length === 1 && typingStarted && document.activeElement === userInput) {
        const expected = practiceText[userInput.value.length];
        if (expected && e.key.toLowerCase() !== expected.toLowerCase()) {
            if (!userStats.keyErrors) userStats.keyErrors = {};
            userStats.keyErrors[expected.toLowerCase()] = (userStats.keyErrors[expected.toLowerCase()] || 0) + 1;
            localStorage.setItem(STATS_KEY, JSON.stringify(userStats));
            updateDailyGoalDisplay();
        }
    }
    const key = document.createElement('div');
    key.textContent = e.key.toUpperCase();
    key.className = 'key-press';
    key.style.left = `${e.clientX}px`;
    key.style.top = `${e.clientY}px`;
    document.body.appendChild(key);

    gsap.to(key, { duration: 1, y: -100, opacity: 0, onComplete: () => key.remove() });

});

// Add touch-based support for typing
userInput.addEventListener('touchstart', (e) => {
    if (!typingStarted) {
        startTime = new Date();
        typingStarted = true;
        timer = setInterval(updateWPM, 1000);
        startTimer();
    }
});

restartButton.addEventListener('click', () => {
    gsap.to(resultsContainer, { duration: 0.5, opacity: 0, display: 'none' });
    startTest();
});

nextButton.addEventListener('click', () => {
    gsap.to(resultsContainer, { duration: 0.5, opacity: 0, display: 'none' });
    moveToNextSentence();
    startTest();
});

function moveToNextSentence() {
    if (activePracticeModes.size > 0) {
        const prompt = buildPracticePrompt(activePracticeModes);
        practiceText = prompt.text;
        activeDailyChallenge = prompt.dailyChallenge;
        updateDailyChallengeBanner();
    } else if (difficulty === 'custom') {
        return;
    } else {
        const texts = sampleTexts[difficulty];
        if (!texts) return;
        practiceText = texts[Math.floor(Math.random() * texts.length)];
    }
    renderWordHighlighting('');
}

function savePersonalBest(difficulty, wpm, accuracy) {
    if (!personalBests[difficulty] || wpm > personalBests[difficulty].wpm) {
        personalBests[difficulty] = { wpm, accuracy, date: new Date().toISOString() };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(personalBests));
        showPersonalBestAlert();
    }
}

function showPersonalBestAlert() {
    const alert = document.createElement('div');
    alert.className = 'personal-best-alert';
    alert.textContent = '🏆 New Personal Best!';
    document.body.appendChild(alert);
    gsap.to(alert, { 
        duration: 0.5, 
        opacity: 1, 
        y: -20,
        onComplete: () => {
            setTimeout(() => {
                gsap.to(alert, { 
                    duration: 0.5, 
                    opacity: 0, 
                    y: -40,
                    onComplete: () => alert.remove()
                });
            }, 2000);
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    timedLimit = Number(localStorage.getItem('timedLimit') || 0);
    const timedSelect = document.getElementById('timed-mode');
    if (timedSelect) {
        timedSelect.value = String(timedLimit);
    }

    setDifficulty('easy');  // Set default difficulty to easy
    startTest();

    // Initialize sound toggle
    const soundToggle = document.getElementById('sound-toggle');
    soundToggle.checked = soundEnabled;
    soundToggle.addEventListener('change', (e) => {
        soundEnabled = e.target.checked;
        localStorage.setItem('soundEnabled', soundEnabled);
    });

    // Initialize personal bests display
    updatePersonalBestsDisplay();
    
    // Initialize stats display
    bestWpm.textContent = userStats.bestWpm.toFixed(0);
    testsCount.textContent = userStats.testsCompleted;
    avgAccuracy.textContent = userStats.testsCompleted ? 
        (userStats.totalAccuracy / userStats.testsCompleted).toFixed(1) + '%' : '0%';
    totalTime.textContent = Math.round(userStats.totalTime / 60) + ' min';
    profileLevel.textContent = userStats.level;
    syncTypingTitles(false);
    updateDailyGoalDisplay();
});

function updatePersonalBestsDisplay() {
    ['easy', 'medium', 'hard'].forEach(level => {
        const pb = personalBests[level];
        const display = document.getElementById(`pb-${level}`);
        if (pb) {
            display.textContent = `${pb.wpm} WPM`;
        }
    });
}

// Enhance input validation with real-time feedback
function validateInput(input, target) {
    const isCorrect = input === target.substring(0, input.length);
    userInput.classList.toggle('correct', isCorrect);
    userInput.classList.toggle('incorrect', !isCorrect);
    return isCorrect;
}

const STATS_KEY = 'typingTestStats';
let userStats = JSON.parse(localStorage.getItem(STATS_KEY) || JSON.stringify({
    testsCompleted: 0,
    totalAccuracy: 0,
    bestWpm: 0,
    totalWpm: 0,
    avgWpm: 0,
    totalTime: 0,
    level: 'Learner',
    keyErrors: {},
    dailyGoal: 5,
    streak: 0,
    lastPracticeDate: '',
    dailyDate: '',
    dailyTests: 0,
    history: []
}));

toggleLeftMenu.addEventListener('click', () => {
    leftMenu.classList.toggle('-translate-x-full');
});

closeLeftMenu.addEventListener('click', () => {
    leftMenu.classList.add('-translate-x-full');
});

// Add click handler to close menu when clicking outside
document.addEventListener('click', (e) => {
    if (!leftMenu.contains(e.target) && !toggleLeftMenu.contains(e.target)) {
        leftMenu.classList.add('-translate-x-full');
    }
});

function showLevelUpNotification(level) {
    const notification = document.createElement('div');
    notification.className = `level-up-notification ${level.style === 'elite' ? 'top-title-unlock' : ''}`;
    notification.innerHTML = `
        <div class="level-icon">${level.icon}</div>
        <div class="level-info">
            <div class="level-title">Title Unlocked!</div>
            <div class="level-name">You are now a ${level.name}</div>
        </div>
    `;
    document.body.appendChild(notification);

    gsap.fromTo(notification,
        { y: 50, opacity: 0 },
        { 
            duration: 0.5, 
            y: 0, 
            opacity: 1, 
            ease: "back.out(1.7)",
            onComplete: () => {
                setTimeout(() => {
                    gsap.to(notification, {
                        duration: 0.5,
                        y: -50,
                        opacity: 0,
                        ease: "back.in(1.7)",
                        onComplete: () => notification.remove()
                    });
                }, 3000);
            }
        }
    );
}

// Modify updateStats function
function updateStats(wpm, accuracy, timeSpent) {
    // Update test count and total time
    userStats.testsCompleted++;
    userStats.totalTime += timeSpent;
    if (!userStats.keyErrors) userStats.keyErrors = {};
    if (!userStats.dailyGoal) userStats.dailyGoal = 5;

    const today = new Date().toISOString().slice(0, 10);
    if (userStats.dailyDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayKey = yesterday.toISOString().slice(0, 10);
        if (userStats.lastPracticeDate === yesterdayKey) {
            userStats.streak = (userStats.streak || 0) + 1;
        } else if (userStats.lastPracticeDate !== today) {
            userStats.streak = 1;
        }
        userStats.dailyDate = today;
        userStats.dailyTests = 0;
    }
    userStats.dailyTests = (userStats.dailyTests || 0) + 1;
    userStats.lastPracticeDate = today;
    
    // Update accuracy tracking
    userStats.totalAccuracy += parseFloat(accuracy);
    userStats.avgAccuracy = (userStats.totalAccuracy / userStats.testsCompleted).toFixed(1);
    
    // Update WPM tracking
    if (wpm > userStats.bestWpm) {
        userStats.bestWpm = wpm;
    }
    
    // Calculate average WPM
    if (!userStats.totalWpm) userStats.totalWpm = 0;
    userStats.totalWpm += wpm;
    userStats.avgWpm = (userStats.totalWpm / userStats.testsCompleted).toFixed(1);
    if (!Array.isArray(userStats.history)) userStats.history = [];
    userStats.history.push({
        wpm: parseFloat(wpm.toFixed(1)),
        accuracy: parseFloat(parseFloat(accuracy).toFixed(1)),
        difficulty,
        date: new Date().toISOString()
    });
    userStats.history = userStats.history.slice(-20);

    // Update display
    bestWpm.textContent = userStats.bestWpm.toFixed(0);
    testsCount.textContent = userStats.testsCompleted;
    avgAccuracy.textContent = userStats.avgAccuracy + '%';
    totalTime.textContent = formatTimePretty(userStats.totalTime);

    localStorage.setItem(STATS_KEY, JSON.stringify(userStats));
    updateDailyGoalDisplay();
}

function formatTimePretty(seconds) {
    if (seconds < 60) return Math.round(seconds) + ' sec';
    if (seconds < 3600) return Math.round(seconds / 60) + ' min';
    return Math.round(seconds / 3600 * 10) / 10 + ' hr';
}

function updateDailyGoalDisplay() {
    const today = new Date().toISOString().slice(0, 10);
    if (userStats.dailyDate !== today) {
        userStats.dailyTests = 0;
    }
    const target = userStats.dailyGoal || 5;
    const count = userStats.dailyTests || 0;
    const streak = document.getElementById('daily-streak');
    const goalCount = document.getElementById('daily-goal-count');
    const goalTarget = document.getElementById('daily-goal-target');
    const goalProgress = document.getElementById('daily-goal-progress');
    if (streak) streak.textContent = `${userStats.streak || 0} day${(userStats.streak || 0) === 1 ? '' : 's'}`;
    if (goalCount) goalCount.textContent = count;
    if (goalTarget) goalTarget.textContent = target;
    if (goalProgress) goalProgress.style.width = `${Math.min(100, count / target * 100)}%`;
}

// Add achievements panel handling
const achievementsButton = document.querySelector('.nav-links button:nth-child(2)');
const achievementsPanel = document.createElement('div');
achievementsPanel.className = 'achievements-panel hidden';
document.body.appendChild(achievementsPanel);

const titlesPanel = document.createElement('div');
titlesPanel.className = 'achievements-panel titles-panel hidden';
document.body.appendChild(titlesPanel);

achievementsButton.addEventListener('click', () => {
    updateAchievementsPanel();
    achievementsPanel.classList.toggle('hidden');
    titlesPanel.classList.add('hidden');
    closeFeaturePanels();
    leftMenu.classList.add('-translate-x-full');
});

document.getElementById('titles-menu-button').addEventListener('click', () => {
    updateTitlesPanel();
    titlesPanel.classList.remove('hidden');
    achievementsPanel.classList.add('hidden');
    closeFeaturePanels();
    leftMenu.classList.add('-translate-x-full');
});

function updateAchievementsPanel() {
    syncTypingTitles(false);
    const standardAchievements = [
        ...achievements.speedDemons,
        ...achievements.accuracy,
        ...achievements.consistency,
        ...achievements.challenges,
        ...achievements.difficulty
    ];
    const renderAchievement = achievement => `
        <div class="achievement-item ${userAchievements.unlocked.includes(achievement.id) ? 'unlocked golden' : 'locked'} ${achievement.tier === 'elite' ? 'elite-achievement' : ''}"
             data-id="${achievement.id}">
            <div class="achievement-icon">${achievement.icon}</div>
            <div class="achievement-details">
                ${achievement.tier === 'elite' ? '<span class="achievement-tier">ELITE CHALLENGE</span>' : ''}
                <div class="achievement-name">${achievement.name}</div>
                <div class="achievement-description">${achievement.description}</div>
            </div>
            <div class="achievement-status">
                ${userAchievements.unlocked.includes(achievement.id)
                    ? '<span class="status-unlocked">✓</span>'
                    : '<span class="status-locked">🔒</span>'}
            </div>
        </div>
    `;

    achievementsPanel.innerHTML = `
        <div class="achievements-content">
            <div class="achievements-header">
                <h2>Achievements</h2>
                <button class="close-achievements">×</button>
            </div>
            ${renderTitleRoadmap()}
            <section class="achievements-section">
                <h3>Milestones</h3>
                <div class="achievements-grid">
                    ${standardAchievements.map(renderAchievement).join('')}
                </div>
            </section>
            <section class="achievements-section elite-section">
                <div class="elite-section-heading">
                    <h3><i class="fas fa-crown mr-2"></i>Elite Challenges</h3>
                    <span>Rare achievements for exceptional runs</span>
                </div>
                <div class="achievements-grid">
                    ${achievements.elite.map(renderAchievement).join('')}
                </div>
            </section>
        </div>
    `;

    const closeButton = achievementsPanel.querySelector('.close-achievements');
    closeButton.addEventListener('click', () => {
        achievementsPanel.classList.add('hidden');
    });
}

function updateTitlesPanel() {
    const { equippedTitle, earnedTitles } = syncTypingTitles(false);
    titlesPanel.innerHTML = `
        <div class="achievements-content">
            <div class="achievements-header">
                <div>
                    <h2>Title Wardrobe</h2>
                    <p class="text-sm text-gray-400">Equip any title you've earned.</p>
                </div>
                <button class="close-achievements" aria-label="Close titles">×</button>
            </div>
            <div class="title-showcase title-glow-${equippedTitle.style}">
                <span class="title-showcase-label">EQUIPPED · ${equippedTitle.difficulty}</span>
                <strong>${equippedTitle.icon} ${equippedTitle.name}</strong>
                <p>${equippedTitle.description}</p>
            </div>
            <div class="earned-title-grid">
                ${earnedTitles.map(title => `
                    <article class="earned-title-card title-glow-${title.style} ${title.id === equippedTitle.id ? 'current' : ''}" data-title-id="${title.id}">
                        <span class="earned-title-difficulty">${title.difficulty}</span>
                        <strong>${title.icon} ${title.name}</strong>
                        <small>${title.description}</small>
                        <button class="title-equip-button" data-title-id="${title.id}" ${title.id === equippedTitle.id ? 'disabled' : ''}>
                            ${title.id === equippedTitle.id ? 'Equipped' : 'Equip title'}
                        </button>
                    </article>
                `).join('')}
            </div>
        </div>
    `;

    titlesPanel.querySelector('.close-achievements').addEventListener('click', () => {
        titlesPanel.classList.add('hidden');
    });
    titlesPanel.querySelectorAll('.title-equip-button:not(:disabled)').forEach(button => {
        button.addEventListener('click', () => equipTitle(button.dataset.titleId));
    });
}

function equipTitle(titleId) {
    const title = TITLE_COLLECTION.find(item => item.id === titleId && userAchievements.earnedTitles.includes(item.id));
    if (!title) return;

    userAchievements.equippedTitleId = title.id;
    userStats.level = title.name;
    profileLevel.textContent = `${title.icon} ${title.name}`;
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(userAchievements));
    localStorage.setItem(STATS_KEY, JSON.stringify(userStats));
    updateTitlesPanel();
}

const progressPanel = document.createElement('div');
progressPanel.id = 'progress-panel';
progressPanel.className = 'feature-panel hidden';
document.body.appendChild(progressPanel);

const settingsPanel = document.createElement('div');
settingsPanel.id = 'settings-panel';
settingsPanel.className = 'feature-panel hidden';
document.body.appendChild(settingsPanel);

function closeFeaturePanels() {
    progressPanel.classList.add('hidden');
    settingsPanel.classList.add('hidden');
}

function createKeyboardHeatmap() {
    const keyErrors = userStats.keyErrors || {};
    const maxErrors = Math.max(1, ...Object.values(keyErrors));
    const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
    return rows.map(row => `
        <div class="keyboard-row">
            ${row.split('').map(key => {
                const count = keyErrors[key] || 0;
                const intensity = count ? Math.max(0.18, count / maxErrors) : 0;
                return `<span class="heat-key" style="--heat:${intensity}" title="${key.toUpperCase()}: ${count} errors">${key.toUpperCase()}<small>${count}</small></span>`;
            }).join('')}
        </div>
    `).join('');
}

function openProgressPanel() {
    closeFeaturePanels();
    achievementsPanel.classList.add('hidden');
    titlesPanel.classList.add('hidden');

    const history = Array.isArray(userStats.history) ? userStats.history : [];
    const maxWpm = Math.max(40, ...history.map(entry => entry.wpm));
    const chart = history.length
        ? history.slice(-10).map((entry, index) => `
            <div class="progress-bar-column" title="${entry.wpm} WPM - ${entry.difficulty}">
                <div class="bar" style="height:${Math.max(6, entry.wpm / maxWpm * 120)}px"></div>
                <span>${history.length - 10 + index + 1 > 0 ? history.length - 10 + index + 1 : index + 1}</span>
            </div>
        `).join('')
        : '<p class="text-gray-400 w-full text-center self-center">Complete a test to begin your journey.</p>';

    progressPanel.innerHTML = `
        <div class="feature-panel-header">
            <div>
                <h2><i class="fas fa-chart-line mr-2 text-blue-400"></i>Typing Progress</h2>
                <p class="text-sm text-gray-400">Your recent performance at a glance</p>
            </div>
            <button class="feature-close" aria-label="Close progress">×</button>
        </div>
        <div class="progress-summary">
            <div class="progress-stat"><span>Personal Best</span><strong>${Math.round(userStats.bestWpm)} WPM</strong></div>
            <div class="progress-stat"><span>Average Speed</span><strong>${userStats.avgWpm || 0} WPM</strong></div>
            <div class="progress-stat"><span>Accuracy</span><strong>${userStats.testsCompleted ? (userStats.totalAccuracy / userStats.testsCompleted).toFixed(1) : 0}%</strong></div>
            <div class="progress-stat"><span>Practice Time</span><strong>${formatTimePretty(userStats.totalTime)}</strong></div>
        </div>
        <div class="progress-bars-header mt-5 mb-1">
            <strong>Recent speed</strong>
            <span class="text-xs text-gray-400">Last ${Math.min(history.length, 10)} tests</span>
        </div>
        <div class="progress-chart">${chart}</div>
        <div class="progress-bars-header mt-5 mb-2">
            <strong>Weak-key heatmap</strong>
            <span class="text-xs text-gray-400">Darker keys need more practice</span>
        </div>
        <div class="keyboard-heatmap">${createKeyboardHeatmap()}</div>
    `;

    progressPanel.classList.remove('hidden');
    progressPanel.querySelector('.feature-close').addEventListener('click', () => progressPanel.classList.add('hidden'));
}

function openSettingsPanel() {
    closeFeaturePanels();
    achievementsPanel.classList.add('hidden');
    titlesPanel.classList.add('hidden');
    const accent = localStorage.getItem('typingAccent') || 'blue';
    const zenMode = localStorage.getItem('zenMode') === 'true';
    const liveStats = localStorage.getItem('liveStats') !== 'false';
    const wordHighlighting = localStorage.getItem('wordHighlighting') === 'true';
    const allowBackspace = localStorage.getItem('allowBackspace') !== 'false';

    settingsPanel.innerHTML = `
        <div class="feature-panel-header">
            <div>
                <h2><i class="fas fa-sliders-h mr-2 text-purple-400"></i>Typing Settings</h2>
                <p class="text-sm text-gray-400">Make your practice space your own</p>
            </div>
            <button class="feature-close" aria-label="Close settings">×</button>
        </div>
        <section class="practice-mode-section">
            <div class="practice-mode-heading">
                <h3>Practice modes</h3>
                <p>Select any combination, then start them together. Daily Challenge targets apply to the whole prompt.</p>
            </div>
            <div class="practice-mode-grid">
                <button id="weak-mode" class="practice-mode-button" data-practice-mode="weak" aria-pressed="${selectedPracticeModes.has('weak')}">
                    <i class="fas fa-bullseye"></i>
                    <span><strong>Weak-Key Practice</strong><small>Work on tricky keys</small></span>
                </button>
                <button id="punctuation-mode" class="practice-mode-button" data-practice-mode="punctuation" aria-pressed="${selectedPracticeModes.has('punctuation')}">
                    <i class="fas fa-quote-right"></i>
                    <span><strong>Punctuation Practice</strong><small>Practice symbols and punctuation</small></span>
                </button>
                <button id="numbers-mode" class="practice-mode-button" data-practice-mode="numbers" aria-pressed="${selectedPracticeModes.has('numbers')}">
                    <i class="fas fa-hashtag"></i>
                    <span><strong>Number Practice</strong><small>Build speed with digits</small></span>
                </button>
                <button id="daily-challenge-mode" class="practice-mode-button daily" data-practice-mode="daily" aria-pressed="${selectedPracticeModes.has('daily')}">
                    <i class="fas fa-calendar-check"></i>
                    <span><strong>Daily Challenge</strong><small>Try today's rotating goal</small></span>
                </button>
            </div>
            <div class="practice-mode-actions">
                <button id="start-practice-modes" class="start-practice-modes" ${selectedPracticeModes.size === 0 ? 'disabled' : ''}>Start selected practice</button>
                <button id="clear-practice-modes" class="clear-practice-modes" ${selectedPracticeModes.size === 0 ? 'disabled' : ''}>Clear selection</button>
            </div>
        </section>
        <div class="setting-row">
            <div class="setting-copy"><strong>Interface accent</strong><span>Set the color of progress and highlights</span></div>
            <div class="accent-picker" role="radiogroup" aria-label="Interface accent">
                <button class="accent-swatch ${accent === 'blue' ? 'active' : ''}" data-accent="blue" aria-label="Blue"></button>
                <button class="accent-swatch ${accent === 'violet' ? 'active' : ''}" data-accent="violet" aria-label="Violet"></button>
                <button class="accent-swatch ${accent === 'emerald' ? 'active' : ''}" data-accent="emerald" aria-label="Emerald"></button>
            </div>
        </div>
        <div class="setting-row">
            <div class="setting-copy"><strong>Live stats</strong><span>Show WPM and accuracy while typing</span></div>
            <button class="toggle-control ${liveStats ? 'active' : ''}" id="live-stats-toggle" role="switch" aria-checked="${liveStats}"></button>
        </div>
        <div class="setting-row">
            <div class="setting-copy"><strong>Word highlighting</strong><span>Highlight active, completed, and incorrect words</span></div>
            <button class="toggle-control ${wordHighlighting ? 'active' : ''}" id="word-highlight-toggle" role="switch" aria-checked="${wordHighlighting}"></button>
        </div>
        <div class="setting-row">
            <div class="setting-copy"><strong>Allow corrections</strong><span>Enable Backspace while taking a test</span></div>
            <button class="toggle-control ${allowBackspace ? 'active' : ''}" id="backspace-toggle" role="switch" aria-checked="${allowBackspace}"></button>
        </div>
        <div class="custom-practice-setting">
            <label class="block font-bold mb-2" for="custom-practice-text">Custom practice</label>
            <p class="text-sm text-gray-400 mb-2">Paste your own text to practice</p>
            <textarea id="custom-practice-text" rows="4" class="custom-practice-input w-full rounded border p-3 text-sm" placeholder="Paste your own practice text"></textarea>
            <button id="use-custom-text" class="mt-2 w-full px-3 py-2 rounded bg-blue-500 text-white hover:bg-blue-600">Use Custom Text</button>
        </div>
        <div class="setting-row">
            <div class="setting-copy"><strong>Daily goal</strong><span>Choose your practice target</span></div>
            <select id="daily-goal-select" class="rounded text-black px-2 py-1">
                <option value="3" ${userStats.dailyGoal === 3 ? 'selected' : ''}>3 tests</option>
                <option value="5" ${userStats.dailyGoal === 5 ? 'selected' : ''}>5 tests</option>
                <option value="10" ${userStats.dailyGoal === 10 ? 'selected' : ''}>10 tests</option>
            </select>
        </div>
        <div class="setting-row">
            <div class="setting-copy"><strong>Focus mode</strong><span>Hide the header and menus for focused practice</span></div>
            <button class="toggle-control ${zenMode ? 'active' : ''}" id="zen-mode-toggle" role="switch" aria-checked="${zenMode}"></button>
        </div>
        <button class="reset-progress"><i class="fas fa-trash-alt mr-2"></i>Reset saved progress</button>
    `;

    settingsPanel.classList.remove('hidden');
    settingsPanel.querySelector('.feature-close').addEventListener('click', () => settingsPanel.classList.add('hidden'));
    settingsPanel.querySelectorAll('[data-practice-mode]').forEach(button => {
        button.addEventListener('click', () => {
            const mode = button.dataset.practiceMode;
            if (selectedPracticeModes.has(mode)) {
                selectedPracticeModes.delete(mode);
            } else {
                selectedPracticeModes.add(mode);
            }
            updatePracticeModeSelection();
        });
    });
    settingsPanel.querySelector('#start-practice-modes').addEventListener('click', startSelectedPractice);
    settingsPanel.querySelector('#clear-practice-modes').addEventListener('click', () => {
        selectedPracticeModes.clear();
        updatePracticeModeSelection();
    });

    settingsPanel.querySelectorAll('.accent-swatch').forEach(swatch => {
        swatch.addEventListener('click', () => {
            applyAccent(swatch.dataset.accent);
            settingsPanel.querySelectorAll('.accent-swatch').forEach(item => item.classList.remove('active'));
            swatch.classList.add('active');
        });
    });

    const liveToggle = settingsPanel.querySelector('#live-stats-toggle');
    liveToggle.addEventListener('click', () => {
        const enabled = !liveToggle.classList.contains('active');
        liveToggle.classList.toggle('active', enabled);
        liveToggle.setAttribute('aria-checked', String(enabled));
        localStorage.setItem('liveStats', String(enabled));
        document.getElementById('real-time-stats').classList.toggle('hidden', !enabled);
    });

    const wordHighlightToggle = settingsPanel.querySelector('#word-highlight-toggle');
    wordHighlightToggle.addEventListener('click', () => {
        const enabled = !wordHighlightToggle.classList.contains('active');
        wordHighlightToggle.classList.toggle('active', enabled);
        wordHighlightToggle.setAttribute('aria-checked', String(enabled));
        localStorage.setItem('wordHighlighting', String(enabled));
        renderWordHighlighting(userInput.value);
    });

    const backspaceToggle = settingsPanel.querySelector('#backspace-toggle');
    backspaceToggle.addEventListener('click', () => {
        const enabled = !backspaceToggle.classList.contains('active');
        backspaceToggle.classList.toggle('active', enabled);
        backspaceToggle.setAttribute('aria-checked', String(enabled));
        localStorage.setItem('allowBackspace', String(enabled));
    });

    settingsPanel.querySelector('#use-custom-text').addEventListener('click', () => {
        setCustomPractice(settingsPanel.querySelector('#custom-practice-text').value);
        if (settingsPanel.querySelector('#custom-practice-text').value.trim()) {
            settingsPanel.classList.add('hidden');
            leftMenu.classList.add('-translate-x-full');
        }
    });

    const zenToggle = settingsPanel.querySelector('#zen-mode-toggle');
    zenToggle.addEventListener('click', () => {
        const enabled = !zenToggle.classList.contains('active');
        zenToggle.classList.toggle('active', enabled);
        zenToggle.setAttribute('aria-checked', String(enabled));
        localStorage.setItem('zenMode', String(enabled));
        document.body.classList.toggle('zen-mode', enabled);
    });

    settingsPanel.querySelector('#daily-goal-select').addEventListener('change', (e) => {
        userStats.dailyGoal = Number(e.target.value);
        localStorage.setItem(STATS_KEY, JSON.stringify(userStats));
        updateDailyGoalDisplay();
    });

    settingsPanel.querySelector('.reset-progress').addEventListener('click', () => {
        if (!window.confirm('Reset all saved typing progress and personal stats?')) return;
        localStorage.removeItem(STATS_KEY);
        localStorage.removeItem(ACHIEVEMENTS_KEY);
        localStorage.removeItem(STORAGE_KEY);
        window.location.reload();
    });
}

function applyAccent(accent) {
    document.body.classList.remove('accent-violet', 'accent-emerald');
    if (accent === 'violet') document.body.classList.add('accent-violet');
    if (accent === 'emerald') document.body.classList.add('accent-emerald');
    localStorage.setItem('typingAccent', accent);
}

document.getElementById('progress-menu-button').addEventListener('click', openProgressPanel);
document.getElementById('settings-menu-button').addEventListener('click', openSettingsPanel);

applyAccent(localStorage.getItem('typingAccent') || 'blue');
document.body.classList.toggle('zen-mode', localStorage.getItem('zenMode') === 'true');
document.getElementById('real-time-stats').classList.toggle('hidden', localStorage.getItem('liveStats') === 'false');
