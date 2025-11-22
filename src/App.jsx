import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Toaster } from '@/components/ui/toaster';
import AuthPage from '@/pages/AuthPage';
import ClientDashboard from '@/pages/ClientDashboard';
import AdminDashboard from '@/pages/AdminDashboard';
import { supabase } from '@/lib/supabase';

function App() {
  const [session, setSession] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        fetchUserProfile(session.user);
      } else {
        setIsLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetchUserProfile(session.user);
      } else {
        setCurrentUser(null);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (user) => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select(`nome, telefone, is_admin`)
      .eq('id', user.id)
      .single();

    if (error && error.code !== 'PGRST116') { // Ignore "no rows found" error for new users
      console.error('Error fetching profile:', error);
      setIsLoading(false);
      return;
    }

    if (data) {
      setCurrentUser({
        uid: user.id,
        email: user.email,
        name: data.nome,
        phone: data.telefone,
        isAdmin: data.is_admin,
      });
    } else {
      // If no profile found (e.g., brand new user before handle_new_user trigger populates it)
      setCurrentUser({
        uid: user.id,
        email: user.email,
        name: null, // Default or placeholder
        phone: null, // Default or placeholder
        isAdmin: false, // Default to not admin
      });
    }
    setShowAuth(false); // Close auth modal on successful login/signup
    setIsLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  // Admin user is logged in
  if (currentUser?.isAdmin) {
    return (
      <>
        <Helmet>
          <title>Golden Goal - Painel Administrativo</title>
          <meta name="description" content="Gerencie agendamentos, usuários e personalize seu campo de futebol" />
        </Helmet>
        <AdminDashboard user={currentUser} onLogout={handleLogout} />
        <Toaster />
      </>
    );
  }

  // Default view for clients (logged in or not)
  return (
    <>
      <Helmet>
        <title>Golden Goal - Centro Esportivo</title>
        <meta name="description" content="Agende horários e gerencie suas reservas no melhor campo de futebol da região" />
      </Helmet>
      <ClientDashboard 
        user={currentUser} 
        onLogout={handleLogout} 
        onLoginClick={() => setShowAuth(true)}
      />
      {showAuth && <AuthPage onClose={() => setShowAuth(false)} />}
      <Toaster />
    </>
  );
}

export default App;