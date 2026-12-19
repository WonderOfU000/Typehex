import {
    authReady,
    currentSession,
    getCurrentUserData,
    saveUserData,
    resetUserData
} from './auth.js';
import { submitSoloPersonalBest, submitTypingResult } from './competition-api.js';
import { FEATURE_ACHIEVEMENTS, unlockFeatureAchievement } from './feature-achievements.js';

await authReady;
const persistedUserData = getCurrentUserData();

function persistedSetting(key, fallback) {
    const settings = persistedUserData?.settings;
    if (settings && Object.prototype.hasOwnProperty.call(settings, key)) {
        return settings[key] === 'true' || settings[key] === true
            ? 'true'
            : settings[key] === 'false' || settings[key] === false
                ? 'false'
                : String(settings[key]);
    }
    return localStorage.getItem(key) ?? String(fallback);
}

let cloudSaveTimer = null;
let pendingCloudPatch = {};
function scheduleCloudSave(extraPatch = {}) {
    if (!currentSession) return;
    const mergedPatch = { ...pendingCloudPatch, ...extraPatch };
    if (pendingCloudPatch.settings || extraPatch.settings) {
        mergedPatch.settings = {
            ...(pendingCloudPatch.settings || {}),
            ...(extraPatch.settings || {})
        };
    }
    pendingCloudPatch = mergedPatch;
    clearTimeout(cloudSaveTimer);
    cloudSaveTimer = window.setTimeout(async () => {
        const patch = pendingCloudPatch;
        pendingCloudPatch = {};
        await saveUserData({
            progress: typeof userStats !== 'undefined' ? userStats : null,
            achievements: typeof userAchievements !== 'undefined' ? userAchievements : null,
            personal_bests: typeof personalBests !== 'undefined' ? personalBests : {},
            ...patch
        });
    }, 250);
}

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

const STORAGE_KEY = 'typingPersonalBests';
let soundEnabled = persistedSetting('soundEnabled', 'false') === 'true';
const savedTypingFeedback = persistedSetting('wordErrorShake', 'false');
let typingFeedbackEnabled = savedTypingFeedback === 'true';
if (savedTypingFeedback === null) {
    localStorage.setItem('wordErrorShake', 'false');
}
let keyPressMarkerEnabled = persistedSetting('keyPressMarker', 'false') === 'true';
const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
let soundContext;

function setSoundEnabled(enabled) {
    soundEnabled = enabled;
    localStorage.setItem('soundEnabled', String(enabled));
    scheduleCloudSave({ settings: { soundEnabled: String(enabled) } });
    const soundToggle = document.getElementById('sound-toggle');
    if (soundToggle) soundToggle.checked = enabled;
    if (enabled) playTone(740, 0.14);
}

function playTone(frequency, duration, waveform = 'sine') {
    if (!AudioContextConstructor) {
        console.warn('Web Audio API is not supported; sound feedback is unavailable.');
        return;
    }

    try {
        soundContext ??= new AudioContextConstructor();
    } catch (error) {
        console.error('Unable to initialize sound feedback.', error);
        return;
    }

    const play = () => {
        const startTime = soundContext.currentTime;
        const oscillator = soundContext.createOscillator();
        const gain = soundContext.createGain();
        oscillator.type = waveform;
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.12, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
        oscillator.connect(gain);
        gain.connect(soundContext.destination);
        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
    };

    if (soundContext.state !== 'running') {
        void soundContext.resume()
            .then(play)
            .catch(error => console.error('Unable to resume sound feedback.', error));
        return;
    }

    play();
}

const sampleTexts = {
    easy: [
        "The small dog ran past the gate.",
        "Soft rain tapped against the roof.",
        "A red kite rose above the trees.",
        "Warm bread rested beside the window.",
        "Bright stars appeared after sunset.",
        "Sam carried a blue bag home.",
        "The train crossed the old bridge.",
        "Green frogs rested near the pond.",
        "Fresh flowers filled the quiet room.",
        "A cool breeze moved the curtains.",
        "The baker opened shop before dawn.",
        "Children laughed beside the fountain.",
        "Clouds moved slowly across the blue sky.",
        "Lee found a smooth stone near the path.",
        "One yellow leaf landed on the bench.",
        "Fresh paint dried beside the garden gate.",
        "The little boat rocked beside the dock.",
        "Morning light reached the kitchen floor.",
        "Two rabbits rested under the apple tree.",
        "A paper plane sailed across the room.",
        "Grandma planted beans in a small pot.",
        "The cat watched birds from the porch.",
        "Cool water flowed over the flat rocks.",
        "Music drifted from the open window."
    ],
    medium: [
        "Mira followed the narrow trail beyond the garden.",
        "A distant bell rang as evening settled over town.",
        "The careful painter mixed blue with a touch of gold.",
        "Wind carried the scent of pine across the lake.",
        "Our paper boat drifted beneath the wooden footbridge.",
        "A patient fox watched the hikers from the ridge.",
        "The old clock kept time through the quiet night.",
        "Clouds gathered quickly above the open market.",
        "A silver key rested inside the folded map.",
        "The village band practiced beneath the hall windows.",
        "Fresh snow softened every sound along the path.",
        "Niko placed each bright shell beside the lantern.",
        "The small museum displayed tools from another century.",
        "At sunrise, the harbor filled with fishing boats.",
        "A warm cup of tea waited near the book.",
        "Before the rain arrived, the neighbors covered their garden chairs.",
        "An orange lantern glowed beside the trail marker.",
        "The mechanic listened closely for a rattle beneath the hood.",
        "During lunch, we planned a route along the coast.",
        "Clouds parted briefly above the crowded station platform.",
        "Her notebook held a careful sketch of the old lighthouse.",
        "Each morning, the baker stacked warm loaves behind the counter.",
        "A narrow footpath connected the orchard to the river road.",
        "Rainwater collected in the stone basin near the entrance.",
        "The guide described how the bridge survived the winter floods.",
        "By afternoon, the market stalls were bright with fresh fruit.",
        "Several musicians tuned their instruments before the final rehearsal."
    ],
    hard: [
        "Curiosity led the cartographer beyond the familiar mountain pass.",
        "Beneath the ice, clear water moved through narrow stone channels.",
        "The astronomer adjusted the lens and recorded another faint signal.",
        "An unexpected detour brought the travelers to a quiet observatory.",
        "Each careful measurement revealed a subtle change in the current.",
        "Lantern light flickered while the old bridge swayed above the gorge.",
        "The engineer traced the fault to a loose copper connection.",
        "Across the valley, distant thunder rolled behind the dark clouds.",
        "A patient archivist uncovered the letter beneath several dusty ledgers.",
        "The expedition paused whenever the trail disappeared beneath loose gravel.",
        "At midnight, the lighthouse beam swept across the restless water.",
        "A precise sequence of movements unlocked the hidden mechanism.",
        "The bronze compass pointed steadily toward the northern ridge.",
        "Although the forecast promised clear skies, mist covered the plateau.",
        "The violinist repeated the difficult passage until every note settled.",
        "A narrow doorway opened into a chamber lined with blue tiles.",
        "The research team compared their observations before drawing a conclusion.",
        "By dawn, the storm had passed beyond the distant headland.",
        "Researchers compared the archived measurements against their revised forecast.",
        "Despite the detour, the caravan reached the observatory before dusk.",
        "The encrypted message contained coordinates for a remote coastal station.",
        "Subtle vibrations traveled through the steel frame during testing.",
        "An intricate mosaic depicted constellations above the ancient harbor.",
        "Precise timing allowed the team to cross the unstable footbridge.",
        "The curator cataloged each artifact before the restoration work began.",
        "Unexpected pressure changes forced the divers to ascend slowly.",
        "Through the telescope, faint rings surrounded the distant planet.",
        "A reliable compass mattered when the trail vanished beneath snowfall.",
        "Engineers reinforced the tunnel where the limestone ceiling had cracked.",
        "The final experiment confirmed a pattern hidden within the earlier readings."
    ]
};

const difficultySentenceCounts = { easy: 2, medium: 4, hard: 7 };
const challengeTargets = {
    easy: { sentences: 2, seconds: 9 },
    medium: { sentences: 5, seconds: 20 },
    hard: { sentences: 7, seconds: 28 }
};

const punctuationTexts = [
    `Wait... did you hear that?`,
    `Maya asked, "Are we ready?"`,
    `I can't believe it; we finished first!`,
    `Pack these items: pens, paper, and a ruler.`,
    `Before you leave, please check the door, lights, and windows.`,
    `The sign said "Open 9:00-5:00," but the shop was closed.`,
    `I wanted to call; however, my phone was out of battery.`,
    `Choose one option (A, B, or C), then press Enter.`,
    `Is this yours? If not, please return it to Alex.`,
    `The note read: "Take a breath - then try again."`,
    `We need apples, bread, tea, and one small cake.`,
    `Don't rush: slow, steady typing is often more accurate.`,
    `She said, "I'll be there soon!" and waved goodbye.`,
    `The path is short - about 2.5 miles - but steep.`
];

