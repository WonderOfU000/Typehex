import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './supabase-config.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});

function appBaseUrl() {
    return new URL('.', window.location.href).href;
}

export function appUrl(fileName) {
    return new URL(fileName, appBaseUrl()).href;
}

export let currentSession = null;
export let currentUserData = null;
let currentRevision = 0;
let latestUpdatedAt = null;
let pendingSaveTimer = null;

const SETTINGS_KEYS = [
    'typingAccent',
    'zenMode',
    'liveStats',
    'wordHighlighting',
    'allowBackspace',
    'wordErrorShake',
    'keyPressMarker',
    'timedLimit',
    'customTimedLimit',
    'challengeModeEnabled',
    'soloLeaderboardModeEnabled',
    'soundEnabled',
    'typingDifficulty'
];

const SETTINGS_DEFAULTS = {
    typingAccent: 'blue',
    zenMode: 'false',
    liveStats: 'true',
    wordHighlighting: 'false',
    allowBackspace: 'true',
    wordErrorShake: 'false',
    keyPressMarker: 'false',
    timedLimit: '0',
    customTimedLimit: '60',
    challengeModeEnabled: 'false',
    soloLeaderboardModeEnabled: 'false',
    soundEnabled: 'false',
    typingDifficulty: 'easy'
};

function accountCacheKey(userId) {
    return `typehex:user-data:${userId}`;
}

function pendingSaveKey(userId) {
    return `typehex:pending-save:${userId}`;
}

function showSaveStatus(message, type = 'saving') {
    let status = document.getElementById('cloud-save-status');
    if (!status) {
        status = document.createElement('div');
        status.id = 'cloud-save-status';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        document.body.appendChild(status);
    }
    status.textContent = message;
    status.className = `cloud-save-status ${type}`;
    status.classList.toggle('visible', Boolean(message));
}

function isMissingUserDataTable(error) {
    const text = `${error?.message || ''} ${error?.details || ''} ${error?.hint || ''}`.toLowerCase();
    return error?.code === 'PGRST205' ||
        error?.code === '42P01' ||
        text.includes('user_data') && (text.includes('does not exist') || text.includes('could not find'));
}

function readLegacyUserData() {
    const parse = (key, fallback) => {
        try {
            return JSON.parse(localStorage.getItem(key)) || fallback;
        } catch {
            return fallback;
        }
    };

    const settings = {};
    SETTINGS_KEYS.forEach(key => {
        const value = localStorage.getItem(key);
        if (value !== null) settings[key] = value;
    });
    const progress = parse('typingTestStats', null);
    const achievements = parse('typingAchievements', null);
    const storedPersonalBests = parse('typingPersonalBests', null);
    const personalBestsHaveEntries = value =>
        value && ['easy', 'medium', 'hard'].some(level => value[level]);
    const personalBests = personalBestsHaveEntries(storedPersonalBests)
        ? storedPersonalBests
        : parse('typingTestStats', null);

    const hasProgress = progress && (
        Number(progress.testsCompleted) > 0 ||
        Number(progress.totalTime) > 0 ||
        Array.isArray(progress.history) && progress.history.length > 0
    );
    const hasPersonalBests = personalBests && (
        personalBests.easy || personalBests.medium || personalBests.hard
    );
    return {
        progress: hasProgress ? progress : null,
        achievements,
        personal_bests: hasPersonalBests ? personalBests : {},
        settings
    };
}

function applySettings(settings = {}) {
    SETTINGS_KEYS.forEach(key => {
        const value = Object.prototype.hasOwnProperty.call(settings, key)
            ? settings[key]
            : SETTINGS_DEFAULTS[key];
        localStorage.setItem(key, String(value));
    });
}

