import { authReady, currentSession, getCurrentUserData, saveUserData, supabase } from './auth.js';
import { submitTypingResult } from './competition-api.js';
import { unlockFeatureAchievement } from './feature-achievements.js';

await authReady;

const racePrompts = [
    'Steady practice builds speed, but accuracy is what turns quick typing into confident communication.',
    'A calm mind and a consistent rhythm can carry a typist through even the most challenging passage.',
    'Every careful keystroke is a small improvement, and every finished race is a reason to keep learning.'
];

const status = document.getElementById('race-status');
const setup = document.getElementById('race-setup');
const createButton = document.getElementById('create-race-button');
const joinForm = document.getElementById('join-race-form');
const codeInput = document.getElementById('race-code');
const roomPanel = document.getElementById('race-room');
const roomCode = document.getElementById('race-room-code');
const copyLinkButton = document.getElementById('copy-race-link');
const playerCount = document.getElementById('race-player-count');
const playersList = document.getElementById('race-players');
const startButton = document.getElementById('start-race-button');
const arena = document.getElementById('race-arena');
const countdown = document.getElementById('race-countdown');
const promptDisplay = document.getElementById('race-prompt');
const raceInput = document.getElementById('race-input');
const progressList = document.getElementById('race-progress-list');
const resultMessage = document.getElementById('race-result');

let playerName = 'Typist';
let activeRoom = null;
let channel = null;
let isHost = false;
let raceStartedAt = 0;
let raceFinished = false;
let countdownTimer = null;
let progressTimer = null;
let latestProgress = new Map();
let ownProgress = { progress: 0, wpm: 0, accuracy: 0, finished: false };

if (currentSession) await initializeRace();

function getRaceUserAchievements() {
    const savedAchievements = getCurrentUserData()?.achievements;
    if (savedAchievements && typeof savedAchievements === 'object' && !Array.isArray(savedAchievements)) {
        return savedAchievements;
    }

    try {
        const localAchievements = JSON.parse(localStorage.getItem('typingAchievements') || '{}');
        if (localAchievements && typeof localAchievements === 'object' && !Array.isArray(localAchievements)) {
            return localAchievements;
        }
    } catch (error) {
        console.error('Unable to read achievements before recording a race reward.', error);
    }

    return { unlocked: [], earnedTitles: [], difficultyByAchievement: {} };
}

async function initializeRace() {
    const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', currentSession.user.id)
        .maybeSingle();

    if (error) {
        console.error('Unable to load the race profile.', error);
        status.textContent = 'Could not load your profile. Please refresh and try again.';
        return;
    }

    playerName = data?.username || currentSession.user.email?.split('@')[0] || 'Typist';
    createButton.addEventListener('click', createRace);
    joinForm.addEventListener('submit', event => {
        event.preventDefault();
        void joinRace(codeInput.value);
    });
    copyLinkButton.addEventListener('click', copyInviteLink);
    startButton.addEventListener('click', startRace);
    raceInput.addEventListener('input', onRaceInput);

    const inviteCode = new URLSearchParams(window.location.search).get('code');
    if (inviteCode) {
        codeInput.value = inviteCode;
        await joinRace(inviteCode);
    }
}

function setBusy(isBusy, message) {
    createButton.disabled = isBusy;
    joinForm.querySelector('button').disabled = isBusy;
    status.textContent = message;
}

async function createRace() {
    setBusy(true, 'Creating a private race room…');
    const prompt = racePrompts[Math.floor(Math.random() * racePrompts.length)];
    const { data: inviteCode, error: createError } = await supabase.rpc('create_typing_race', {
        p_prompt: prompt
    });

    if (createError) {
        console.error('Unable to create a typing race.', createError);
        setBusy(false, `Could not create a room: ${createError.message} Check that the competition migration has been applied.`);
        return;
    }

    const { data: room, error: roomError } = await supabase
        .from('typing_race_rooms')
        .select('invite_code, host_user_id, prompt, created_at, started_at')
        .eq('invite_code', inviteCode)
        .maybeSingle();

    if (roomError || !room) {
        console.error('Unable to load the new typing race room.', roomError);
        const detail = roomError?.message || 'Supabase returned no room record.';
        setBusy(false, `The room was created but could not be loaded: ${detail}`);
        return;
    }

    await connectToRoom(room);
}

