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

let difficulty = 'easy';  // Set default difficulty to easy
let startTime;
let timer;
let timerInterval;
let typingStarted = false;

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
    ]
};

let userAchievements = JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY) || '{"unlocked": [], "streakData": {"count": 0, "lastWpm": 0}}');

// Add after other constants
const charactersValue = document.getElementById('characters-value');
const timeValue = document.getElementById('time-value');
const resultsAchievements = document.getElementById('results-achievements');

// Add after other constants
const currentWpm = document.getElementById('current-wpm');
const currentAccuracy = document.getElementById('current-accuracy');

// Add after other constants
const TYPING_LEVELS = [
    { name: 'Novice Typist', minWPM: 0, icon: '🌱' },
    { name: 'Beginner Typist', minWPM: 20, icon: '🎯' },
    { name: 'Intermediate Typist', minWPM: 40, icon: '⚡' },
    { name: 'Advanced Typist', minWPM: 60, icon: '🔥' },
    { name: 'Expert Typist', minWPM: 80, icon: '💫' },
    { name: 'Master Typist', minWPM: 100, icon: '👑' },
    { name: 'Speed Demon', minWPM: 120, icon: '⚡👑' },
    { name: 'Typing Legend', minWPM: 140, icon: '🌟👑' }
];

function checkAchievements(wpm, accuracy, timeSpent) {
    const newAchievements = [];
    accuracy = parseFloat(accuracy); // Convert accuracy to number to ensure proper comparison
    
    // Check speed achievements
    achievements.speedDemons.forEach(achievement => {
        if (!userAchievements.unlocked.includes(achievement.id) && achievement.requirement(wpm)) {
            newAchievements.push(achievement);
            userAchievements.unlocked.push(achievement.id);
        }
    });

    // Check accuracy achievements - fixed comparison
    achievements.accuracy.forEach(achievement => {
        const requirementMet = achievement.id === 'accuracy_90_fast' ?
            achievement.requirement(accuracy, wpm) :
            achievement.requirement(accuracy);
            
        if (!userAchievements.unlocked.includes(achievement.id) && requirementMet) {
            newAchievements.push(achievement);
            userAchievements.unlocked.push(achievement.id);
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
            newAchievements.push(achievement);
            userAchievements.unlocked.push(achievement.id);
        }
    });

    // Check time-based challenges
    achievements.challenges.forEach(achievement => {
        if (!userAchievements.unlocked.includes(achievement.id) && achievement.requirement(userStats.totalTime)) {
            newAchievements.push(achievement);
            userAchievements.unlocked.push(achievement.id);
        }
    });

    // Save achievements
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(userAchievements));

    // Show notifications for new achievements
    if (newAchievements.length > 0) {
        showAchievementNotifications(newAchievements);
    }

    return newAchievements;
}