function mergeProgress(cloudProgress, incomingProgress) {
    if (!cloudProgress) return incomingProgress || null;
    if (!incomingProgress) return cloudProgress;

    const merged = { ...cloudProgress, ...incomingProgress };
    merged.testsCompleted = Math.max(
        Number(cloudProgress.testsCompleted) || 0,
        Number(incomingProgress.testsCompleted) || 0
    );
    merged.totalAccuracy = Math.max(
        Number(cloudProgress.totalAccuracy) || 0,
        Number(incomingProgress.totalAccuracy) || 0
    );
    merged.totalWpm = Math.max(
        Number(cloudProgress.totalWpm) || 0,
        Number(incomingProgress.totalWpm) || 0
    );
    merged.totalTime = Math.max(
        Number(cloudProgress.totalTime) || 0,
        Number(incomingProgress.totalTime) || 0
    );
    merged.bestWpm = Math.max(
        Number(cloudProgress.bestWpm) || 0,
        Number(incomingProgress.bestWpm) || 0
    );
    merged.totalWordsTyped = Math.max(
        Number(cloudProgress.totalWordsTyped) || 0,
        Number(incomingProgress.totalWordsTyped) || 0
    );
    merged.accuracyVersion = Math.max(
        Number(cloudProgress.accuracyVersion) || 0,
        Number(incomingProgress.accuracyVersion) || 0
    );
    if (merged.accuracyVersion === 2) {
        merged.accuracyCorrectCharacters = Math.max(
            Number(cloudProgress.accuracyCorrectCharacters) || 0,
            Number(incomingProgress.accuracyCorrectCharacters) || 0
        );
        merged.accuracyTypedCharacters = Math.max(
            Number(cloudProgress.accuracyTypedCharacters) || 0,
            Number(incomingProgress.accuracyTypedCharacters) || 0
        );
        merged.avgAccuracy = merged.accuracyTypedCharacters
            ? ((merged.accuracyCorrectCharacters / merged.accuracyTypedCharacters) * 100).toFixed(1)
            : '0';
    } else {
        merged.avgAccuracy = merged.testsCompleted
            ? (merged.totalAccuracy / merged.testsCompleted).toFixed(1)
            : '0';
    }
    merged.avgWpm = merged.testsCompleted
        ? (merged.totalWpm / merged.testsCompleted).toFixed(1)
        : '0';
    merged.keyErrors = { ...(cloudProgress.keyErrors || {}) };
    Object.entries(incomingProgress.keyErrors || {}).forEach(([key, count]) => {
        merged.keyErrors[key] = Math.max(Number(merged.keyErrors[key]) || 0, Number(count) || 0);
    });
    const histories = [
        ...(Array.isArray(cloudProgress.history) ? cloudProgress.history : []),
        ...(Array.isArray(incomingProgress.history) ? incomingProgress.history : [])
    ];
    const uniqueHistory = [];
    const seen = new Set();
    histories.forEach(entry => {
        const key = JSON.stringify([entry.date, entry.wpm, entry.accuracy, entry.difficulty]);
        if (!seen.has(key)) {
            seen.add(key);
            uniqueHistory.push(entry);
        }
    });
    merged.history = uniqueHistory.slice(-20);
    return merged;
}

function mergeAchievements(cloudAchievements, incomingAchievements) {
    const cloud = cloudAchievements && typeof cloudAchievements === 'object' ? cloudAchievements : {};
    const incoming = incomingAchievements && typeof incomingAchievements === 'object' ? incomingAchievements : {};
    return {
        ...cloud,
        ...incoming,
        unlocked: [...new Set([...(cloud.unlocked || []), ...(incoming.unlocked || [])])],
        earnedTitles: [...new Set([...(cloud.earnedTitles || []), ...(incoming.earnedTitles || [])])],
        challengeModesCompleted: [...new Set([
            ...(cloud.challengeModesCompleted || []),
            ...(incoming.challengeModesCompleted || [])
        ])],
        difficultyByAchievement: {
            ...(cloud.difficultyByAchievement || {}),
            ...(incoming.difficultyByAchievement || {})
        },
        streakData: incoming.streakData || cloud.streakData || { count: 0, lastWpm: 0 }
    };
}

function mergePersonalBests(cloudBests, incomingBests) {
    const merged = { ...(cloudBests || {}) };
    Object.entries(incomingBests || {}).forEach(([difficulty, best]) => {
        if (!merged[difficulty] || Number(best?.wpm) > Number(merged[difficulty].wpm)) {
            merged[difficulty] = best;
        }
    });
    return merged;
}

function cacheUserData(userId, data) {
    localStorage.setItem(accountCacheKey(userId), JSON.stringify(data));
}

function readCachedUserData(userId) {
    try {
        return JSON.parse(localStorage.getItem(accountCacheKey(userId)));
    } catch {
        return null;
    }
}

export function getCurrentUserData() {
    return currentUserData;
}