async function joinRace(input) {
    const candidate = input.trim();
    let inviteCode = candidate;
    try {
        inviteCode = new URL(candidate, window.location.href).searchParams.get('code') || candidate;
    } catch {
        inviteCode = candidate;
    }

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(inviteCode)) {
        status.textContent = 'Enter a valid race invite code or link.';
        return;
    }

    setBusy(true, 'Joining the race…');
    const { data, error } = await supabase.rpc('get_typing_race', {
        p_invite_code: inviteCode
    });

    if (error) {
        console.error('Unable to find the typing race room.', error);
        setBusy(false, 'Could not join this room. Check the code and try again.');
        return;
    }
    const room = data?.[0];
    if (!room) {
        setBusy(false, 'That invite is invalid or has expired. Ask the host for a new one.');
        return;
    }
    if (room.started_at) {
        setBusy(false, 'This race has already started. Ask the host to create another room.');
        return;
    }

    await connectToRoom(room);
}

async function connectToRoom(room) {
    activeRoom = room;
    isHost = room.host_user_id === currentSession.user.id;
    status.textContent = 'Connecting to the race…';
    const presenceKey = currentSession.user.id;
    channel = supabase.channel(`typing-race:${room.invite_code}`, {
        config: {
            broadcast: { self: false },
            presence: { key: presenceKey }
        }
    });

    channel
        .on('presence', { event: 'sync' }, renderPlayers)
        .on('broadcast', { event: 'progress' }, ({ payload }) => {
            if (!payload || payload.userId === currentSession.user.id) return;
            latestProgress.set(payload.userId, {
                username: String(payload.username || 'Typist'),
                progress: clamp(payload.progress, 0, 100),
                wpm: clamp(payload.wpm, 0, 300),
                accuracy: clamp(payload.accuracy, 0, 100),
                finished: payload.finished === true
            });
            renderProgress();
        })
        .on('broadcast', { event: 'start' }, ({ payload }) => {
            const timestamp = Number(payload?.startedAt);
            if (Number.isFinite(timestamp)) beginCountdown(timestamp);
        })
        .on('broadcast', { event: 'finish' }, ({ payload }) => {
            if (!payload || payload.userId === currentSession.user.id) return;
            const opponent = latestProgress.get(payload.userId) || { username: 'Opponent' };
            latestProgress.set(payload.userId, {
                ...opponent,
                progress: 100,
                wpm: clamp(payload.wpm, 0, 300),
                accuracy: clamp(payload.accuracy, 0, 100),
                finished: true
            });
            renderProgress();
        });

    try {
        await subscribeToRaceChannel();
        const trackStatus = await channel.track({
            userId: currentSession.user.id,
            username: playerName
        });
        if (trackStatus !== 'ok') throw new Error(`Race presence tracking failed: ${trackStatus}`);

        setup.hidden = true;
        roomPanel.hidden = false;
        roomCode.textContent = room.invite_code;
        arena.hidden = false;
        promptDisplay.textContent = room.prompt;
        raceInput.maxLength = room.prompt.length;
        raceInput.disabled = true;
        startButton.hidden = !isHost;
        status.textContent = isHost
            ? 'Room ready. Share the invite link and start when your friend joins.'
            : 'You joined the room. Waiting for the host to start the race…';
        renderPlayers();
    } catch (error) {
        console.error('Unable to connect to the typing race channel.', error);
        status.textContent = 'Could not connect to the live race. Confirm Realtime is enabled and try again.';
        setBusy(false, status.textContent);
    }
}

function subscribeToRaceChannel() {
    return new Promise((resolve, reject) => {
        let settled = false;
        channel.subscribe(subscriptionStatus => {
            if (subscriptionStatus === 'SUBSCRIBED' && !settled) {
                settled = true;
                resolve();
            } else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(subscriptionStatus) && !settled) {
                settled = true;
                reject(new Error(`Race channel subscription failed: ${subscriptionStatus}`));
            }
        });
    });
}