const numberTexts = [
    `At 8:45, bus 27 carried 14 people past 3rd Street.`,
    `Invoice #5842: 6 notebooks at $3.25 each = $19.50.`,
    `The recipe needs 250 g of flour, 2 eggs, and 180 ml of milk.`,
    `Room 204 is on floor 3; take elevator 2 after 9:15.`,
    `The team scored 18 points in round 1 and 24 in round 2.`,
    `A 15% discount reduced the $80 price by $12.`,
    `Flight 306 leaves at 14:35 from gate 7.`,
    `Set the timer for 12 minutes, then rest for 3 minutes.`,
    `The box holds 48 cups, packed in groups of 6.`,
    `Please save 2 copies of file 105 before 10:30.`,
    `The trail is 4.8 km long and climbs 320 m.`,
    `At 6:20, 9 guests arrived for the 7:00 show.`,
    `The temperature fell from 21 degrees to 16 degrees overnight.`,
    `Add 125 ml of water and stir for 30 seconds.`
];

const dailyChallenges = [
    { type: 'speed', target: 25, prompt: `Type steadily and keep your rhythm as you make each word clear and accurate.` },
    { type: 'accuracy', target: 95, prompt: `Careful fingers win this round: every character matters, so take your time.` },
    { type: 'speed', target: 30, prompt: `A quick, consistent pace comes from relaxed hands and smooth movement across the keyboard.` },
    { type: 'accuracy', target: 98, prompt: `Precision is the goal today; read each phrase closely and avoid small mistakes.` },
    { type: 'speed', target: 35, prompt: `Stay focused from the first letter to the last, and keep your typing flow moving.` },
    { type: 'accuracy', target: 95, prompt: `Accuracy challenge: match every word exactly, including its punctuation and spacing.` },
    { type: 'speed', target: 30, prompt: `Find a comfortable rhythm, keep your eyes on the prompt, and let your fingers follow.` },
    { type: 'accuracy', target: 96, prompt: `Type with care, keep a steady pace, and give every character your attention.` },
    { type: 'speed', target: 28, prompt: `Relax your shoulders, move smoothly, and let a steady rhythm guide your hands.` },
    { type: 'accuracy', target: 97, prompt: `Take your time with each word; clean, consistent typing is today's goal.` },
    { type: 'speed', target: 32, prompt: `Keep your fingers light and your focus clear as you move through each sentence.` },
    { type: 'accuracy', target: 95, prompt: `Read ahead as you type and aim to finish without sacrificing precision.` },
    { type: 'speed', target: 35, prompt: `Build momentum one word at a time and keep your typing relaxed.` },
    { type: 'accuracy', target: 98, prompt: `Make every keystroke count by staying calm and carefully matching the text.` }
];

const weakKeyTexts = [
    `Practice each letter with a light touch and a steady rhythm.`,
    `The quick explorer packed a jacket before the brisk journey.`,
    `Bright green leaves drifted quietly across the wooden bridge.`,
    `A clever fox jumped over the lazy dog near the river.`,
    `Keep your fingers relaxed while you quickly type each phrase.`,
    `Five brave hikers crossed the rocky ridge before dusk.`,
    `The small squirrel gathered fresh nuts beneath the tall trees.`,
    `Every good practice session builds stronger typing habits.`,
    `A quiet breeze moved the yellow flowers beside the fence.`,
    `Jordan quickly fixed the broken zipper on a green jacket.`,
    `Warm sunlight filled the empty room through the open window.`,
    `The curious child asked why the bright stars flickered.`
];

let difficulty = 'easy';  // Set default difficulty to easy
let startTime;
let timer;
let timerInterval;
let typingStarted = false;
let previousInputValue = '';
let practiceText = '';
let activeDailyChallenge = null;
let selectedPracticeModes = new Set();
let activePracticeModes = new Set();
let timedLimit = 0;
let customTimedLimit = 60;
let timedRemaining = 0;
let activeTimedLimit = 0;
let challengeModeEnabled = persistedSetting('challengeModeEnabled', 'false') === 'true';
let soloLeaderboardModeEnabled = persistedSetting('soloLeaderboardModeEnabled', 'false') === 'true';
let personalBestModeForCurrentRun = soloLeaderboardModeEnabled;
let personalBestRunEligible = false;

const timedModeSelect = document.getElementById('timed-mode');
const customTimedLimitContainer = document.getElementById('custom-timed-limit-container');
const customTimedLimitInput = document.getElementById('custom-timed-limit');
const customTimedLimitHelp = document.getElementById('custom-timed-limit-help');
const challengeModeToggle = document.getElementById('challenge-mode-toggle');
const challengeModeHelp = document.getElementById('challenge-mode-help');
const leaderboardModeToggle = document.getElementById('leaderboard-mode-toggle');
const timedLimitPresets = new Set([0, 5, 10, 15, 30, 60, 300]);
const MAX_TIMED_LIMIT_SECONDS = 3600;

function isValidCustomTimedLimit(seconds) {
    return Number.isInteger(seconds) && seconds >= 1 && seconds <= MAX_TIMED_LIMIT_SECONDS;
}

function saveTimedLimit(seconds, customSeconds = null) {
    timedLimit = seconds;
    localStorage.setItem('timedLimit', String(seconds));
    const settings = { timedLimit: String(seconds) };
    if (customSeconds !== null) {
        customTimedLimit = customSeconds;
        localStorage.setItem('customTimedLimit', String(customSeconds));
        settings.customTimedLimit = String(customSeconds);
    }
    scheduleCloudSave({ settings });
    if (!challengeModeEnabled || !challengeTargets[difficulty]) startTest();
}

function updateTimedLimitControls() {
    const customSelected = timedModeSelect.value === 'custom';
    customTimedLimitContainer.hidden = !customSelected;
    customTimedLimitInput.disabled = isChallengeActive();
}

function isPersonalBestRunEligible() {
    return ['easy', 'medium', 'hard'].includes(difficulty) &&
        !isChallengeActive() &&
        activePracticeModes.size === 0 &&
        !activeDailyChallenge;
}

function buildDifficultyPrompt(level, useChallengeLength = challengeModeEnabled) {
    const sentencePool = [...sampleTexts[level]];
    const sentenceCount = useChallengeLength
        ? challengeTargets[level].sentences
        : difficultySentenceCounts[level];
    const selectedSentences = [];

    for (let index = 0; index < sentenceCount; index++) {
        const randomIndex = Math.floor(Math.random() * sentencePool.length);
        selectedSentences.push(sentencePool.splice(randomIndex, 1)[0]);
    }

    return selectedSentences.join(' ');
}

function isChallengeActive() {
    return challengeModeEnabled && Boolean(challengeTargets[difficulty]);
}

function isPersonalBestModeActive() {
    return personalBestModeForCurrentRun && personalBestRunEligible;
}

function areCorrectionsLocked() {
    return isChallengeActive() || isPersonalBestModeActive();
}

function correctionLockDescription() {
    if (isChallengeActive()) {
        return 'Locked during Challenge mode; your saved preference will be restored afterward.';
    }
    if (isPersonalBestModeActive()) {
        return 'Locked during Leaderboard mode; corrections are disabled for ranked runs.';
    }
    return 'Enable Backspace while taking a test';
}

function updateAllowCorrectionsControl() {
    const backspaceToggle = document.getElementById('backspace-toggle');
    if (!backspaceToggle) return;

    const settingDescription = backspaceToggle.closest('.setting-row').querySelector('.setting-copy span');
    backspaceToggle.disabled = areCorrectionsLocked();
    settingDescription.textContent = correctionLockDescription();
}

function updateChallengeModeControls() {
    const challengeTarget = challengeTargets[difficulty];
    const challengeIsActive = isChallengeActive();

    challengeModeToggle.checked = challengeModeEnabled;
    timedModeSelect.disabled = challengeIsActive;
    updateTimedLimitControls();

    if (challengeIsActive) {
        challengeModeHelp.textContent = `${difficulty[0].toUpperCase()}${difficulty.slice(1)} challenge: ${challengeTarget.sentences} sentences in ${challengeTarget.seconds} seconds. The selected timed-test setting is restored when challenge mode is off.`;
    } else if (challengeModeEnabled) {
        challengeModeHelp.textContent = 'Challenge mode applies to Easy, Medium, and Hard. This practice uses the selected timed-test setting.';
    } else {
        challengeModeHelp.textContent = 'Standard: Easy 2, Medium 4, Hard 7 sentences. Challenge: Easy 2 / 9 sec, Medium 5 / 20 sec, Hard 7 / 28 sec.';
    }

    updateAllowCorrectionsControl();
}

function readPersonalBestsFromLocalStorage() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        return normalizePersonalBests(saved);
    } catch (error) {
        console.error('Unable to read saved personal bests.', error);
        return {};
    }
}

