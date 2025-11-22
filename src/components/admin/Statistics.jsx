import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Calendar, TrendingUp, Clock } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';

const Statistics = ({ onNavigate }) => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalBookings: 0,
    todayBookings: 0,
    weekBookings: 0,
  });

  const calculateStats = async () => {
    try {
      const { count: totalUsers, error: usersError } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('is_admin', false);
      
      const { data: bookings, error: bookingsError } = await supabase.from('bookings').select('date, status').neq('status', 'cancelled');
      
      if (usersError) throw usersError;
      if (bookingsError) throw bookingsError;

      const today = new Date().toISOString().split('T')[0];
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const weekAgoStr = weekAgo.toISOString().split('T')[0];
      
      const todayBookings = (bookings || []).filter(b => b.date === today).length;
      const weekBookings = (bookings || []).filter(b => b.date >= weekAgoStr).length;

      setStats({
        totalUsers: totalUsers || 0,
        totalBookings: (bookings || []).length,
        todayBookings,
        weekBookings,
      });
    } catch (error) {
      console.error("Error fetching stats: ", error);
    }
  };

  useEffect(() => {
    calculateStats();

    const channel = supabase.channel('realtime-stats')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, calculateStats)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, calculateStats)
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    }
  }, []);

  const statCards = [
    { id: 'users', title: 'Total de Usuários', value: stats.totalUsers, icon: Users, color: 'from-blue-600 to-blue-400' },
    { id: 'bookings_all', title: 'Agendamentos Ativos', value: stats.totalBookings, icon: Calendar, color: 'from-green-600 to-emerald-400' },
    { id: 'bookings', title: 'Agendamentos Hoje', value: stats.todayBookings, icon: Clock, color: 'from-purple-600 to-purple-400', clickable: true },
    { id: 'bookings_week', title: 'Últimos 7 Dias', value: stats.weekBookings, icon: TrendingUp, color: 'from-orange-600 to-orange-400' },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold gradient-text">Estatísticas</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, idx) => (
          <motion.div
            key={stat.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            onClick={() => stat.clickable && onNavigate('bookings')}
            className={stat.clickable ? 'cursor-pointer' : ''}
          >
            <Card className="p-6 glass-effect hover:shadow-xl transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.color}`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <h3 className="text-3xl font-bold mb-2">{stat.value}</h3>
              <p className="text-gray-600 text-sm">{stat.title}</p>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Statistics;