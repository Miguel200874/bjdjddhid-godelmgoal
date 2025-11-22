import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dfyrcnvixbdgyzjvonlb.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRmeXJjbnZpeGJkZ3l6anZvbmxiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEwOTYwMjAsImV4cCI6MjA3NjY3MjAyMH0.UDl9JczZtrO2f2tgLWQXhCLZGmQ4foOGjI4ssrGURXc';

const customSupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

export default customSupabaseClient;

export { 
    customSupabaseClient,
    customSupabaseClient as supabase,
};
