import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, Edit, Trash2, ShieldCheck, Shield, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';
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

const BookingList = ({ userId, isAdmin }) => {
  const [bookings, setBookings] = useState([]);
  const [editingBooking, setEditingBooking] = useState(null);

  const loadBookings = async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Start of today for date comparison
    const dateStr = today.toISOString().split('T')[0];
    const timeStr = today.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false });
    
    let query = supabase.from('bookings')
      .select('*, profiles(nome), manual_profiles(nome)')
      .or(`date.gt.${dateStr},and(date.eq.${dateStr},time.gte.${timeStr})`) // Future bookings or today's future bookings
      .order('date', { ascending: true })
      .order('time', { ascending: true });

    if (!isAdmin && userId) {
      query = query.eq('user_id', userId);
    } else if (!isAdmin && !userId) {
      setBookings([]);
      return;
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching bookings:', error);
    } else {
      setBookings(data.filter(b => b.status !== 'cancelled') || []);
    }
  };

  useEffect(() => {
    if (isAdmin || userId) {
      loadBookings();
    }
    
    const channel = supabase.channel('realtime-bookings-list')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, (payload) => {
            loadBookings();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'manual_profiles' }, (payload) => {
            loadBookings();
        })
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    }
  }, [userId, isAdmin]);

  // Set interval to refilter bookings and remove past ones
  useEffect(() => {
    const intervalId = setInterval(() => {
        loadBookings();
    }, 60000); // Check every minute

    return () => clearInterval(intervalId);
  }, [isAdmin, userId]);

  const handleDeleteBooking = async (bookingId) => {
    const { error } = await supabase.from('bookings').delete().eq('id', bookingId);
    
    if (error) {
      toast({ title: "Erro", description: "Não foi possível apagar o agendamento.", variant: "destructive" });
    } else {
      toast({ title: "Sucesso!", description: "Agendamento apagado permanentemente." });
    }
  };
  
  const handleUpdateBooking = async () => {
    if (!editingBooking) return;
    if (!editingBooking.time) {
        toast({ title: "Erro", description: "O campo de hora não pode estar vazio.", variant: "destructive" });
        return;
    }

    const { error } = await supabase.from('bookings').update({
        date: editingBooking.date,
        time: editingBooking.time,
      }).eq('id', editingBooking.id);

    if (error) {
       toast({ title: "Erro", description: "Não foi possível atualizar o agendamento.", variant: "destructive" });
    } else {
      toast({ title: "Agendamento atualizado", description: "As informações foram salvas." });
      setEditingBooking(null);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    const date = new Date(year, month - 1, day);
    date.setUTCHours(12); // Avoid timezone issues
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  };
  
  if (bookings.length === 0) {
    return (
      <Card className="p-12 glass-effect text-center">
        <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-400" />
        <h3 className="text-xl font-semibold mb-2">Nenhum agendamento futuro</h3>
        <p className="text-gray-600">{isAdmin ? 'Não há agendamentos futuros no momento.' : 'Você ainda não tem agendamentos futuros.'}</p>
      </Card>
    );
  }

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <>
      <div className="space-y-4">
        {bookings.map((booking, idx) => {
          const clientName = booking.profiles?.nome || booking.manual_profiles?.nome || 'Cliente';
          const isToday = booking.date === todayStr;
          return (
          <motion.div key={booking.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }}>
            <Card className={`p-6 glass-effect hover:shadow-xl transition-all ${isToday ? 'border-green-500 border-2' : ''}`}>
               {isToday && <div className="absolute top-0 right-4 -mt-3 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">HOJE</div>}
              <div className="flex items-start justify-between">
                <div className="flex-1 space-y-2">
                  {isAdmin && (<p className="text-sm font-semibold text-green-600 mb-2 flex items-center gap-2"><User className="w-4 h-4" />{clientName}</p>)}
                  <div className="flex items-center gap-2 text-gray-700">
                    <Calendar className="w-4 h-4" />
                    <span className="font-medium">{formatDate(booking.date)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-700">
                    <Clock className="w-4 h-4" />
                    <span className="font-medium">{booking.time}</span>
                  </div>
                   <div className="flex items-center gap-2 text-gray-700">
                    {booking.field_number === 1 ? <ShieldCheck className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                    <span className="font-medium">Campo {booking.field_number}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                   {(isAdmin || booking.user_id === userId) && (
                    <Dialog onOpenChange={(isOpen) => !isOpen && setEditingBooking(null)}>
                      <DialogTrigger asChild>
                        {isAdmin ? (
                           <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setEditingBooking(booking)}><Edit className="w-4 h-4" /></Button>
                        ) : null}
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Editar Agendamento</DialogTitle></DialogHeader>
                        {editingBooking && (
                          <div className="space-y-4 py-4">
                            <div>
                              <Label htmlFor="edit-date">Data</Label>
                              <Input id="edit-date" type="date" defaultValue={editingBooking.date} onChange={(e) => setEditingBooking({ ...editingBooking, date: e.target.value })}/>
                            </div>
                            <div>
                              <Label htmlFor="edit-time">Hora</Label>
                              <Input id="edit-time" type="time" defaultValue={editingBooking.time} onChange={(e) => setEditingBooking({ ...editingBooking, time: e.target.value })}/>
                            </div>
                          </div>
                        )}
                        <DialogFooter>
                          <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
                          <Button onClick={handleUpdateBooking}>Salvar Alterações</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                   )}
                   {(isAdmin || booking.user_id === userId) && (
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="destructive" size="icon" className="h-9 w-9"><Trash2 className="w-4 h-4" /></Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Confirmar Exclusão</DialogTitle>
                        <DialogDescription>Tem certeza que deseja apagar este agendamento? Esta ação é permanente.</DialogDescription>
                      </DialogHeader>
                      <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Voltar</Button></DialogClose>
                        <Button variant="destructive" onClick={() => handleDeleteBooking(booking.id)}>Sim, apagar</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                  )}
                </div>
              </div>
            </Card>
          </motion.div>
        )})}
      </div>
    </>
  );
};

export default BookingList;