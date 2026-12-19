import { authReady, currentSession } from './auth.js';
import { fetchLeaderboard } from './competition-api.js';

await authReady;
if (currentSession) initializeLeaderboard();

function initializeLeaderboard() {
    const status = document.getElementById('leaderboard-status');
    const rows = document.getElementById('leaderboard-rows');
    const periodButtons = [...document.querySelectorAll('[data-period]')];

    function renderLeaderboard(entries) {
        rows.replaceChildren();
        if (!entries.length) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');
            cell.colSpan = 5;
            cell.className = 'leaderboard-empty';
            cell.textContent = 'No scores yet for this period. Finish a practice test to claim the first spot.';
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

    async function loadPeriod(period) {
        status.textContent = 'Loading scores…';
        rows.replaceChildren();
        periodButtons.forEach(button => {
            const active = button.dataset.period === period;
            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', String(active));
        });

        try {
            const entries = await fetchLeaderboard(period);
            renderLeaderboard(entries);
            status.textContent = `${entries.length} player${entries.length === 1 ? '' : 's'} ranked`;
        } catch (error) {
            console.error('Unable to load the leaderboard.', error);
            status.textContent = 'Could not load scores. Make sure the competition database migration has been applied, then try again.';
        }
    }

    periodButtons.forEach(button => {
        button.addEventListener('click', () => loadPeriod(button.dataset.period));
    });

    loadPeriod('daily');
}