function renderPlayers() {
    if (!channel || !activeRoom) return;
    const members = Object.values(channel.presenceState()).flat();
    const uniqueMembers = new Map();
    members.forEach(member => {
        if (member.userId) uniqueMembers.set(member.userId, member);
    });

    const count = uniqueMembers.size;
    playerCount.textContent = count > 1
        ? `${count} players connected`
        : 'Waiting for another typist…';
    playersList.replaceChildren();
    uniqueMembers.forEach(member => {
        const player = document.createElement('span');
        player.className = 'race-player-chip';
        player.textContent = member.userId === currentSession.user.id
            ? `${member.username || playerName} (you)`
            : member.username || 'Typist';
        playersList.append(player);
    });
    startButton.disabled = !isHost || count < 2;
    if (count < 2 && isHost && !raceStartedAt) {
        status.textContent = 'Waiting for your friend to join before starting.';
    }
}

async function copyInviteLink() {
    const inviteUrl = new URL('race.html', window.location.href);
    inviteUrl.searchParams.set('code', activeRoom.invite_code);
    try {
        await navigator.clipboard.writeText(inviteUrl.href);
        status.textContent = 'Invite link copied. Send it to your friend.';
    } catch (error) {
        console.error('Unable to copy the race invite link.', error);
        status.textContent = `Copy this invite code and send it to your friend: ${activeRoom.invite_code}`;
    }
}

async function startRace() {
    if (!isHost || raceStartedAt || Object.values(channel.presenceState()).flat().length < 2) return;
    const startedAt = Date.now() + 3500;
    const { data, error } = await supabase
        .from('typing_race_rooms')
        .update({ started_at: new Date(startedAt).toISOString() })
        .eq('invite_code', activeRoom.invite_code)
        .is('started_at', null)
        .select('invite_code')
        .maybeSingle();

    if (error || !data) {
        console.error('Unable to start the typing race.', error);
        status.textContent = 'Could not start the race. Check the database migration and try again.';
        return;
    }

    const broadcastStatus = await channel.send({
        type: 'broadcast',
        event: 'start',
        payload: { startedAt }
    });
    if (broadcastStatus !== 'ok') {
        console.error('Unable to broadcast the race start.', broadcastStatus);
        status.textContent = 'Race start could not be shared. Please create a new room and try again.';
        return;
    }
    beginCountdown(startedAt);
}

function beginCountdown(startedAt) {
    if (raceStartedAt) return;
    raceStartedAt = startedAt;
    startButton.disabled = true;
    startButton.hidden = true;
    status.textContent = 'Race is starting…';
    countdown.hidden = false;
    clearInterval(countdownTimer);
    countdownTimer = window.setInterval(() => {
        const remaining = raceStartedAt - Date.now();
        if (remaining > 0) {
            countdown.textContent = `Starting in ${(remaining / 1000).toFixed(1)}…`;
            return;
        }
        clearInterval(countdownTimer);
        countdown.textContent = 'Go!';
        raceInput.disabled = false;
        raceInput.placeholder = 'Type the prompt above…';
        raceInput.focus();
        status.textContent = 'Race in progress!';
    }, 100);
}

function onRaceInput() {
    if (!raceStartedAt || raceFinished || raceInput.disabled) return;
    const value = raceInput.value.slice(0, activeRoom.prompt.length);
    const correctCharacters = [...value].reduce((count, character, index) =>
        count + Number(character === activeRoom.prompt[index]), 0);
    const elapsedSeconds = Math.max((Date.now() - raceStartedAt) / 1000, 1);
    const wpm = (value.length / 5) / (elapsedSeconds / 60);
    const accuracy = value.length ? correctCharacters / value.length * 100 : 0;
    ownProgress = {
        progress: value.length / activeRoom.prompt.length * 100,
        wpm,
        accuracy,
        finished: value.length >= activeRoom.prompt.length
    };
    renderProgress();
    if (ownProgress.finished) {
        void finishRace(wpm, accuracy);
    } else {
        scheduleProgressBroadcast();
    }
}

