export const FEATURE_ACHIEVEMENTS = {
    customTime: {
        id: 'custom_time_trial',
        name: 'Custom Pace',
        description: 'Complete a test using a custom time limit',
        icon: '⏱️',
        category: 'feature'
    },
    globalScore: {
        id: 'global_first_score',
        name: 'First Global Score',
        description: 'Save your first score to the Global Leaderboards',
        icon: '🌍',
        category: 'online'
    },
    personalBest: {
        id: 'community_personal_best',
        name: 'Personal Best Pioneer',
        description: 'Set a new Personal Best on the community board',
        icon: '🏅',
        category: 'online'
    },
    raceFinish: {
        id: 'race_first_finish',
        name: 'Race Finisher',
        description: 'Finish your first multiplayer typing race',
        icon: '🏁',
        category: 'online'
    }
};

export function unlockFeatureAchievement(key, userAchievements) {
    const achievement = FEATURE_ACHIEVEMENTS[key];
    if (!achievement) {
        throw new Error(`Unknown feature achievement: ${key}`);
    }
    if (!userAchievements || typeof userAchievements !== 'object') return null;

    if (!Array.isArray(userAchievements.unlocked)) userAchievements.unlocked = [];
    if (userAchievements.unlocked.includes(achievement.id)) return null;
    if (!userAchievements.difficultyByAchievement || typeof userAchievements.difficultyByAchievement !== 'object') {
        userAchievements.difficultyByAchievement = {};
    }

    userAchievements.unlocked.push(achievement.id);
    userAchievements.difficultyByAchievement[achievement.id] = achievement.category;
    localStorage.setItem('typingAchievements', JSON.stringify(userAchievements));
    return achievement;
}
