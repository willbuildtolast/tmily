
import { supabase } from './supabaseClient';
import { TimeSession } from './urlState';

export const createSession = async (data: TimeSession): Promise<string | null> => {
    try {
        const { data: session, error } = await supabase
            .from('sessions')
            .insert([
                { data: data } // We store the TimeSession object in the 'data' column
            ])
            .select('id')
            .single();

        if (error) {
            console.error('Error creating session:', error);
            return null;
        }

        return session.id;
    } catch (err) {
        console.error('Unexpected error creating session:', err);
        return null;
    }
};

export const getSession = async (id: string): Promise<TimeSession | null> => {
    try {
        const { data: session, error } = await supabase
            .from('sessions')
            .select('data')
            .eq('id', id)
            .single();

        if (error) {
            console.error('Error fetching session:', error);
            return null;
        }

        return session.data as TimeSession;
    } catch (err) {
        console.error('Unexpected error fetching session:', err);
        return null;
    }
};