function scheduleProgressBroadcast() {
    if (progressTimer) return;
    progressTimer = window.setTimeout(async () => {
        progressTimer = null;
        const broadcastStatus = await channel.send({
            type: 'broadcast',
            event: 'progress',
            payload: {
                userId: currentSession.user.id,
                username: playerName,
                progress: ownProgress.progress,
                wpm: ownProgress.wpm,
                accuracy: ownProgress.accuracy,
                finished: ownProgress.finished
            }
        });
        if (broadcastStatus !== 'ok') {
            console.error('Unable to share race progress.', broadcastStatus);
            status.textContent = 'Live progress could not be sent. Check your connection.';
        }
    }, 120);
}

async function finishRace(wpm, accuracy) {
    if (raceFinished) return;
    raceFinished = true;
    raceInput.disabled = true;
    clearTimeout(progressTimer);
    progressTimer = null;
    ownProgress = { progress: 100, wpm, accuracy, finished: true };
    renderProgress();
    const roundedWpm = Number(wpm.toFixed(1));
    const roundedAccuracy = Number(accuracy.toFixed(1));
    resultMessage.textContent = `Finished at ${roundedWpm} WPM with ${roundedAccuracy}% accuracy. Saving your score…`;

    let leaderboardScoreSaved = false;
    try {
        await submitTypingResult(roundedWpm, roundedAccuracy, 'race');
        leaderboardScoreSaved = true;
        resultMessage.textContent = `Finished at ${roundedWpm} WPM with ${roundedAccuracy}% accuracy. Your score is on the global leaderboard.`;
    } catch (error) {
        console.error('Unable to save the race result.', error);
        resultMessage.textContent = 'Race complete, but the score could not be saved to the leaderboard.';
    }

    const userAchievements = getRaceUserAchievements();
    const newFeatureAchievements = [];
    if (leaderboardScoreSaved) {
        const globalScoreAchievement = unlockFeatureAchievement('globalScore', userAchievements);
        if (globalScoreAchievement) newFeatureAchievements.push(globalScoreAchievement);
    }
    const raceFinishAchievement = unlockFeatureAchievement('raceFinish', userAchievements);
    if (raceFinishAchievement) newFeatureAchievements.push(raceFinishAchievement);
    if (newFeatureAchievements.length) {
        void saveUserData({ achievements: userAchievements });
        resultMessage.textContent += ` Achievement unlocked: ${newFeatureAchievements.map(item => item.name).join(', ')}.`;
    }

    const broadcastStatus = await channel.send({
        type: 'broadcast',
        event: 'finish',
        payload: {
            userId: currentSession.user.id,
            username: playerName,
            wpm: roundedWpm,
            accuracy: roundedAccuracy
        }
    });
    if (broadcastStatus !== 'ok') {
        console.error('Unable to share the race finish result.', broadcastStatus);
    }
}

function renderProgress() {
    if (!activeRoom) return;
    progressList.replaceChildren();
    const players = [{
        username: `${playerName} (you)`,
        ...ownProgress
    }, ...latestProgress.values()];

    players.forEach(player => {
        const item = document.createElement('div');
        item.className = 'race-progress-item';
        const heading = document.createElement('div');
        heading.className = 'race-progress-heading';
        const name = document.createElement('strong');
        name.textContent = player.username;
        const stats = document.createElement('span');
        stats.textContent = player.finished
            ? `Finished · ${Number(player.wpm).toFixed(1)} WPM · ${Number(player.accuracy).toFixed(1)}%`
            : `${Number(player.wpm).toFixed(1)} WPM · ${Number(player.accuracy).toFixed(1)}%`;
        heading.append(name, stats);

        const track = document.createElement('div');
        track.className = 'race-progress-track';
        const bar = document.createElement('div');
        bar.className = 'race-progress-bar';
        bar.style.width = `${clamp(player.progress, 0, 100)}%`;
        track.append(bar);
        item.append(heading, track);
        progressList.append(item);
    });
}

function clamp(value, min, max) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(Math.max(number, min), max) : min;
}

window.addEventListener('beforeunload', () => {
    if (channel) void supabase.removeChannel(channel);
});