function normalizePersonalBests(saved) {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
    return Object.fromEntries(
        Object.entries(saved).filter(([, best]) =>
            best && Number.isFinite(Number(best.wpm)) && Number(best.wpm) >= 0
        ).map(([level, best]) => [level, { ...best, wpm: Number(best.wpm) }])
    );
}

let personalBests = normalizePersonalBests(
    persistedUserData ? persistedUserData.personal_bests : readPersonalBestsFromLocalStorage()
);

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
    dailyTraining: [
        { id: 'daily_training_50', name: 'Dedicated Daily', description: 'Complete Daily Training for 50 consecutive days', icon: '🌿', tier: 'rare', requirement: streak => streak >= 50 },
        { id: 'daily_training_100', name: 'Unbroken Rhythm', description: 'Complete Daily Training for 100 consecutive days', icon: '🪵', tier: 'rare', requirement: streak => streak >= 100 },
        { id: 'daily_training_150', name: 'Legendary Discipline', description: 'Complete Daily Training for 150 consecutive days', icon: '🏆', tier: 'legendary', requirement: streak => streak >= 150 }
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
    challengeMode: [
        { id: 'challenge_easy_clear', name: 'Easy Countdown', description: 'Clear an Easy challenge before time runs out', icon: '⏱️', requirement: modes => modes.includes('easy') },
        { id: 'challenge_medium_clear', name: 'Steady Under Pressure', description: 'Clear a Medium challenge before time runs out', icon: '🎯', requirement: modes => modes.includes('medium') },
        { id: 'challenge_hard_clear', name: 'Against the Clock', description: 'Clear a Hard challenge before time runs out', icon: '🔥', requirement: modes => modes.includes('hard') },
        { id: 'challenge_all_difficulties', name: 'Clockwork Champion', description: 'Clear Challenge mode on Easy, Medium, and Hard', icon: '🏆', requirement: modes => ['easy', 'medium', 'hard'].every(mode => modes.includes(mode)) }
    ],
    featureModes: [FEATURE_ACHIEVEMENTS.customTime],
    online: [
        FEATURE_ACHIEVEMENTS.globalScore,
        FEATURE_ACHIEVEMENTS.personalBest,
        FEATURE_ACHIEVEMENTS.raceFinish
    ],
    difficulty: [
        { id: 'master_easy', name: 'Easy Master', description: 'Complete an Easy test with 50+ WPM', icon: '🎓', difficulty: 'easy', minimumWpm: 50 },
        { id: 'master_medium', name: 'Medium Master', description: 'Complete a Medium test with 45+ WPM', icon: '🏆', difficulty: 'medium', minimumWpm: 45 },
        { id: 'master_hard', name: 'Hard Master', description: 'Complete a Hard test with 40+ WPM', icon: '👑', difficulty: 'hard', minimumWpm: 40 }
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
    { id: 'transcendent_keymaster', rank: 19, name: 'Transcendent Keymaster', icon: '👑', difficulty: 'Elite', style: 'elite', description: 'Earn 6 Elite achievements.', minElite: 6 },
    { id: 'daily_guardian', rank: 20, name: 'Daily Guardian', icon: '🌿', difficulty: 'Rare', style: 'rare', description: 'Complete Daily Training for 50 consecutive days.', minDailyStreak: 50 },
    { id: 'rhythm_keeper', rank: 21, name: 'Rhythm Keeper', icon: '🪵', difficulty: 'Rare', style: 'rare', description: 'Complete Daily Training for 100 consecutive days.', minDailyStreak: 100 },
    { id: 'legend_of_consistency', rank: 22, name: 'Legend of Consistency', icon: '🏆', difficulty: 'Legendary', style: 'legendary', description: 'Complete Daily Training for 150 consecutive days.', minDailyStreak: 150 },
    { id: 'timekeeper', rank: 23, name: 'Timekeeper', icon: '⏱️', difficulty: 'Custom Time', style: 'special', description: 'Complete a test using a custom time limit.', requiresAchievement: 'custom_time_trial' },
    { id: 'race_finisher', rank: 24, name: 'Race Finisher', icon: '🏁', difficulty: 'Online', style: 'special', description: 'Finish your first multiplayer typing race.', requiresAchievement: 'race_first_finish' },
    { id: 'online_competitor', rank: 25, name: 'Online Competitor', icon: '🌐', difficulty: 'Online', style: 'special', description: 'Earn 2 achievements from online competitions.', minOnline: 2 }
];

let userAchievements = persistedUserData
    ? persistedUserData.achievements || { unlocked: [], streakData: { count: 0, lastWpm: 0 } }
    : JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY) || '{"unlocked": [], "streakData": {"count": 0, "lastWpm": 0}}');
if (!Array.isArray(userAchievements.unlocked)) userAchievements.unlocked = [];
if (!userAchievements.difficultyByAchievement) userAchievements.difficultyByAchievement = {};
if (!Array.isArray(userAchievements.earnedTitles)) userAchievements.earnedTitles = [];
if (!Array.isArray(userAchievements.challengeModesCompleted)) userAchievements.challengeModesCompleted = [];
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
function checkAchievements(wpm, accuracy, timeSpent, completedPrompt) {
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

    // Track consecutive tests at each achievement's required speed independently.
    if (!userAchievements.consistencyStreaks) userAchievements.consistencyStreaks = {};
    achievements.consistency.forEach(achievement => {
        const threshold = achievement.wpmThreshold;
        const streak = wpm >= threshold
            ? (userAchievements.consistencyStreaks[threshold] || 0) + 1
            : 0;
        userAchievements.consistencyStreaks[threshold] = streak;
        if (!userAchievements.unlocked.includes(achievement.id) && streak >= achievement.count) {
            unlockAchievement(achievement);
        }
    });

    achievements.challengeMode.forEach(achievement => {
        if (!userAchievements.unlocked.includes(achievement.id) &&
            achievement.requirement(userAchievements.challengeModesCompleted)) {
            unlockAchievement(achievement);
        }
    });

    achievements.difficulty.forEach(achievement => {
        if (completedPrompt && !userAchievements.unlocked.includes(achievement.id) &&
            difficulty === achievement.difficulty && wpm >= achievement.minimumWpm) {
            unlockAchievement(achievement);
        }
    });

    if (
        timedModeSelect.value === 'custom' &&
        activeTimedLimit === timedLimit &&
        !isChallengeActive()
    ) {
        const customTimeAchievement = unlockFeatureAchievement('customTime', userAchievements);
        if (customTimeAchievement) newAchievements.push(customTimeAchievement);
    }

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
    scheduleCloudSave();

    // Show notifications for new achievements
    if (newAchievements.length > 0) {
        showAchievementNotifications(newAchievements);
    }

    return newAchievements;
}

function awardOnlineAchievement(key) {
    const achievement = unlockFeatureAchievement(key, userAchievements);
    if (!achievement) return;
    syncTypingTitles(true);
    showAchievementNotifications([achievement]);
    scheduleCloudSave();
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
    return difficultyEarned && !['legacy', 'daily_training', 'feature', 'online'].includes(difficultyEarned)
        ? 'special'
        : null;
}