export async function loadUserData(session) {
    if (!session?.user) return null;
    currentSession = session;
    const userId = session.user.id;

    let row = null;
    const { data, error } = await supabase
        .from('user_data')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

    if (error) {
        console.error('Unable to load cloud user data.', error);
        const cached = readCachedUserData(userId);
        if (cached) {
            row = cached;
            showSaveStatus(
                isMissingUserDataTable(error)
                    ? 'Database setup needed — run the user_data SQL migration.'
                    : 'Cloud unavailable. Using saved local data.',
                'warning'
            );
        }
    } else {
        row = data;
    }

    if (!row) {
        const migrationOwner = localStorage.getItem('typehex:legacy-migration-owner');
        const legacy = readLegacyUserData();
        const shouldMigrate = (!migrationOwner || migrationOwner === userId) &&
            (legacy.progress || Object.keys(legacy.personal_bests).length ||
                legacy.achievements || Object.keys(legacy.settings).length > 0);

        row = {
            id: userId,
            progress: shouldMigrate ? legacy.progress : null,
            achievements: shouldMigrate ? legacy.achievements : null,
            personal_bests: shouldMigrate ? legacy.personal_bests : {},
            settings: shouldMigrate ? legacy.settings : {},
            revision: 0,
            updated_at: new Date().toISOString()
        };

        const { error: migrationError } = await supabase
            .from('user_data')
            .insert({
                id: userId,
                progress: row.progress,
                achievements: row.achievements,
                personal_bests: row.personal_bests,
                settings: row.settings,
                revision: 1,
                updated_at: new Date().toISOString()
            });
        if (migrationError && migrationError.code !== '23505') {
            console.error('Unable to migrate legacy user data.', migrationError);
            showSaveStatus(
                isMissingUserDataTable(migrationError)
                    ? 'Database setup needed — run the user_data SQL migration.'
                    : 'Existing progress could not be migrated yet. It remains saved locally.',
                'error'
            );
        } else if (migrationError?.code === '23505') {
            const { data: existing, error: reloadError } = await supabase
                .from('user_data')
                .select('*')
                .eq('id', userId)
                .maybeSingle();
            if (reloadError) {
                console.error('Unable to reload concurrently created user data.', reloadError);
                showSaveStatus('Cloud data could not be refreshed yet.', 'warning');
            } else if (existing) {
                row = existing;
                if (shouldMigrate) {
                    localStorage.setItem('typehex:legacy-migration-owner', userId);
                }
            }
        } else {
            if (shouldMigrate) {
                localStorage.setItem('typehex:legacy-migration-owner', userId);
            }
            row.revision = 1;
            row.updated_at = new Date().toISOString();
        }
    }

    currentUserData = row;
    currentRevision = Number(row.revision) || 0;
    latestUpdatedAt = row.updated_at || null;
    applySettings(row.settings || {});
    cacheUserData(userId, row);

    const pending = localStorage.getItem(pendingSaveKey(userId));
    if (pending) {
        try {
            await saveUserData(JSON.parse(pending), { retryOnly: true });
        } catch {
            showSaveStatus('Pending progress could not be saved.', 'error');
        }
    }
    return row;
}

function mergeSavePatches(pendingPatch, latestPatch) {
    const merged = { ...pendingPatch, ...latestPatch };
    if (pendingPatch.settings || latestPatch.settings) {
        merged.settings = {
            ...(pendingPatch.settings || {}),
            ...(latestPatch.settings || {})
        };
    }
    return merged;
}

