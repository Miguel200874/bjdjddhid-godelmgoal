import React, { useState, useEffect } from 'react';
import { Clock, Save, Shield, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';

const daysOfWeek = {
  sunday: 'Domingo',
  monday: 'Segunda-feira',
  tuesday: 'Terça-feira',
  wednesday: 'Quarta-feira',
  thursday: 'Quinta-feira',
  friday: 'Sexta-feira',
  saturday: 'Sábado',
};

const allTimeSlots = [];
for (let i = 6; i < 24; i++) {
  const hour = i.toString().padStart(2, '0');
  allTimeSlots.push(`${hour}:00`);
  allTimeSlots.push(`${hour}:30`);
}

const AvailabilityEditor = ({ fieldNumber, availability, onToggleSlot, onToggleAllDay }) => {
  const fieldKey = `field${fieldNumber}`;

  return (
    <Card className="p-6 glass-effect w-full">
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-bold text-xl gradient-text flex items-center gap-2">
          {fieldNumber === 1 ? <ShieldCheck className="w-6 h-6" /> : <Shield className="w-6 h-6" />}
          Disponibilidade Campo {fieldNumber}
        </h3>
      </div>
      <div className="space-y-6">
        {Object.entries(daysOfWeek).map(([dayKey, dayName]) => (
          <div key={`${fieldKey}-${dayKey}`}>
            <div className="flex justify-between items-center mb-3">
              <h4 className="font-semibold">{dayName}</h4>
              <Button variant="outline" size="sm" onClick={() => onToggleAllDay(fieldKey, dayKey)}>
                Selecionar/Limpar dia todo
              </Button>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 gap-2">
              {allTimeSlots.map(time => {
                const isSelected = availability[fieldKey]?.[dayKey]?.includes(time);
                return (
                  <button
                    key={time}
                    onClick={() => onToggleSlot(fieldKey, dayKey, time)}
                    className={`p-2 rounded-lg font-medium transition-all text-center text-xs ${
                      isSelected
                        ? 'bg-gradient-to-br from-green-600 to-emerald-600 text-white shadow-md'
                        : 'bg-white hover:bg-green-50 border'
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};


const AvailabilitySettings = () => {
  const [availability, setAvailability] = useState({ field1: {}, field2: {} });

  useEffect(() => {
    const fetchAvailability = async () => {
      const { data } = await supabase.from('settings').select('settings').eq('id', 'availability').single();
      
      const initialAvailability = { field1: {}, field2: {} };
      Object.keys(daysOfWeek).forEach(day => {
        initialAvailability.field1[day] = [];
        initialAvailability.field2[day] = [];
      });

      if (data?.settings) {
        // Merge fetched data with initial structure to avoid errors
        const fetched = data.settings;
        setAvailability({
            field1: { ...initialAvailability.field1, ...(fetched.field1 || {}) },
            field2: { ...initialAvailability.field2, ...(fetched.field2 || {}) },
        });
      } else {
        setAvailability(initialAvailability);
      }
    };
    fetchAvailability();
  }, []);

  const handleToggleSlot = (fieldKey, day, slot) => {
    setAvailability(prev => {
      const daySlots = prev[fieldKey]?.[day] || [];
      const newSlots = daySlots.includes(slot)
        ? daySlots.filter(s => s !== slot)
        : [...daySlots, slot];
      return { ...prev, [fieldKey]: { ...prev[fieldKey], [day]: newSlots } };
    });
  };

  const toggleAllDay = (fieldKey, day) => {
    setAvailability(prev => {
      const daySlots = prev[fieldKey]?.[day] || [];
      const areAllSelected = allTimeSlots.every(slot => daySlots.includes(slot));
      const newDaySlots = areAllSelected ? [] : [...allTimeSlots];
      return { ...prev, [fieldKey]: { ...prev[fieldKey], [day]: newDaySlots } };
    });
  };

  const handleSave = async () => {
    const { error } = await supabase.from('settings').upsert({ id: 'availability', settings: availability });
    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Disponibilidade Salva! ✅", description: "Os horários disponíveis foram atualizados." });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold gradient-text flex items-center gap-2">
          <Clock className="w-6 h-6" />
          Definir Horários Disponíveis
        </h2>
        <Button onClick={handleSave} size="lg">
          <Save className="w-5 h-5 mr-2" />
          Salvar Todas as Disponibilidades
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        <AvailabilityEditor fieldNumber={1} availability={availability} onToggleSlot={handleToggleSlot} onToggleAllDay={toggleAllDay} />
        <AvailabilityEditor fieldNumber={2} availability={availability} onToggleSlot={handleToggleSlot} onToggleAllDay={toggleAllDay} />
      </div>
    </div>
  );
};

export default AvailabilitySettings;