function syncTypingTitles(showPromotion) {
    const difficultyCounts = getTitleDifficultyCounts();
    const unlockedIds = new Set(userAchievements.unlocked);
    const eliteCount = achievements.elite.filter(achievement => unlockedIds.has(achievement.id)).length;
    const onlineAchievementCount = achievements.online.filter(achievement => unlockedIds.has(achievement.id)).length;
    const eligibleTitles = TITLE_COLLECTION.filter(title => title.always ||
        (title.difficultyKey && difficultyCounts[title.difficultyKey] >= title.minDifficulty) ||
        (title.minElite && eliteCount >= title.minElite) ||
        (title.minDailyStreak && (userStats.dailyTrainingStreak || 0) >= title.minDailyStreak) ||
        (title.requiresAchievement && unlockedIds.has(title.requiresAchievement)) ||
        (title.minOnline && onlineAchievementCount >= title.minOnline));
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
    scheduleCloudSave();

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
    if (title.requiresAchievement) {
        const achievement = [...achievements.featureModes, ...achievements.online]
            .find(item => item.id === title.requiresAchievement);
        const earned = Boolean(achievement && earnedIds.has(achievement.id));
        return {
            progress: Number(earned),
            target: 1,
            requirement: `Unlock ${achievement?.name || 'the required feature achievement'}.`,
            achievements: earned ? [achievement] : [],
            eligibleAchievements: achievement ? [achievement] : []
        };
    }
    if (title.minDailyStreak) {
        const streak = userStats.dailyTrainingStreak || 0;
        const earnedAchievements = achievements.dailyTraining.filter(achievement =>
            earnedIds.has(achievement.id) && achievement.requirement(streak));
        return {
            progress: streak,
            target: title.minDailyStreak,
            requirement: `Complete ${title.minDailyStreak} consecutive days of Daily Training.`,
            achievements: earnedAchievements,
            eligibleAchievements: achievements.dailyTraining
        };
    }
    if (title.minOnline) {
        const earnedAchievements = achievements.online.filter(achievement => earnedIds.has(achievement.id));
        return {
            progress: earnedAchievements.length,
            target: title.minOnline,
            requirement: `Earn ${title.minOnline} online competition achievements.`,
            achievements: earnedAchievements,
            eligibleAchievements: achievements.online
        };
    }

    const eligibleAchievements = title.minElite
        ? achievements.elite
        : [...achievements.speedDemons, ...achievements.accuracy, ...achievements.consistency, ...achievements.challenges, ...achievements.challengeMode, ...achievements.difficulty, ...achievements.featureModes, ...achievements.online, ...achievements.elite];
    const earnedAchievements = eligibleAchievements.filter(achievement => {
        if (!earnedIds.has(achievement.id)) return false;
        if (title.minElite) return true;
        return getTitleDifficultyGroup(userAchievements.difficultyByAchievement[achievement.id]) === title.difficultyKey;
    });

    return {
        progress: earnedAchievements.length,
        target: title.minElite || title.minDifficulty || title.minOnline,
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
                                                : title.minOnline
                                                    ? userAchievements.unlocked.includes(achievement.id)
                                                    : title.requiresAchievement
                                                        ? achievement.id === title.requiresAchievement && userAchievements.unlocked.includes(achievement.id)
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

            if (soundEnabled) {
                playTone(880, 0.2);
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

const menuContainer = document.getElementById('menu-container');

document.addEventListener('click', (event) => {
    if (!menuContainer.contains(event.target)) {
        menuContent.classList.add('hidden');
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        menuContent.classList.add('hidden');
    }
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

timedModeSelect.addEventListener('change', (e) => {
    if (e.target.value === 'custom') {
        updateTimedLimitControls();
        const customSeconds = Number(customTimedLimitInput.value);
        if (!isValidCustomTimedLimit(customSeconds)) {
            customTimedLimitInput.value = String(customTimedLimit);
            customTimedLimitHelp.textContent = 'Invalid value; the previous custom time was kept. Choose 1 to 3,600 seconds.';
            timedModeSelect.value = timedLimitPresets.has(timedLimit) ? String(timedLimit) : 'custom';
            updateTimedLimitControls();
            return;
        }
        customTimedLimitHelp.textContent = 'Choose 1 to 3,600 seconds.';
        customTimedLimitInput.removeAttribute('aria-invalid');
        saveTimedLimit(customSeconds, customSeconds);
        return;
    }

    updateTimedLimitControls();
    const seconds = Number(e.target.value);
    saveTimedLimit(seconds);
});

customTimedLimitInput.addEventListener('change', () => {
    const customSeconds = Number(customTimedLimitInput.value);
    if (!isValidCustomTimedLimit(customSeconds)) {
        customTimedLimitInput.value = String(customTimedLimit);
        customTimedLimitHelp.textContent = 'Invalid value; the previous custom time was kept. Choose 1 to 3,600 seconds.';
        customTimedLimitInput.removeAttribute('aria-invalid');
        return;
    }

    customTimedLimitHelp.textContent = 'Choose 1 to 3,600 seconds.';
    customTimedLimitInput.removeAttribute('aria-invalid');
    saveTimedLimit(customSeconds, customSeconds);
});

challengeModeToggle.addEventListener('change', (e) => {
    challengeModeEnabled = e.target.checked;
    localStorage.setItem('challengeModeEnabled', String(challengeModeEnabled));
    scheduleCloudSave({ settings: { challengeModeEnabled: String(challengeModeEnabled) } });
    updateChallengeModeControls();

    if (challengeTargets[difficulty]) {
        practiceText = buildDifficultyPrompt(difficulty);
        renderWordHighlighting('');
    }
    startTest();
});

function setDifficulty(level) {
    activeDailyChallenge = null;
    activePracticeModes.clear();
    selectedPracticeModes.clear();
    dailyChallengeBanner.classList.add('hidden');
    difficulty = level;
    localStorage.setItem('typingDifficulty', level);
    scheduleCloudSave({ settings: { typingDifficulty: level } });
    practiceText = buildDifficultyPrompt(difficulty);
    renderWordHighlighting('');
    updatePracticeModeSelection();
    updateChallengeModeControls();
}

function getUtcDateKey(date = new Date()) {
    return date.toISOString().slice(0, 10);
}

function getPreviousUtcDateKey(dateKey = getUtcDateKey()) {
    const previousDay = new Date(`${dateKey}T00:00:00Z`);
    previousDay.setUTCDate(previousDay.getUTCDate() - 1);
    return getUtcDateKey(previousDay);
}

function getDailyChallenge() {
    const today = getUtcDateKey();
    const dayIndex = Math.floor(Date.parse(`${today}T00:00:00Z`) / 86400000);
    return { ...dailyChallenges[dayIndex % dailyChallenges.length], date: today };
}

function markDailyTrainingComplete() {
    const today = getUtcDateKey();
    if (!userStats.dailyTrainingStreak) userStats.dailyTrainingStreak = 0;
    if (userStats.lastDailyTrainingDate === today) return;

    const yesterdayKey = getPreviousUtcDateKey(today);

    userStats.dailyTrainingStreak = userStats.lastDailyTrainingDate === yesterdayKey
        ? userStats.dailyTrainingStreak + 1
        : 1;
    userStats.lastDailyTrainingDate = today;

    const newAchievements = [];
    achievements.dailyTraining.forEach(achievement => {
        if (!userAchievements.unlocked.includes(achievement.id) &&
            achievement.requirement(userStats.dailyTrainingStreak)) {
            userAchievements.unlocked.push(achievement.id);
            userAchievements.difficultyByAchievement[achievement.id] = 'daily_training';
            newAchievements.push(achievement);
        }
    });

    localStorage.setItem(STATS_KEY, JSON.stringify(userStats));
    syncTypingTitles(true);
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(userAchievements));
    scheduleCloudSave();
    updateDailyGoalDisplay();

    if (newAchievements.length > 0) {
        showAchievementNotifications(newAchievements);
    }
}

function completeDailyGoalIfMet() {
    if (
        userStats.dailyDate === getUtcDateKey() &&
        (userStats.dailyTests || 0) >= (userStats.dailyGoal || 5)
    ) {
        markDailyTrainingComplete();
    }
}

function getWeakKeyPracticeText() {
    const weakKeys = getWeakKeys();
    const source = [...Object.values(sampleTexts).flat(), ...weakKeyTexts];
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
    updateChallengeModeControls();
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
    updateChallengeModeControls();
    menuContent.classList.add('hidden');
    startTest();
}

function startTest() {
    gsap.killTweensOf(resultsContainer);
    resultsContainer.classList.add('hidden');
    resultsContainer.style.removeProperty('display');
    resultsContainer.style.removeProperty('opacity');
    userInput.value = '';
    userInput.disabled = false;
    if (leaderboardModeToggle) leaderboardModeToggle.disabled = false;
    personalBestModeForCurrentRun = soloLeaderboardModeEnabled;
    personalBestRunEligible = isPersonalBestRunEligible();
    updateAllowCorrectionsControl();
    currentWpm.textContent = '0';
    currentAccuracy.textContent = '0';
    wpmValue.textContent = '0.0';
    accuracyValue.textContent = '0.00';
    charactersValue.textContent = '0';
    userInput.focus();
    clearInterval(timer);
    clearInterval(timerInterval);
    typingStarted = false;
    previousInputValue = '';
    activeTimedLimit = challengeModeEnabled && challengeTargets[difficulty]
        ? challengeTargets[difficulty].seconds
        : timedLimit;
    timedRemaining = activeTimedLimit;
    timeDisplay.textContent = activeTimedLimit ? formatCountdown(timedRemaining) : "00:00";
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
        if (activeTimedLimit) {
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
    const accuracyCounts = calculateAccuracyCounts();
    const accuracy = calculateAccuracy(accuracyCounts);
    currentAccuracy.textContent = accuracy;
    
    // Update WPM
    updateWPM();
}

function endTest(reason = '') {
    if (userInput.disabled || !typingStarted) return;
    clearInterval(timer);
    clearInterval(timerInterval);
    userInput.disabled = true;
    if (leaderboardModeToggle) leaderboardModeToggle.disabled = false;
    
    const wpm = parseFloat(wpmValue.textContent);
    const accuracyCounts = calculateAccuracyCounts();
    const accuracy = calculateAccuracy(accuracyCounts);
    const timeSpent = (new Date() - startTime) / 1000;
    const characterCount = userInput.value.length;
    const completedPrompt = userInput.value.length >= practiceText.length;
    const challengeTarget = isChallengeActive() ? challengeTargets[difficulty] : null;
    let dailyChallengePassed = false;
    let challengePassed = false;

    if (activeDailyChallenge) {
        dailyChallengePassed = completedPrompt && (activeDailyChallenge.type === 'speed'
            ? wpm >= activeDailyChallenge.target
            : parseFloat(accuracy) >= activeDailyChallenge.target);
        if (dailyChallengePassed) {
            userStats.dailyChallengeDate = activeDailyChallenge.date;
            markDailyTrainingComplete();
        }
        dailyChallengeResult.textContent = dailyChallengePassed
            ? `Daily challenge complete! You reached ${activeDailyChallenge.type === 'speed' ? `${wpm.toFixed(1)} WPM` : `${accuracy}% accuracy`}.`
            : `Daily challenge not completed. ${completedPrompt ? 'Try again to reach the target.' : 'Finish the full prompt to qualify.'}`;
        dailyChallengeResult.classList.remove('hidden', 'passed', 'failed');
        dailyChallengeResult.classList.add(dailyChallengePassed ? 'passed' : 'failed');
    } else if (challengeTarget) {
        challengePassed = reason !== 'mistake' && completedPrompt && timeSpent <= challengeTarget.seconds;
        dailyChallengeResult.textContent = reason === 'mistake'
            ? 'Challenge failed. One incorrect character ends the match.'
            : challengePassed
                ? `Challenge complete! You finished ${challengeTarget.sentences} sentences in ${timeSpent.toFixed(1)} seconds.`
                : `Challenge not completed. Finish all ${challengeTarget.sentences} sentences within ${challengeTarget.seconds} seconds.`;
        dailyChallengeResult.classList.remove('hidden', 'passed', 'failed');
        dailyChallengeResult.classList.add(challengePassed ? 'passed' : 'failed');
        if (challengePassed && !userAchievements.challengeModesCompleted.includes(difficulty)) {
            userAchievements.challengeModesCompleted.push(difficulty);
        }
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
    updateStats(wpm, accuracy, timeSpent, userInput.value, accuracyCounts);
    const leaderboardStatus = document.getElementById('leaderboard-save-status');
    if (leaderboardStatus) {
        if (personalBestModeForCurrentRun) {
            if (!personalBestRunEligible) {
                leaderboardStatus.textContent = 'Only standard Easy, Medium, and Hard runs count for Personal Bests; this run was not added to either board.';
            } else if (reason === 'mistake' || userInput.value.length === 0) {
                leaderboardStatus.textContent = 'This run was not added to Personal Bests. Finish a standard run without a Challenge-mode mistake.';
            } else {
                leaderboardStatus.textContent = 'Checking your Personal Best…';
                void submitSoloPersonalBest(wpm, accuracy, difficulty).then(isNewBest => {
                    if (isNewBest) awardOnlineAchievement('personalBest');
                    leaderboardStatus.textContent = isNewBest
                        ? 'New Personal Best saved to the community board.'
                        : 'Run complete; your Personal Best remains unchanged.';
                }).catch(error => {
                    console.error('Unable to save the solo result to Personal Bests.', error);
                    leaderboardStatus.textContent = 'Could not save your Personal Best. Check the solo leaderboard migration.';
                });
            }
        } else if (reason === 'mistake' || userInput.value.length === 0) {
            leaderboardStatus.textContent = 'Finish a practice run to submit a leaderboard score.';
        } else {
            leaderboardStatus.textContent = 'Saving score to the global leaderboards…';
            void submitTypingResult(wpm, accuracy).then(() => {
                awardOnlineAchievement('globalScore');
                leaderboardStatus.textContent = 'Score saved to the global leaderboards.';
            }).catch(error => {
                console.error('Unable to save the practice result to the leaderboard.', error);
                leaderboardStatus.textContent = 'Score could not be saved to the global leaderboards.';
            });
        }
    }
    
    // Check and display achievements
    const newAchievements = checkAchievements(wpm, accuracy, timeSpent, completedPrompt);
    displayResultsAchievements(newAchievements);

    resultsContainer.classList.remove('hidden');
    gsap.set(resultsContainer, { display: 'block', opacity: 0 });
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

function calculateAccuracyCounts(typedText = userInput.value, targetText = practiceText) {
    let correctCharacters = 0;
    for (let index = 0; index < typedText.length; index++) {
        if (typedText[index] === targetText[index]) correctCharacters++;
    }
    return { correctCharacters, typedCharacters: typedText.length };
}

function calculateAccuracy(counts = calculateAccuracyCounts()) {
    if (counts.typedCharacters === 0) return '0.00';
    return ((counts.correctCharacters / counts.typedCharacters) * 100).toFixed(2);
}

function escapeHtml(text) {
    return text.replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

function showMisspelledWords() {
    const typedText = userInput.value.trim().split(/\s+/);
    const originalText = textToType.textContent.trim().split(/\s+/);
    textToType.innerHTML = originalText.map((word, idx) => {
        if (word !== typedText[idx]) {
            return `<span class="misspelled">${escapeHtml(word)}</span>`;
        }
        return escapeHtml(word);
    }).join(' ');
}

function updateProgressBar(progress) {
    const percentage = Math.min(100, Math.max(0, Math.round(progress)));
    progressBar.style.width = `${percentage}%`;
    milestone50.textContent = `${percentage}% completed`;
    milestone50.classList.remove('hidden');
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
        return `<span class="${className}">${escapeHtml(part)}</span>`;
    }).join('');
}

function getWeakKeys() {
    const keyErrors = userStats.keyErrors || {};
    return Object.entries(keyErrors)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([key]) => key);
}

function shakeForMistypedCharacter() {
    document.body.classList.remove('screen-shake');
    void document.body.offsetWidth;
    document.body.classList.add('screen-shake');
}

// Modify userInput event listener
userInput.addEventListener('input', (e) => {
    if (!typingStarted) {
        startTime = new Date();
        typingStarted = true;
        if (leaderboardModeToggle) leaderboardModeToggle.disabled = true;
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

    const isTextInsertion = e.inputType?.startsWith('insert');
    const challengeMistake = isChallengeActive() && isTextInsertion &&
        userInput.value !== practiceText.slice(0, userInput.value.length);

    if (typingFeedbackEnabled && isTextInsertion &&
        userInput.value.length > previousInputValue.length) {
        let changedStart = 0;
        while (
            changedStart < previousInputValue.length &&
            previousInputValue[changedStart] === userInput.value[changedStart]
        ) {
            changedStart++;
        }

        let oldSuffix = previousInputValue.length - 1;
        let newSuffix = userInput.value.length - 1;
        while (
            oldSuffix >= changedStart &&
            newSuffix >= changedStart &&
            previousInputValue[oldSuffix] === userInput.value[newSuffix]
        ) {
            oldSuffix--;
            newSuffix--;
        }

        const insertedText = userInput.value.slice(changedStart, newSuffix + 1);
        const hasMistypedCharacter = [...insertedText].some((character, index) =>
            character !== practiceText[changedStart + index]
        );
        if (hasMistypedCharacter) shakeForMistypedCharacter();
    }
    previousInputValue = userInput.value;

    if (soundEnabled) {
        const isCorrect = e.target.value[e.target.value.length - 1] === 
            textToType.textContent[e.target.value.length - 1];
        if (e.inputType?.startsWith('insert')) {
            if (isCorrect) {
                playTone(620, 0.045);
            } else {
                playTone(220, 0.12, 'triangle');
            }
        }
    }

    validateInput(userInput.value, textToType.textContent);

    if (challengeMistake) {
        endTest('mistake');
        return;
    }

    if (userInput.value.length >= practiceText.length) {
        endTest();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && document.activeElement === userInput &&
        (areCorrectionsLocked() || localStorage.getItem('allowBackspace') === 'false')) {
        e.preventDefault();
    }

    if (e.key.length === 1 && document.activeElement === userInput) {
        const expected = practiceText[userInput.value.length];
        if (expected && e.key.toLowerCase() !== expected.toLowerCase()) {
            if (!userStats.keyErrors) userStats.keyErrors = {};
            userStats.keyErrors[expected.toLowerCase()] = (userStats.keyErrors[expected.toLowerCase()] || 0) + 1;
            localStorage.setItem(STATS_KEY, JSON.stringify(userStats));
            updateDailyGoalDisplay();
            scheduleCloudSave();
        }
    }
    if (keyPressMarkerEnabled && e.key.length === 1 && document.activeElement === userInput) {
        const key = document.createElement('div');
        const inputBounds = userInput.getBoundingClientRect();
        key.textContent = e.key.toUpperCase();
        key.className = 'key-press';
        key.style.left = `${inputBounds.left + inputBounds.width / 2 - 20}px`;
        key.style.top = `${inputBounds.top - 42}px`;
        document.body.appendChild(key);

        gsap.to(key, { duration: 1, y: -70, opacity: 0, onComplete: () => key.remove() });
    }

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
        if (!sampleTexts[difficulty]) return;
        practiceText = buildDifficultyPrompt(difficulty);
    }
    renderWordHighlighting('');
}

function savePersonalBest(difficulty, wpm, accuracy) {
    const currentBest = Number(personalBests[difficulty]?.wpm);
    if (Number.isFinite(wpm) && wpm >= 0 &&
        (!Number.isFinite(currentBest) || wpm > currentBest)) {
        personalBests[difficulty] = { wpm, accuracy, date: new Date().toISOString() };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(personalBests));
        updatePersonalBestsDisplay();
        scheduleCloudSave();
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

function initializeTypingApp() {
    const savedTimedLimit = Number(persistedSetting('timedLimit', 0));
    timedLimit = Number.isInteger(savedTimedLimit) && savedTimedLimit >= 0 &&
        savedTimedLimit <= MAX_TIMED_LIMIT_SECONDS ? savedTimedLimit : 0;
    const savedCustomTimedLimit = Number(persistedSetting('customTimedLimit', 60));
    customTimedLimit = isValidCustomTimedLimit(savedCustomTimedLimit)
        ? savedCustomTimedLimit
        : (!timedLimitPresets.has(timedLimit) && isValidCustomTimedLimit(timedLimit) ? timedLimit : 60);
    timedModeSelect.value = timedLimitPresets.has(timedLimit) ? String(timedLimit) : 'custom';
    customTimedLimitInput.value = String(customTimedLimit);
    updateTimedLimitControls();

    if (leaderboardModeToggle) {
        leaderboardModeToggle.checked = soloLeaderboardModeEnabled;
        leaderboardModeToggle.addEventListener('change', event => {
            soloLeaderboardModeEnabled = event.target.checked;
            localStorage.setItem('soloLeaderboardModeEnabled', String(soloLeaderboardModeEnabled));
            scheduleCloudSave({
                settings: { soloLeaderboardModeEnabled: String(soloLeaderboardModeEnabled) }
            });
            if (!typingStarted || userInput.disabled) {
                personalBestModeForCurrentRun = soloLeaderboardModeEnabled;
                personalBestRunEligible = isPersonalBestRunEligible();
            }
            updateAllowCorrectionsControl();
        });
    }

    const savedDifficulty = persistedSetting('typingDifficulty', 'easy');
    setDifficulty(['easy', 'medium', 'hard'].includes(savedDifficulty) ? savedDifficulty : 'easy');
    startTest();

    // Initialize sound toggle
    const soundToggle = document.getElementById('sound-toggle');
    if (soundToggle) {
        soundToggle.checked = soundEnabled;
        soundToggle.addEventListener('change', (e) => {
            setSoundEnabled(e.target.checked);
        });
    }

    // Initialize personal bests display
    updatePersonalBestsDisplay();
    
    // Initialize stats display
    bestWpm.textContent = userStats.bestWpm.toFixed(0);
    testsCount.textContent = userStats.testsCompleted;
    const averageAccuracy = getAverageAccuracy(userStats);
    avgAccuracy.textContent = averageAccuracy === null ? '—' : `${averageAccuracy}%`;
    avgAccuracy.title = averageAccuracy === null
        ? 'Legacy word-based scores cannot be recalculated; accurate tracking starts with the next test.'
        : 'Weighted character accuracy across tests recorded with the current calculation.';
    totalTime.textContent = formatTimePretty(userStats.totalTime);
    profileLevel.textContent = userStats.level;
    syncTypingTitles(false);
    updateDailyGoalDisplay();
}

function updatePersonalBestsDisplay() {
    ['easy', 'medium', 'hard'].forEach(level => {
        const pb = personalBests[level];
        const display = document.getElementById(`pb-${level}`);
        if (display) {
            const wpm = Number(pb?.wpm);
            display.textContent = Number.isFinite(wpm) && wpm >= 0
                ? `${wpm.toFixed(1)} WPM`
                : '--';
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

function getAverageAccuracy(stats) {
    const typed = Number(stats.accuracyTypedCharacters) || 0;
    if (typed === 0) return null;
    const correct = Math.min(typed, Number(stats.accuracyCorrectCharacters) || 0);
    return ((correct / typed) * 100).toFixed(1);
}

const STATS_KEY = 'typingTestStats';
let userStats = persistedUserData
    ? persistedUserData.progress || {
        testsCompleted: 0,
        totalAccuracy: 0,
        bestWpm: 0,
        totalWpm: 0,
        avgWpm: 0,
        totalTime: 0,
        totalWordsTyped: 0,
        accuracyVersion: 2,
        accuracyCorrectCharacters: 0,
        accuracyTypedCharacters: 0,
        level: 'Learner',
        keyErrors: {},
        dailyGoal: 5,
        streak: 0,
        lastPracticeDate: '',
        dailyDate: '',
        dailyTests: 0,
        dailyTrainingStreak: 0,
        lastDailyTrainingDate: '',
        history: []
    }
    : JSON.parse(localStorage.getItem(STATS_KEY) || JSON.stringify({
    testsCompleted: 0,
    totalAccuracy: 0,
    bestWpm: 0,
    totalWpm: 0,
    avgWpm: 0,
    totalTime: 0,
    totalWordsTyped: 0,
    level: 'Learner',
    keyErrors: {},
    dailyGoal: 5,
    streak: 0,
    lastPracticeDate: '',
    dailyDate: '',
    dailyTests: 0,
    dailyTrainingStreak: 0,
    lastDailyTrainingDate: '',
    history: []
}));

if (!Number.isFinite(userStats.dailyTrainingStreak)) userStats.dailyTrainingStreak = 0;
if (typeof userStats.lastDailyTrainingDate !== 'string') userStats.lastDailyTrainingDate = '';
if (userStats.accuracyVersion !== 2) {
    userStats.accuracyVersion = 2;
    userStats.accuracyCorrectCharacters = 0;
    userStats.accuracyTypedCharacters = 0;
}
if (!Number.isFinite(userStats.accuracyCorrectCharacters)) userStats.accuracyCorrectCharacters = 0;
if (!Number.isFinite(userStats.accuracyTypedCharacters)) userStats.accuracyTypedCharacters = 0;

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
function updateStats(wpm, accuracy, timeSpent, typedText = '', accuracyCounts = calculateAccuracyCounts(typedText)) {
    // Update test count and total time
    userStats.testsCompleted++;
    userStats.totalTime += timeSpent;
    if (!Number.isFinite(userStats.totalWordsTyped)) userStats.totalWordsTyped = 0;
    userStats.totalWordsTyped += typedText.trim().split(/\s+/).filter(Boolean).length;
    if (!userStats.keyErrors) userStats.keyErrors = {};
    if (!userStats.dailyGoal) userStats.dailyGoal = 5;

    const today = getUtcDateKey();
    if (userStats.dailyDate !== today) {
        const yesterdayKey = getPreviousUtcDateKey(today);
        if (userStats.lastPracticeDate === yesterdayKey) {
            userStats.streak = (userStats.streak || 0) + 1;
        } else if (userStats.lastPracticeDate !== today) {
            userStats.streak = 1;
        }
        userStats.dailyDate = today;
        userStats.dailyTests = 0;
    }
    const dailyGoal = Math.max(1, Number(userStats.dailyGoal) || 5);
    const dailyTests = Math.max(0, Number(userStats.dailyTests) || 0);
    userStats.dailyTests = Math.min(dailyTests + 1, dailyGoal);
    completeDailyGoalIfMet();
    userStats.lastPracticeDate = today;
    
    // Track aggregate character accuracy; legacy word-based accuracy cannot be converted.
    userStats.accuracyVersion = 2;
    userStats.accuracyCorrectCharacters += accuracyCounts.correctCharacters;
    userStats.accuracyTypedCharacters += accuracyCounts.typedCharacters;
    userStats.avgAccuracy = getAverageAccuracy(userStats) || '0';
    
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
        accuracyVersion: 2,
        difficulty,
        date: new Date().toISOString()
    });
    userStats.history = userStats.history.slice(-20);

    // Update display
    bestWpm.textContent = userStats.bestWpm.toFixed(0);
    testsCount.textContent = userStats.testsCompleted;
    avgAccuracy.textContent = userStats.avgAccuracy + '%';
    avgAccuracy.title = 'Weighted character accuracy across tests recorded with the current calculation.';
    totalTime.textContent = formatTimePretty(userStats.totalTime);

    localStorage.setItem(STATS_KEY, JSON.stringify(userStats));
    updateDailyGoalDisplay();
    scheduleCloudSave();
}

function formatTimePretty(seconds) {
    if (seconds < 60) return Math.round(seconds) + ' sec';
    if (seconds < 3600) return Math.round(seconds / 60) + ' min';
    return Math.round(seconds / 3600 * 10) / 10 + ' hr';
}

function updateDailyGoalDisplay() {
    const today = getUtcDateKey();
    if (userStats.dailyDate !== today) {
        userStats.dailyTests = 0;
    }
    const target = Math.max(1, Number(userStats.dailyGoal) || 5);
    const storedCount = Math.max(0, Number(userStats.dailyTests) || 0);
    const count = Math.min(storedCount, target);
    if (userStats.dailyDate === today && count !== storedCount) {
        userStats.dailyTests = count;
        localStorage.setItem(STATS_KEY, JSON.stringify(userStats));
        scheduleCloudSave();
    }
    const dailyTrainingKicker = document.getElementById('daily-training-kicker');
    const dailyTrainingCompleted = count >= target || userStats.dailyChallengeDate === today;
    const streak = document.getElementById('daily-streak');
    const goalCount = document.getElementById('daily-goal-count');
    const goalTarget = document.getElementById('daily-goal-target');
    const goalProgress = document.getElementById('daily-goal-progress');
    if (dailyTrainingKicker) {
        dailyTrainingKicker.classList.toggle('completed', dailyTrainingCompleted);
    }
    if (streak) streak.textContent = `${userStats.streak || 0} day${(userStats.streak || 0) === 1 ? '' : 's'}`;
    if (goalCount) goalCount.textContent = count;
    if (goalTarget) goalTarget.textContent = target;
    if (goalProgress) goalProgress.style.width = `${Math.min(100, count / target * 100)}%`;
}

// Add achievements panel handling
const achievementsButton = document.getElementById('achievements-menu-button');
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
        ...achievements.dailyTraining,
        ...achievements.challenges,
        ...achievements.challengeMode,
        ...achievements.difficulty
    ];
    const featureAchievements = [...achievements.featureModes, ...achievements.online];
    const renderAchievement = achievement => `
        <div class="achievement-item ${userAchievements.unlocked.includes(achievement.id) ? 'unlocked golden' : 'locked'} ${achievement.tier === 'elite' ? 'elite-achievement' : ''}"
             data-id="${achievement.id}">
            <div class="achievement-icon">${achievement.icon}</div>
            <div class="achievement-details">
                ${achievement.tier === 'elite' ? '<span class="achievement-tier">ELITE CHALLENGE</span>' : ''}
                ${achievement.tier === 'rare' ? '<span class="achievement-tier daily-achievement-tier rare">RARE</span>' : ''}
                ${achievement.tier === 'legendary' ? '<span class="achievement-tier daily-achievement-tier legendary">LEGENDARY</span>' : ''}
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
            <section class="achievements-section">
                <h3>Custom Time & Online Competitions</h3>
                <div class="achievements-grid">
                    ${featureAchievements.map(renderAchievement).join('')}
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
    scheduleCloudSave();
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

const shortcutsPanel = document.createElement('div');
shortcutsPanel.id = 'shortcuts-panel';
shortcutsPanel.className = 'feature-panel hidden';
document.body.appendChild(shortcutsPanel);

function closeFeaturePanels() {
    progressPanel.classList.add('hidden');
    settingsPanel.classList.add('hidden');
    shortcutsPanel.classList.add('hidden');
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

function createProgressChart(history) {
    const entries = history.slice(-10).map(entry => ({
        wpm: Math.max(0, entry.wpm),
        accuracy: entry.accuracyVersion === 2 && Number.isFinite(entry.accuracy)
            ? Math.min(100, Math.max(0, entry.accuracy))
            : null
    }));

    if (!entries.length) {
        return '<p class="text-gray-400 progress-chart-empty">Complete a test to begin your journey.</p>';
    }

    const width = 600;
    const height = 220;
    const left = 44;
    const right = 556;
    const top = 16;
    const bottom = 174;
    const plotHeight = bottom - top;
    const maxWpm = Math.max(50, Math.ceil(Math.max(...entries.map(entry => entry.wpm)) / 50) * 50);
    const x = index => entries.length === 1
        ? (left + right) / 2
        : left + index / (entries.length - 1) * (right - left);
    const y = value => bottom - value / 100 * plotHeight;
    const wpmPoints = entries.map((entry, index) => `${x(index)},${y(entry.wpm / maxWpm * 100)}`).join(' ');
    const accurateEntries = entries
        .map((entry, index) => ({ ...entry, index }))
        .filter(entry => entry.accuracy !== null);
    const accuracyPoints = accurateEntries
        .map(entry => `${x(entry.index)},${y(entry.accuracy)}`)
        .join(' ');
    const accuracyLine = accurateEntries.length > 1
        ? `<polyline points="${accuracyPoints}" class="progress-chart-line accuracy" />`
        : '';
    const grid = [0, 25, 50, 75, 100].map(value => `
        <g>
            <line x1="${left}" y1="${y(value)}" x2="${right}" y2="${y(value)}" class="progress-chart-gridline" />
            <text x="${left - 8}" y="${y(value) + 4}" text-anchor="end" class="progress-chart-axis-label">${Math.round(maxWpm * value / 100)}</text>
            <text x="${right + 8}" y="${y(value) + 4}" class="progress-chart-axis-label">${value}%</text>
        </g>
    `).join('');
    const points = entries.map((entry, index) => `
        <g>
            <circle cx="${x(index)}" cy="${y(entry.wpm / maxWpm * 100)}" r="4" class="progress-chart-point speed">
                <title>Test ${index + 1}: ${entry.wpm} WPM</title>
            </circle>
            ${entry.accuracy === null ? '' : `
                <circle cx="${x(index)}" cy="${y(entry.accuracy)}" r="4" class="progress-chart-point accuracy">
                    <title>Test ${index + 1}: ${entry.accuracy}% character accuracy</title>
                </circle>
            `}
            <text x="${x(index)}" y="${bottom + 22}" text-anchor="middle" class="progress-chart-axis-label">${index + 1}</text>
        </g>
    `).join('');

    return `
        <svg class="progress-chart-svg" viewBox="0 0 ${width} ${height}" role="img"
             aria-label="WPM and accuracy over the last ${entries.length} tests">
            <title>Recent typing performance</title>
            <desc>Speed is read on the left axis in words per minute. Character accuracy is read on the right axis as a percentage; only tests using the current accuracy formula are included.</desc>
            ${grid}
            <polyline points="${wpmPoints}" class="progress-chart-line speed" />
            ${accuracyLine}
            ${points}
        </svg>
        <div class="progress-chart-legend" aria-label="Chart legend">
            <span><i class="speed"></i> Speed (WPM)</span>
            <span><i class="accuracy"></i> Accuracy (%)</span>
        </div>
    `;
}

function openProgressPanel() {
    closeFeaturePanels();
    achievementsPanel.classList.add('hidden');
    titlesPanel.classList.add('hidden');

    const history = Array.isArray(userStats.history)
        ? userStats.history.filter(entry => entry && Number.isFinite(entry.wpm))
        : [];
    const averageAccuracy = getAverageAccuracy(userStats);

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
            <div class="progress-stat"><span>Accuracy</span><strong title="${averageAccuracy === null ? 'Legacy word-based scores cannot be recalculated.' : 'Weighted character accuracy.'}">${averageAccuracy === null ? '—' : `${averageAccuracy}%`}</strong></div>
            <div class="progress-stat"><span>Practice Time</span><strong>${formatTimePretty(userStats.totalTime)}</strong></div>
        </div>
        <div class="progress-bars-header mt-5 mb-2">
            <strong>Weak-key heatmap</strong>
            <span class="text-xs text-gray-400">Darker keys need more practice</span>
        </div>
        <div class="keyboard-heatmap">${createKeyboardHeatmap()}</div>
        <div class="progress-bars-header mt-5 mb-1">
            <strong>Recent performance</strong>
            <span class="text-xs text-gray-400">Last ${Math.min(history.length, 10)} tests</span>
        </div>
        <div class="progress-chart">${createProgressChart(history)}</div>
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
    const correctionsLocked = areCorrectionsLocked();
    const typingFeedback = localStorage.getItem('wordErrorShake') === 'true';
    const keyPressMarker = localStorage.getItem('keyPressMarker') === 'true';

    settingsPanel.innerHTML = `
        <div class="feature-panel-header">
            <div>
                <h2><i class="fas fa-sliders-h mr-2 text-purple-400"></i>Settings</h2>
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
                <button class="accent-swatch ${accent === 'blue' ? 'active' : ''}" data-accent="blue" aria-label="Clay"></button>
                <button class="accent-swatch ${accent === 'violet' ? 'active' : ''}" data-accent="violet" aria-label="Sand"></button>
                <button class="accent-swatch ${accent === 'emerald' ? 'active' : ''}" data-accent="emerald" aria-label="Sage"></button>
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
            <div class="setting-copy"><strong>Allow corrections</strong><span>${correctionLockDescription()}</span></div>
            <button class="toggle-control ${allowBackspace ? 'active' : ''}" id="backspace-toggle" role="switch" aria-checked="${allowBackspace}" ${correctionsLocked ? 'disabled' : ''}></button>
        </div>
        <div class="setting-row">
            <div class="setting-copy"><strong>Typing feedback</strong><span>Add subtle motion when a character is mistyped</span></div>
            <button class="toggle-control ${typingFeedback ? 'active' : ''}" id="typing-feedback-toggle" role="switch" aria-checked="${typingFeedback}"></button>
        </div>
        <div class="setting-row">
            <div class="setting-copy"><strong>Pressed-key marker</strong><span>Show a yellow key marker while typing</span></div>
            <button class="toggle-control ${keyPressMarker ? 'active' : ''}" id="key-press-marker-toggle" role="switch" aria-checked="${keyPressMarker}"></button>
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
        scheduleCloudSave({ settings: { liveStats: String(enabled) } });
    });

    const wordHighlightToggle = settingsPanel.querySelector('#word-highlight-toggle');
    wordHighlightToggle.addEventListener('click', () => {
        const enabled = !wordHighlightToggle.classList.contains('active');
        wordHighlightToggle.classList.toggle('active', enabled);
        wordHighlightToggle.setAttribute('aria-checked', String(enabled));
        localStorage.setItem('wordHighlighting', String(enabled));
        renderWordHighlighting(userInput.value);
        scheduleCloudSave({ settings: { wordHighlighting: String(enabled) } });
    });

    const backspaceToggle = settingsPanel.querySelector('#backspace-toggle');
    backspaceToggle.addEventListener('click', () => {
        if (areCorrectionsLocked()) return;
        const enabled = !backspaceToggle.classList.contains('active');
        backspaceToggle.classList.toggle('active', enabled);
        backspaceToggle.setAttribute('aria-checked', String(enabled));
        localStorage.setItem('allowBackspace', String(enabled));
        scheduleCloudSave({ settings: { allowBackspace: String(enabled) } });
    });

    const typingFeedbackToggle = settingsPanel.querySelector('#typing-feedback-toggle');
    typingFeedbackToggle.addEventListener('click', () => {
        typingFeedbackEnabled = !typingFeedbackEnabled;
        typingFeedbackToggle.classList.toggle('active', typingFeedbackEnabled);
        typingFeedbackToggle.setAttribute('aria-checked', String(typingFeedbackEnabled));
        localStorage.setItem('wordErrorShake', String(typingFeedbackEnabled));
        scheduleCloudSave({ settings: { wordErrorShake: String(typingFeedbackEnabled) } });
    });

    const keyPressMarkerToggle = settingsPanel.querySelector('#key-press-marker-toggle');
    keyPressMarkerToggle.addEventListener('click', () => {
        keyPressMarkerEnabled = !keyPressMarkerEnabled;
        keyPressMarkerToggle.classList.toggle('active', keyPressMarkerEnabled);
        keyPressMarkerToggle.setAttribute('aria-checked', String(keyPressMarkerEnabled));
        localStorage.setItem('keyPressMarker', String(keyPressMarkerEnabled));
        scheduleCloudSave({ settings: { keyPressMarker: String(keyPressMarkerEnabled) } });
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
        setFocusMode(enabled);
    });

    settingsPanel.querySelector('#daily-goal-select').addEventListener('change', (e) => {
        userStats.dailyGoal = Number(e.target.value);
        localStorage.setItem(STATS_KEY, JSON.stringify(userStats));
        updateDailyGoalDisplay();
        completeDailyGoalIfMet();
        scheduleCloudSave();
    });

    settingsPanel.querySelector('.reset-progress').addEventListener('click', async () => {
        if (!window.confirm('Reset all saved typing progress and personal stats?')) return;
        try {
            await resetUserData();
        } catch (error) {
            console.error('Unable to reset cloud progress.', error);
            window.alert('Cloud progress could not be reset. Please try again.');
            return;
        }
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
    scheduleCloudSave({ settings: { typingAccent: accent } });
}

function setFocusMode(enabled) {
    localStorage.setItem('zenMode', String(enabled));
    scheduleCloudSave({ settings: { zenMode: String(enabled) } });
    document.body.classList.toggle('zen-mode', enabled);
    if (enabled) {
        leftMenu.classList.add('-translate-x-full');
        menuContent.classList.add('hidden');
        closeDismissiblePanels();
    }
    const focusModeToggle = document.getElementById('zen-mode-toggle');
    if (focusModeToggle) {
        focusModeToggle.classList.toggle('active', enabled);
        focusModeToggle.setAttribute('aria-checked', String(enabled));
    }
}

function openShortcutsPanel() {
    closeFeaturePanels();
    achievementsPanel.classList.add('hidden');
    titlesPanel.classList.add('hidden');
    menuContent.classList.add('hidden');
    shortcutsPanel.innerHTML = `
        <div class="feature-panel-header">
            <div>
                <h2><i class="fas fa-keyboard mr-2"></i>Keyboard Shortcuts</h2>
                <p class="text-sm text-gray-400">Quick actions for your typing sessions</p>
            </div>
            <button class="feature-close" aria-label="Close shortcuts">×</button>
        </div>
        <div class="shortcut-list">
            <div class="shortcut-row">
                <span class="shortcut-keys"><kbd>Shift</kbd> + <kbd>W</kbd></span>
                <div><strong>Try again</strong><small>Restart the current test from the results screen.</small></div>
            </div>
            <div class="shortcut-row">
                <span class="shortcut-keys"><kbd>Shift</kbd> + <kbd>E</kbd></span>
                <div><strong>Next test</strong><small>Start another prompt from the results screen.</small></div>
            </div>
            <div class="shortcut-row">
                <span class="shortcut-keys"><kbd>Shift</kbd> + <kbd>F</kbd></span>
                <div><strong>Toggle Focus mode</strong><small>Hide or show the header and menus.</small></div>
            </div>
            <div class="shortcut-row">
                <span class="shortcut-keys"><kbd>Shift</kbd> + <kbd>M</kbd></span>
                <div><strong>Toggle typing sounds</strong><small>Turn sound feedback on or off.</small></div>
            </div>
            <div class="shortcut-row">
                <span class="shortcut-keys"><kbd>Shift</kbd> + <kbd>?</kbd></span>
                <div><strong>Open shortcuts</strong><small>Show this shortcuts page.</small></div>
            </div>
            <div class="shortcut-row">
                <span class="shortcut-keys"><kbd>Esc</kbd></span>
                <div><strong>Exit focus / close panels</strong><small>Exit focus mode, or dismiss an open panel.</small></div>
            </div>
        </div>
        <p class="shortcut-note">Shift shortcuts work when no text field is focused. Escape exits focus mode or closes open panels. Retry and Next only work after a test ends, with menus and panels closed.</p>
    `;
    shortcutsPanel.classList.remove('hidden');
    leftMenu.classList.add('-translate-x-full');
    shortcutsPanel.querySelector('.feature-close').addEventListener('click', () => {
        shortcutsPanel.classList.add('hidden');
    });
}

document.getElementById('progress-menu-button').addEventListener('click', openProgressPanel);
document.getElementById('settings-menu-button').addEventListener('click', openSettingsPanel);
const shortcutsMenuButton = document.getElementById('shortcuts-menu-button');
shortcutsMenuButton.addEventListener('click', openShortcutsPanel);

const dismissiblePanels = [progressPanel, achievementsPanel, titlesPanel, settingsPanel, shortcutsPanel];
const panelMenuButtons = [
    document.getElementById('progress-menu-button'),
    achievementsButton,
    document.getElementById('titles-menu-button'),
    document.getElementById('settings-menu-button'),
    shortcutsMenuButton
];

function closeDismissiblePanels() {
    dismissiblePanels.forEach(panel => panel.classList.add('hidden'));
}

document.addEventListener('click', (event) => {
    const clickedInsidePanel = dismissiblePanels.some(panel => panel.contains(event.target));
    const clickedPanelButton = panelMenuButtons.some(button => button.contains(event.target));
    if (!clickedInsidePanel && !clickedPanelButton) {
        closeDismissiblePanels();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        closeDismissiblePanels();
        if (document.body.classList.contains('zen-mode')) {
            setFocusMode(false);
            if (!userInput.disabled) userInput.focus();
        }
    }
});

document.getElementById('exit-focus-mode').addEventListener('click', () => {
    setFocusMode(false);
    if (!userInput.disabled) userInput.focus();
});

document.addEventListener('keydown', (event) => {
    if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;

    const key = event.key.toLowerCase();
    const target = event.target;
    if (target instanceof HTMLElement &&
        (target.isContentEditable || target.matches('input:not(:disabled), textarea, select'))) return;

    if (key === 'f') {
        event.preventDefault();
        setFocusMode(!document.body.classList.contains('zen-mode'));
    } else if (key === 'm') {
        event.preventDefault();
        setSoundEnabled(!soundEnabled);
    } else if (key === '?' || event.code === 'Slash') {
        event.preventDefault();
        openShortcutsPanel();
    } else if ((key === 'w' || key === 'e') && userInput.disabled &&
        !dismissiblePanels.some(panel => !panel.classList.contains('hidden')) &&
        leftMenu.classList.contains('-translate-x-full') &&
        menuContent.classList.contains('hidden')) {
        event.preventDefault();
        if (key === 'w') {
            restartButton.click();
        } else {
            nextButton.click();
        }
    }
});

applyAccent(localStorage.getItem('typingAccent') || 'blue');
document.body.classList.toggle('zen-mode', localStorage.getItem('zenMode') === 'true');
document.getElementById('real-time-stats').classList.toggle('hidden', localStorage.getItem('liveStats') === 'false');

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeTypingApp, { once: true });
} else {
    initializeTypingApp();
}