export async function saveUserData(patch = {}, options = {}) {
    if (!currentSession?.user) return false;
    const userId = currentSession.user.id;
    showSaveStatus('Saving…', 'saving');

    const base = currentUserData || {
        id: userId,
        progress: null,
        achievements: null,
        personal_bests: {},
        settings: {},
        revision: 0
    };
    const next = {
        ...base,
        progress: mergeProgress(base.progress, patch.progress),
        achievements: mergeAchievements(base.achievements, patch.achievements),
        personal_bests: mergePersonalBests(base.personal_bests, patch.personal_bests),
        settings: { ...(base.settings || {}), ...(patch.settings || {}) },
        revision: currentRevision + 1,
        updated_at: new Date().toISOString()
    };

    currentUserData = next;
    cacheUserData(userId, next);
    const pendingKey = pendingSaveKey(userId);
    let pendingPatch = {};
    const storedPendingPatch = localStorage.getItem(pendingKey);
    if (storedPendingPatch) {
        try {
            const parsedPendingPatch = JSON.parse(storedPendingPatch);
            if (parsedPendingPatch && typeof parsedPendingPatch === 'object' && !Array.isArray(parsedPendingPatch)) {
                pendingPatch = parsedPendingPatch;
            } else {
                console.error('Ignoring invalid pending user-data patch.');
            }
        } catch (error) {
            console.error('Unable to parse pending user-data patch.', error);
        }
    }
    localStorage.setItem(pendingKey, JSON.stringify(mergeSavePatches(pendingPatch, patch)));

    try {
        let result = await supabase
            .from('user_data')
            .update({
                progress: next.progress,
                achievements: next.achievements,
                personal_bests: next.personal_bests,
                settings: next.settings,
                revision: next.revision,
                updated_at: next.updated_at
            })
            .eq('id', userId)
            .eq('revision', currentRevision)
            .select()
            .maybeSingle();

        if (result.error) throw result.error;
        if (!result.data) {
            const { data: existing } = await supabase
                .from('user_data')
                .select('*')
                .eq('id', userId)
                .maybeSingle();
            if (!existing) {
                result = await supabase
                    .from('user_data')
                    .insert({
                        id: userId,
                        progress: next.progress,
                        achievements: next.achievements,
                        personal_bests: next.personal_bests,
                        settings: next.settings,
                        revision: 1,
                        updated_at: next.updated_at
                    })
                    .select()
                    .maybeSingle();
            } else {
                currentUserData = existing;
                currentRevision = Number(existing.revision) || 0;
                return saveUserData(patch, options);
            }
        }

        if (result.error) throw result.error;
        if (result.data) {
            currentUserData = result.data;
            currentRevision = Number(result.data.revision) || 0;
            latestUpdatedAt = result.data.updated_at;
            cacheUserData(userId, result.data);
        }
        localStorage.removeItem(pendingSaveKey(userId));
        showSaveStatus('Saved', 'success');
        window.setTimeout(() => showSaveStatus('', 'success'), 1800);
        return true;
    } catch (error) {
        console.error('Unable to save user data.', error);
        showSaveStatus(
            isMissingUserDataTable(error)
                ? 'Database setup needed — run the user_data SQL migration.'
                : 'Save failed — progress kept for retry.',
            'error'
        );
        return false;
    }
}

export async function resetUserData() {
    if (!currentSession?.user) return false;
    const userId = currentSession.user.id;
    const result = await supabase
        .from('user_data')
        .update({
            progress: null,
            achievements: null,
            personal_bests: {},
            settings: currentUserData?.settings || {},
            revision: currentRevision + 1,
            updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .eq('revision', currentRevision);
    if (result.error) throw result.error;
    currentRevision += 1;
    currentUserData = null;
    localStorage.removeItem(accountCacheKey(userId));
    localStorage.removeItem(pendingSaveKey(userId));
    return true;
}

function setMessage(element, message, type = 'error') {
    if (!element) return;
    element.textContent = message;
    element.className = `auth-message ${type}`;
}

async function getProfile(user) {
    if (!user) return null;
    const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', user.id)
        .maybeSingle();

    if (error) {
        console.error('Unable to load profile.', error);
        return null;
    }
    return data;
}

export async function updateProfileName(user) {
    const profileName = document.getElementById('profile-name');
    if (!profileName) return;
    const profile = await getProfile(user);
    profileName.textContent = profile?.username || user?.email || 'Guest User';
}

async function redirectIfAuthenticated(page) {
    const { data: { session } } = await supabase.auth.getSession();
    if (session && page !== 'reset') {
        window.location.replace(appUrl('index.html'));
    }
}

async function initializeAuthPage() {
    const page = document.body.dataset.authPage;
    if (page === 'login') await redirectIfAuthenticated(page);
    if (page === 'register') await redirectIfAuthenticated(page);

    const authForm = document.getElementById('auth-form');
    const message = document.getElementById('auth-message');

    if (authForm) {
        authForm.addEventListener('submit', async event => {
            event.preventDefault();
        });
    }
}

async function initializeProtectedPage() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
        window.location.replace(appUrl('login.html'));
        return;
    }

    currentSession = session;
    await loadUserData(session);
    showSaveStatus('', 'success');
    document.body.dataset.authReady = 'true';
    await updateProfileName(session.user);

    const logoutToLogin = async () => {
        const logoutButton = document.getElementById('logout-button');
        if (logoutButton) logoutButton.disabled = true;
        showSaveStatus('Signing out…', 'saving');
        await supabase.auth.signOut();
        window.location.replace(appUrl('login.html'));
    };

    document.getElementById('logout-button')?.addEventListener('click', logoutToLogin);

    document.getElementById('profile-menu-button')?.addEventListener('click', () => {
        window.location.href = appUrl('profile.html');
    });
}