function showAchievementNotifications(newAchievements) {
    newAchievements.forEach((achievement, index) => {
        setTimeout(() => {
            const notification = document.createElement('div');
            notification.className = 'achievement-notification achievement-unlock';
            notification.innerHTML = `
                <div class="achievement-icon">${achievement.icon}</div>
                <div class="achievement-info">
                    <div class="achievement-unlock-title">Achievement Unlocked! 🎉</div>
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

function setDifficulty(level) {
    difficulty = level;
    const randomText = sampleTexts[difficulty][Math.floor(Math.random() * sampleTexts[difficulty].length)];
    textToType.textContent = randomText;
}

function startTest() {
    userInput.value = '';
    userInput.disabled = false;
    userInput.focus();
    clearInterval(timer);
    clearInterval(timerInterval);
    typingStarted = false;
    timeDisplay.textContent = "00:00";
    updateProgressBar(0);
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
        timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }, 1000);
}

// Modify updateWPM function
function updateWPM() {
    const elapsedTime = (new Date() - startTime) / 1000 / 60; // in minutes
    const wordsTyped = userInput.value.trim().split(/\s+/).length;
    const wpm = (wordsTyped / elapsedTime).toFixed(2);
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
    clearInterval(timer);
    clearInterval(timerInterval);
    userInput.disabled = true;
    
    const wpm = parseFloat(wpmValue.textContent);
    const accuracy = calculateAccuracy();
    const timeSpent = (new Date() - startTime) / 1000;
    const characterCount = userInput.value.length;
    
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
        achievementEl.className = 'achievement-badge bg-gray-600 rounded-full px-3 py-1 flex items-center gap-2';
        achievementEl.innerHTML = `
            <span class="achievement-icon">${achievement.icon}</span>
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
    
    const typedLength = userInput.value.length;
    const totalLength = textToType.textContent.length;
    const progress = (typedLength / totalLength) * 100;
    updateProgressBar(progress);

    if (e.inputType === 'insertText' && (e.data === '.' || e.data === '!' || e.data === '?')) {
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
    const key = document.createElement('div');
    key.textContent = e.key.toUpperCase();
    key.className = 'key-press';
    key.style.left = `${e.clientX}px`;
    key.style.top = `${e.clientY}px`;
    document.body.appendChild(key);

    gsap.to(key, { duration: 1, y: -100, opacity: 0, onComplete: () => key.remove() });

    if (e.key === 'Enter') {
        endTest();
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
    const randomText = sampleTexts[difficulty][Math.floor(Math.random() * sampleTexts[difficulty].length)];
    textToType.textContent = randomText;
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
    level: 'Beginner Typist'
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

// Modify updateUserLevel function
function updateUserLevel(wpm) {
    let newLevel = TYPING_LEVELS[0];
    for (const level of TYPING_LEVELS) {
        if (wpm >= level.minWPM) {
            newLevel = level;
        } else {
            break;
        }
    }
    
    if (userStats.level !== newLevel.name) {
        userStats.level = newLevel.name;
        profileLevel.textContent = `${newLevel.icon} ${newLevel.name}`;
        showLevelUpNotification(newLevel);
    }
}

function showLevelUpNotification(level) {
    const notification = document.createElement('div');
    notification.className = 'level-up-notification';
    notification.innerHTML = `
        <div class="level-icon">${level.icon}</div>
        <div class="level-info">
            <div class="level-title">Level Up!</div>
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
    
    // Update accuracy tracking
    userStats.totalAccuracy += parseFloat(accuracy);
    userStats.avgAccuracy = (userStats.totalAccuracy / userStats.testsCompleted).toFixed(1);
    
    // Update WPM tracking
    if (wpm > userStats.bestWpm) {
        userStats.bestWpm = wpm;
        updateUserLevel(wpm);
    }
    
    // Calculate average WPM
    if (!userStats.totalWpm) userStats.totalWpm = 0;
    userStats.totalWpm += wpm;
    userStats.avgWpm = (userStats.totalWpm / userStats.testsCompleted).toFixed(1);

    // Update display
    bestWpm.textContent = userStats.bestWpm.toFixed(0);
    testsCount.textContent = userStats.testsCompleted;
    avgAccuracy.textContent = userStats.avgAccuracy + '%';
    totalTime.textContent = formatTimePretty(userStats.totalTime);

    localStorage.setItem(STATS_KEY, JSON.stringify(userStats));
}

function formatTimePretty(seconds) {
    if (seconds < 60) return Math.round(seconds) + ' sec';
    if (seconds < 3600) return Math.round(seconds / 60) + ' min';
    return Math.round(seconds / 3600 * 10) / 10 + ' hr';
}

// Add achievements panel handling
const achievementsButton = document.querySelector('.nav-links button:nth-child(2)');
const achievementsPanel = document.createElement('div');
achievementsPanel.className = 'achievements-panel hidden';
document.body.appendChild(achievementsPanel);

achievementsButton.addEventListener('click', () => {
    updateAchievementsPanel();
    achievementsPanel.classList.toggle('hidden');
    leftMenu.classList.add('-translate-x-full');
});

function updateAchievementsPanel() {
    const allAchievements = [
        ...achievements.speedDemons,
        ...achievements.accuracy,
        ...achievements.consistency,
        ...achievements.challenges,
        ...achievements.difficulty
    ];

    achievementsPanel.innerHTML = `
        <div class="achievements-content">
            <div class="achievements-header">
                <h2>Achievements</h2>
                <button class="close-achievements">×</button>
            </div>
            <div class="achievements-grid">
                ${allAchievements.map(achievement => `
                    <div class="achievement-item ${userAchievements.unlocked.includes(achievement.id) ? 'unlocked golden' : 'locked'}" 
                         data-id="${achievement.id}">
                        <div class="achievement-icon">${achievement.icon}</div>
                        <div class="achievement-details">
                            <div class="achievement-name">${achievement.name}</div>
                            <div class="achievement-description">${achievement.description}</div>
                        </div>
                        <div class="achievement-status">
                            ${userAchievements.unlocked.includes(achievement.id) ? 
                                '<span class="status-unlocked">✓</span>' : 
                                '<span class="status-locked">🔒</span>'}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    const closeButton = achievementsPanel.querySelector('.close-achievements');
    closeButton.addEventListener('click', () => {
        achievementsPanel.classList.add('hidden');
    });
}
