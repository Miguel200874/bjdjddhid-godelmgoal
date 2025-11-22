import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Calendar, Settings, LogOut, BarChart3, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import UserManagement from '@/components/admin/UserManagement';
import BookingManagement from '@/components/admin/BookingManagement';
import FieldSettings from '@/components/admin/FieldSettings';
import Statistics from '@/components/admin/Statistics';
import AvailabilitySettings from '@/components/admin/AvailabilitySettings';
import { supabase } from '@/lib/supabase';

const AdminDashboard = ({ user, onLogout }) => {
  const [settings, setSettings] = useState(null);
  const [activeTab, setActiveTab] = useState('stats');

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase.from('settings').select('settings').eq('id', 'field').single();
      if (data && data.settings) {
        setSettings(data.settings);
      }
    };
    fetchSettings();

    const channel = supabase.channel('realtime-settings')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'settings', filter: 'id=eq.field' }, (payload) => {
        setSettings(payload.new.settings);
      }).subscribe();
    
    return () => {
        supabase.removeChannel(channel);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-green-50 to-emerald-50">
      <header className="glass-effect sticky top-0 z-50 border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {settings?.logo && (
                <img src={settings.logo} alt="Logo" className="w-12 h-12 rounded-xl object-contain bg-white p-1 shadow-lg" />
              )}
              <div>
                <h1 className="text-xl font-bold gradient-text">Painel Administrativo</h1>
                <p className="text-sm text-gray-600">Bem-vindo, {user.name || 'Admin'}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={onLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 sm:grid-cols-5 gap-2">
              <TabsTrigger value="stats" className="flex-col sm:flex-row h-auto sm:h-10 p-3 sm:p-2 gap-2">
                <BarChart3 className="w-5 h-5" />
                <span>Estatísticas</span>
              </TabsTrigger>
              <TabsTrigger value="bookings" className="flex-col sm:flex-row h-auto sm:h-10 p-3 sm:p-2 gap-2">
                <Calendar className="w-5 h-5" />
                <span>Agendamentos</span>
              </TabsTrigger>
              <TabsTrigger value="users" className="flex-col sm:flex-row h-auto sm:h-10 p-3 sm:p-2 gap-2">
                <Users className="w-5 h-5" />
                <span>Usuários</span>
              </TabsTrigger>
              <TabsTrigger value="availability" className="flex-col sm:flex-row h-auto sm:h-10 p-3 sm:p-2 gap-2">
                <Clock className="w-5 h-5" />
                <span>Disponibilidade</span>
              </TabsTrigger>
               <TabsTrigger value="settings" className="flex-col sm:flex-row h-auto sm:h-10 p-3 sm:p-2 gap-2 col-span-3 sm:col-span-1">
                <Settings className="w-5 h-5" />
                <span>Configurações</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="stats">
              <Statistics onNavigate={setActiveTab} />
            </TabsContent>

            <TabsContent value="bookings">
              <BookingManagement />
            </TabsContent>

            <TabsContent value="users">
              <UserManagement />
            </TabsContent>

            <TabsContent value="availability">
              <AvailabilitySettings />
            </TabsContent>

            <TabsContent value="settings">
              <FieldSettings />
            </TabsContent>
          </Tabs>
        </motion.div>
      </main>
    </div>
  );
};

export default AdminDashboard;