async function initializeProfilePage() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
        window.location.replace(appUrl('login.html'));
        return;
    }

    document.body.dataset.authReady = 'true';
    const form = document.getElementById('profile-form');
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('profile-email');
    const message = document.getElementById('profile-message');

    emailInput.value = session.user.email || '';

    const { data: profile, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', session.user.id)
        .maybeSingle();

    if (error) {
        setMessage(message, error.message);
    } else {
        usernameInput.value = profile?.username || '';
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const username = usernameInput.value.trim();
        if (username.length < 3) {
            setMessage(message, 'Username must be at least 3 characters.');
            return;
        }

        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        const { error: updateError } = await supabase
            .from('profiles')
            .update({ username, updated_at: new Date().toISOString() })
            .eq('id', session.user.id);

        submitButton.disabled = false;
        if (updateError) {
            setMessage(message, updateError.message);
            return;
        }
        setMessage(message, 'Profile updated.', 'success');
    });

    document.getElementById('profile-logout')?.addEventListener('click', async () => {
        await supabase.auth.signOut();
        window.location.replace(appUrl('login.html'));
    });
}

function initializeLoginPage() {
    const form = document.getElementById('login-form');
    const message = document.getElementById('auth-message');
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        const { error } = await supabase.auth.signInWithPassword({
            email: document.getElementById('email').value.trim(),
            password: document.getElementById('password').value
        });
        submitButton.disabled = false;
        if (error) {
            setMessage(message, error.message);
            return;
        }
        window.location.replace(appUrl('index.html'));
    });
}

function initializeRegisterPage() {
    const form = document.getElementById('register-form');
    const message = document.getElementById('auth-message');
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const username = document.getElementById('username').value.trim();
        if (username.length < 3) {
            setMessage(message, 'Username must be at least 3 characters.');
            return;
        }

        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        const { data, error } = await supabase.auth.signUp({
            email: document.getElementById('email').value.trim(),
            password: document.getElementById('password').value,
            options: {
                data: { username },
                emailRedirectTo: appUrl('index.html')
            }
        });
        submitButton.disabled = false;

        if (error) {
            setMessage(message, error.message);
            return;
        }
        if (data.session) {
            window.location.replace(appUrl('index.html'));
        } else {
            setMessage(message, 'Registration successful. Check your email to verify your account.', 'success');
        }
    });
}

function initializeResetRequestPage() {
    const form = document.getElementById('reset-request-form');
    const message = document.getElementById('auth-message');
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        const { error } = await supabase.auth.resetPasswordForEmail(
            document.getElementById('email').value.trim(),
            { redirectTo: appUrl('reset-password.html') }
        );
        submitButton.disabled = false;
        if (error) {
            setMessage(message, error.message);
            return;
        }
        setMessage(message, 'Password reset instructions have been sent to your email.', 'success');
    });
}

async function initializePasswordUpdatePage() {
    const form = document.getElementById('password-update-form');
    const message = document.getElementById('auth-message');
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
        setMessage(message, 'This reset link is invalid or has expired. Request a new reset email.');
        form.querySelectorAll('input, button').forEach(element => element.disabled = true);
        return;
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const password = document.getElementById('password').value;
        const confirmation = document.getElementById('password-confirmation').value;
        if (password.length < 6) {
            setMessage(message, 'Password must be at least 6 characters.');
            return;
        }
        if (password !== confirmation) {
            setMessage(message, 'Passwords do not match.');
            return;
        }

        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        const { error } = await supabase.auth.updateUser({ password });
        submitButton.disabled = false;
        if (error) {
            setMessage(message, error.message);
            return;
        }
        setMessage(message, 'Password updated. Redirecting…', 'success');
        window.setTimeout(() => window.location.replace(appUrl('index.html')), 800);
    });
}

supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' && document.body.dataset.protectedPage !== undefined) {
        window.location.replace(appUrl('login.html'));
    }
});

export const authReady = (async () => {
    const page = document.body.dataset.authPage;
    if (document.body.dataset.protectedPage !== undefined) {
        await initializeProtectedPage();
    }
    if (document.getElementById('profile-form')) {
        await initializeProfilePage();
    }
    if (page === 'login') {
        await initializeAuthPage();
        initializeLoginPage();
    }
    if (page === 'register') {
        await initializeAuthPage();
        initializeRegisterPage();
    }
    if (page === 'reset-request') initializeResetRequestPage();
    if (page === 'reset-password') await initializePasswordUpdatePage();
    return currentSession;
})();

window.addEventListener('online', () => {
    if (!currentSession?.user) return;
    const pending = localStorage.getItem(pendingSaveKey(currentSession.user.id));
    if (pending) {
        void saveUserData(JSON.parse(pending), { retryOnly: true });
    }
});
