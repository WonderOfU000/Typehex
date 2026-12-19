import { supabase } from './auth.js';

export async function submitTypingResult(wpm, accuracy, source = 'practice') {
    const { data, error } = await supabase.rpc('submit_typing_result', {
        p_wpm: Number(wpm),
        p_accuracy: Number(accuracy),
        p_source: source
    });

    if (error) throw error;
    return data;
}

export async function fetchLeaderboard(period) {
    const { data, error } = await supabase.rpc('get_typing_leaderboard', {
        p_period: period,
        p_limit: 50
    });

    if (error) throw error;
    return data || [];
}

export async function submitSoloPersonalBest(wpm, accuracy, difficulty) {
    const { data, error } = await supabase.rpc('submit_solo_personal_best', {
        p_wpm: Number(wpm),
        p_accuracy: Number(accuracy),
        p_difficulty: difficulty
    });

    if (error) throw error;
    return data === true;
}

export async function fetchSoloPersonalBests(difficulty) {
    const { data, error } = await supabase.rpc('get_solo_personal_bests', {
        p_difficulty: difficulty,
        p_limit: 50
    });

    if (error) throw error;
    return data || [];
}
