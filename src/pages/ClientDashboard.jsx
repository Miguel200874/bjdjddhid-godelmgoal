import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Clock, LogOut, UserPlus, LogIn, MessageSquare, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import BookingCalendar from '@/components/BookingCalendar';
import BookingList from '@/components/BookingList';
import { supabase } from '@/lib/supabase';
const ClientDashboard = ({
  user,
  onLogout,
  onLoginClick
}) => {
  const [settings, setSettings] = useState(null);
  const [activeTab, setActiveTab] = useState('book');
  useEffect(() => {
    const fetchSettings = async () => {
      const {
        data,
      } = await supabase.from('settings').select('settings').eq('id', 'field').single();
      if (data && data.settings) {
        setSettings(data.settings);
      } else {
        const defaultSettings = {
          fieldName: 'Golden Goal',
          logo: 'https://horizons-cdn.hostinger.com/db7d4642-76f0-4042-8dd4-c364c461fef5/da33be1b2f82a0e8c4681842072df944.jpg',
          images: ['https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&h=600&fit=crop', 'https://images.unsplash.com/photo-1459865264687-595d652de67e?w=800&h=600&fit=crop'],
          location: 'Rua do Futebol, 123 - Centro',
          contactUrl: '',
          locationUrl: '',
        };
        setSettings(defaultSettings);
        console.warn("Field settings not found, using default.");
      }
    };
    fetchSettings();
    const channel = supabase.channel('realtime-client-settings').on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'settings',
      filter: 'id=eq.field'
    }, payload => {
      setSettings(payload.new.settings);
    }).subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleLinkClick = (url) => {
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  useEffect(() => {
    if (!user) {
      setActiveTab('book');
    }
  }, [user]);

  if (!settings) {
    return <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>;
  }
  return <div className="min-h-screen pb-20 bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50">
      <header className="glass-effect sticky top-0 z-40 border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src={settings.logo} alt="Logo" className="w-12 h-12 rounded-xl object-contain shadow-lg bg-white p-1" />
              <div>
                <h1 className="text-xl font-bold gradient-text">{settings.fieldName}</h1>
                {user ? <p className="text-sm text-gray-600">Olá, {user.name}!</p> : <p className="text-sm text-gray-600">Agende seu horário abaixo!</p>}
              </div>
            </div>
            {user ? <Button variant="outline" size="sm" onClick={onLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Sair
              </Button> : <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={onLoginClick}>
                  <LogIn className="w-4 h-4 mr-2" />
                  Entrar
                </Button>
                <Button size="sm" onClick={onLoginClick}>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Cadastrar
                </Button>
              </div>}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {(settings.images || ['', '']).map((img, idx) => img && <motion.div key={idx} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.1 }}>
                <img src={img} alt={`Campo ${idx + 1}`} className="w-full h-64 object-cover rounded-2xl shadow-xl" />
              </motion.div>)}
          </div>

          <Card className="p-6 mb-6 glass-effect">
            <div className="flex items-start gap-4">
              <MapPin className="w-6 h-6 text-green-600 mt-1 flex-shrink-0" />
              <div className="flex-1">
                <h3 className="font-semibold mb-2">Nosso Endereço</h3>
                <p className="text-gray-600 mb-4">{settings.location}</p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button onClick={() => handleLinkClick(settings.contactUrl)} className="flex-1" variant="outline" disabled={!settings.contactUrl}>
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Entrar em Contato
                  </Button>
                   <Button onClick={() => handleLinkClick(settings.locationUrl)} className="flex-1" disabled={!settings.locationUrl}>
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Ver no Mapa
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {user ? (
          <>
            <div className="flex gap-2 mb-6">
                <Button variant={activeTab === 'book' ? 'default' : 'outline'} onClick={() => setActiveTab('book')} className="flex-1">
                  <Calendar className="w-4 h-4 mr-2" />
                  Agendar Horário
                </Button>
                <Button variant={activeTab === 'mybookings' ? 'default' : 'outline'} onClick={() => setActiveTab('mybookings')} className="flex-1">
                  <Clock className="w-4 h-4 mr-2" />
                  Meus Agendamentos
                </Button>
            </div>
            {activeTab === 'book' && <BookingCalendar userId={user?.uid} onLoginClick={onLoginClick} />}
            {activeTab === 'mybookings' && <BookingList userId={user.uid} isAdmin={false} />}
          </>
        ) : (
          <BookingCalendar userId={null} onLoginClick={onLoginClick} />
        )}
      </main>
    </div>;
};
export default ClientDashboard;