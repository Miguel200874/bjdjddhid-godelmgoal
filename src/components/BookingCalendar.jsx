import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, Check, Shield, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';

const BookingCalendar = ({ userId, onLoginClick }) => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedSlot, setSelectedSlot] = useState(null); // {time, field}
  const [bookings, setBookings] = useState([]);
  const [availableSlots, setAvailableSlots] = useState({ field1: {}, field2: {} });

  const fetchAvailability = async () => {
    const { data } = await supabase.from('settings').select('settings').eq('id', 'availability').single();
    
    if (data?.settings) {
        setAvailableSlots({
            field1: data.settings.field1 || {},
            field2: data.settings.field2 || {},
        });
    } else {
      // Fallback if nothing is configured
      const defaultSlots = {};
      const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const allTimeSlots = [];
      for (let i = 6; i < 24; i++) {
        const hour = i.toString().padStart(2, '0');
        allTimeSlots.push(`${hour}:00`);
        allTimeSlots.push(`${hour}:30`);
      }
      days.forEach(day => defaultSlots[day] = allTimeSlots);
      setAvailableSlots({ field1: defaultSlots, field2: defaultSlots });
    }
  };
  
  const loadBookings = async () => {
    if (!selectedDate) return;
    const dateStr = selectedDate.toISOString().split('T')[0];
    const { data, error } = await supabase
      .from('bookings')
      .select('time, field_number')
      .eq('date', dateStr)
      .neq('status', 'cancelled');
    
    if (error) {
      console.error("Error fetching bookings:", error);
      toast({ title: "Erro ao carregar horários", description: "Não foi possível buscar os agendamentos. Tente novamente.", variant: "destructive" });
      setBookings([]);
    } else {
      setBookings(data || []);
    }
  };

  useEffect(() => {
    fetchAvailability();
    const channel = supabase.channel('realtime-availability')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'settings', filter: 'id=eq.availability' }, (payload) => {
            fetchAvailability();
        }).subscribe();

    return () => {
        supabase.removeChannel(channel);
    }
  }, []);
  
  useEffect(() => {
    loadBookings();
    setSelectedSlot(null);

    const channel = supabase.channel(`realtime-bookings-${selectedDate.toISOString().split('T')[0]}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings', filter: `date=eq.${selectedDate.toISOString().split('T')[0]}` }, (payload) => {
            loadBookings();
        }).subscribe();

    return () => {
        supabase.removeChannel(channel);
    }
  }, [selectedDate]);
  
  const isSlotBooked = (time, fieldNumber) => {
    return bookings.some(b => b.time === time && b.field_number === fieldNumber);
  };

  const handleBooking = async () => {
    if (!userId) {
      toast({ title: "Acesso Negado", description: "Você precisa fazer login para agendar um horário.", variant: "destructive" });
      onLoginClick();
      return;
    }
  
    if (!selectedSlot) {
      toast({ title: "Selecione um horário", description: "Por favor, escolha um horário e campo disponíveis.", variant: "destructive" });
      return;
    }

    const dateStr = selectedDate.toISOString().split('T')[0];

    const { error } = await supabase.from('bookings').insert([{
      user_id: userId,
      date: dateStr,
      time: selectedSlot.time,
      field_number: selectedSlot.field,
      status: 'confirmed',
    }]);

    if (error) {
      toast({ title: "Erro ao agendar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Agendamento confirmado! ⚽", description: `Campo ${selectedSlot.field} reservado para ${dateStr} às ${selectedSlot.time}` });
      loadBookings(); // Força a atualização da UI imediatamente
      setSelectedSlot(null);
    }
  };

  const getDaysInMonth = () => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = Array.from({ length: firstDay.getDay() }, () => null);
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  const changeMonth = (delta) => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + delta);
    setSelectedDate(newDate);
  };

  const days = getDaysInMonth();
  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][selectedDate.getDay()];
  
  const getSlotsForField = (fieldNumber) => {
    const fieldKey = `field${fieldNumber}`;
    return availableSlots[fieldKey]?.[dayOfWeek] || [];
  }

  return (
    <div className="space-y-6">
      <Card className="p-6 glass-effect">
        <h2 className="text-2xl font-bold gradient-text flex items-center gap-2 mb-6"><Calendar className="w-6 h-6" />Selecione a Data</h2>
        <div className="flex items-center justify-between mb-4">
          <Button variant="outline" onClick={() => changeMonth(-1)}>←</Button>
          <h3 className="text-lg font-semibold">{monthNames[selectedDate.getMonth()]} {selectedDate.getFullYear()}</h3>
          <Button variant="outline" onClick={() => changeMonth(1)}>→</Button>
        </div>
        <div className="grid grid-cols-7 gap-2 mb-4 text-center text-sm font-semibold text-gray-600">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => <div key={day} className="py-2">{day}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {days.map((day, idx) => {
            if (!day) return <div key={idx} />;
            const isSelected = day.toDateString() === selectedDate.toDateString();
            const isPast = day < new Date(new Date().setHours(0, 0, 0, 0));
            return (
              <motion.button
                key={idx}
                whileHover={{ scale: isPast ? 1 : 1.05 }}
                whileTap={{ scale: isPast ? 1 : 0.95 }}
                onClick={() => !isPast && setSelectedDate(day)}
                disabled={isPast}
                className={`aspect-square rounded-lg p-2 text-sm font-medium transition-all ${isSelected ? 'bg-gradient-to-br from-green-600 to-emerald-600 text-white shadow-lg' : ''} ${!isSelected && !isPast ? 'bg-white hover:bg-green-50 border' : ''} ${isPast ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : ''}`}
              >{day.getDate()}</motion.button>
            );
          })}
        </div>
      </Card>

      <Card className="p-6 glass-effect">
        <h2 className="text-2xl font-bold gradient-text flex items-center gap-2 mb-6"><Clock className="w-6 h-6" />Horários Disponíveis</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          {[1, 2].map(fieldNumber => (
            <div key={fieldNumber}>
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                {fieldNumber === 1 ? <ShieldCheck className="text-green-600" /> : <Shield className="text-green-600" />}
                Campo {fieldNumber}
              </h3>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {getSlotsForField(fieldNumber).length > 0 ? getSlotsForField(fieldNumber).sort().map(time => {
                  const isBooked = isSlotBooked(time, fieldNumber);
                  const isSelected = selectedSlot?.time === time && selectedSlot?.field === fieldNumber;
                  return (
                    <motion.button
                      key={`${fieldNumber}-${time}`}
                      whileHover={{ scale: isBooked ? 1 : 1.05 }}
                      whileTap={{ scale: isBooked ? 1 : 0.95 }}
                      onClick={() => !isBooked && setSelectedSlot({ time, field: fieldNumber })}
                      disabled={isBooked}
                      className={`p-3 rounded-xl font-medium transition-all text-xs ${isSelected ? 'bg-gradient-to-br from-green-600 to-emerald-600 text-white shadow-lg' : ''} ${!isSelected && !isBooked ? 'bg-white hover:bg-green-50 border' : ''} ${isBooked ? 'bg-gray-100 text-gray-400 cursor-not-allowed line-through' : ''}`}
                    >{time}</motion.button>
                  );
                }) : <p className="col-span-full text-center text-gray-500">Nenhum horário para este dia.</p>}
              </div>
            </div>
          ))}
        </div>
        
        <motion.div className="mt-8" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Button onClick={handleBooking} size="lg" className="w-full" disabled={!selectedSlot}>
            <Check className="w-5 h-5 mr-2" />
            {selectedSlot ? `Confirmar Campo ${selectedSlot.field} às ${selectedSlot.time}` : 'Escolha um Horário'}
          </Button>
        </motion.div>
      </Card>
    </div>
  );
};

export default BookingCalendar;