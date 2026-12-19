import { authReady, currentSession } from './auth.js';
import { fetchSoloPersonalBests } from './competition-api.js';

await authReady;
if (currentSession) initializePersonalBests();

function initializePersonalBests() {
    const status = document.getElementById('personal-bests-status');
    const rows = document.getElementById('personal-bests-rows');
    const difficultyButtons = [...document.querySelectorAll('[data-difficulty]')];

    function renderEntries(entries) {
        rows.replaceChildren();
        if (!entries.length) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');
            cell.colSpan = 5;
            cell.className = 'leaderboard-empty';
            cell.textContent = 'No solo personal bests for this difficulty yet. Turn on Leaderboard mode in Controls and finish a standard test.';
            row.append(cell);
            rows.append(row);
            return;
        }

        entries.forEach(entry => {
            const row = document.createElement('tr');
            const values = [
                `#${entry.rank}`,
                entry.username,
                `${Number(entry.wpm).toFixed(1)} WPM`,
                `${Number(entry.accuracy).toFixed(1)}%`,
                Number(entry.score).toFixed(2)
            ];
            values.forEach((value, index) => {
                const cell = document.createElement('td');
                cell.textContent = value;
                if (index === 0) cell.className = 'leaderboard-rank';
                row.append(cell);
            });
            rows.append(row);
        });
    }

    async function loadDifficulty(difficulty) {
        status.textContent = 'Loading personal bests…';
        rows.replaceChildren();
        difficultyButtons.forEach(button => {
            const active = button.dataset.difficulty === difficulty;
            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', String(active));
        });

        try {
            const entries = await fetchSoloPersonalBests(difficulty);
            renderEntries(entries);
            status.textContent = `${entries.length} player${entries.length === 1 ? '' : 's'} ranked on ${difficulty}`;
        } catch (error) {
            console.error('Unable to load solo personal bests.', error);
            status.textContent = 'Could not load Personal Bests. Make sure the solo leaderboard migration has been applied, then try again.';
        }
    }

    difficultyButtons.forEach(button => {
        button.addEventListener('click', () => loadDifficulty(button.dataset.difficulty));
    });

    loadDifficulty('easy');
}
