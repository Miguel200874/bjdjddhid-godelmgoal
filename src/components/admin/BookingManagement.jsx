import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Clock, Shield, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import BookingList from '@/components/BookingList';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ManualBookingForm = ({ onBookingAdded }) => {
    const [name, setName] = useState('');
    const [date, setDate] = useState('');
    const [field, setField] = useState('1');
    const [selectedTime, setSelectedTime] = useState('');
    const [availableSlots, setAvailableSlots] = useState([]);
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (!date || !field) {
            setAvailableSlots([]);
            return;
        }

        const fetchAvailableSlots = async () => {
            const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date(date + 'T00:00:00').getDay()];
            const fieldKey = `field${field}`;

            const { data: settingsData } = await supabase.from('settings').select('settings').eq('id', 'availability').single();
            const allConfiguredSlots = settingsData?.settings?.[fieldKey]?.[dayOfWeek] || [];

            const { data: bookingsData, error: bookingsError } = await supabase
                .from('bookings')
                .select('time')
                .eq('date', date)
                .eq('field_number', field)
                .neq('status', 'cancelled');

            if (bookingsError) {
                toast({ title: "Erro ao buscar horários", description: bookingsError.message, variant: "destructive" });
                setAvailableSlots([]);
                return;
            }

            const bookedTimes = bookingsData.map(b => b.time);
            const freeSlots = allConfiguredSlots.filter(slot => !bookedTimes.includes(slot));
            setAvailableSlots(freeSlots.sort());
            setSelectedTime(''); // Reset selected time when date/field changes
        };

        fetchAvailableSlots();
    }, [date, field]);

    const handleSubmit = async () => {
        if (!name || !date || !selectedTime || !field) {
            toast({ title: "Campos obrigatórios", description: "Nome, data, campo e horário são obrigatórios.", variant: "destructive" });
            return;
        }

        // Create manual profile first
        const { data: newProfile, error: profileInsertError } = await supabase
            .from('manual_profiles')
            .insert({ nome: name, telefone: null })
            .select()
            .single();

        if (profileInsertError) {
             toast({ title: "Erro ao salvar perfil manual", description: profileInsertError.message, variant: "destructive" });
             return;
        }

        // Then create booking linked to the manual profile
        const { error: bookingError } = await supabase.from('bookings').insert({
            date,
            time: selectedTime,
            field_number: parseInt(field, 10),
            status: 'confirmed_manual',
            manual_profile_id: newProfile.id,
        });

        if (bookingError) {
            toast({ title: "Erro ao criar agendamento", description: bookingError.message, variant: "destructive" });
            // Optional: rollback profile creation
            await supabase.from('manual_profiles').delete().eq('id', newProfile.id);
            return;
        }

        toast({ title: "Sucesso!", description: "Novo agendamento criado." });
        onBookingAdded();
        setIsOpen(false);
        // Reset form
        setName('');
        setDate('');
        setSelectedTime('');
        setField('1');
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Agendamento
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Novo Agendamento Manual</DialogTitle>
                    <DialogDescription>Preencha os detalhes abaixo para criar uma nova reserva.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div>
                        <Label htmlFor="manual-name">Nome do Cliente</Label>
                        <Input id="manual-name" value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="manual-date">Data</Label>
                            <Input id="manual-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                        </div>
                        <div>
                            <Label htmlFor="manual-field">Campo</Label>
                            <Select onValueChange={setField} defaultValue={field}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecione o campo" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1">Campo 1</SelectItem>
                                    <SelectItem value="2">Campo 2</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                     <div>
                        <Label>Horário Disponível</Label>
                        {date && field ? (
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-2 border rounded-md">
                                {availableSlots.length > 0 ? availableSlots.map(time => (
                                    <motion.button
                                        key={time}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={() => setSelectedTime(time)}
                                        className={`p-2 rounded-lg font-medium transition-all text-center text-xs ${
                                            selectedTime === time
                                            ? 'bg-gradient-to-br from-green-600 to-emerald-600 text-white shadow-md'
                                            : 'bg-white hover:bg-green-50 border'
                                        }`}
                                    >
                                        {time}
                                    </motion.button>
                                )) : <p className="col-span-full text-center text-sm text-gray-500 py-4">Nenhum horário livre.</p>}
                            </div>
                        ) : (
                            <div className="text-center text-sm text-gray-500 p-4 border rounded-md">
                                Selecione uma data e um campo para ver os horários.
                            </div>
                        )}
                    </div>
                </div>
                <DialogFooter>
                    <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
                    <Button onClick={handleSubmit} disabled={!name || !date || !selectedTime}>Salvar Agendamento</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


const BookingManagement = () => {
  const [listKey, setListKey] = useState(0);

  const handleBookingAdded = () => {
    setListKey(prevKey => prevKey + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold gradient-text flex items-center gap-2">
          <Calendar className="w-6 h-6" />
          Gerenciar Agendamentos
        </h2>
        <ManualBookingForm onBookingAdded={handleBookingAdded} />
      </div>
      <BookingList isAdmin={true} key={listKey} />
    </div>
  );
};

export default BookingManagement;