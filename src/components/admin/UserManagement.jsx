import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Phone, Mail, Calendar, Trash2, Edit } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadUsers = async () => {
    const { data, error } = await supabase.from('profiles').select('id, nome, email, telefone, is_admin, criado_em').eq('is_admin', false).order('criado_em', { ascending: false });
    if (error) {
      console.error("Error loading users:", error);
    } else {
      setUsers(data);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);

    const { error } = await supabase.functions.invoke('delete-user', {
      body: JSON.stringify({ userId: userToDelete.id }),
    });

    setIsDeleting(false);

    if (error) {
      toast({ title: "Erro", description: `Não foi possível excluir o usuário: ${error.message}`, variant: "destructive" });
    } else {
      toast({ title: "Usuário Excluído", description: `${userToDelete.nome} foi removido permanentemente.` });
      setUserToDelete(null);
      loadUsers(); // Refresh the list
    }
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;
    const { error } = await supabase.from('profiles').update({
        nome: editingUser.nome,
        telefone: editingUser.telefone,
      }).eq('id', editingUser.id);
      
    if(error){
      toast({ title: "Erro", description: "Não foi possível atualizar o usuário.", variant: "destructive" });
    } else {
      toast({ title: "Usuário Atualizado", description: "As informações foram salvas." });
      setEditingUser(null);
      loadUsers();
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Data indisponível';
    return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold gradient-text flex items-center gap-2">
            <Users className="w-6 h-6" />
            Usuários Cadastrados
          </h2>
          <div className="bg-gradient-to-br from-green-600 to-emerald-600 text-white px-4 py-2 rounded-xl font-bold">
            {users.length} {users.length === 1 ? 'usuário' : 'usuários'}
          </div>
        </div>

        <div className="grid gap-4">
          {users.map((user, idx) => (
            <motion.div key={user.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}>
              <Card className="p-6 glass-effect hover:shadow-xl transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold mb-3">{user.nome}</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-gray-600"><Mail className="w-4 h-4" /><span>{user.email}</span></div>
                      <div className="flex items-center gap-2 text-gray-600"><Phone className="w-4 h-4" /><span>{user.telefone || 'Não informado'}</span></div>
                      <div className="flex items-center gap-2 text-gray-600"><Calendar className="w-4 h-4" /><span>Cadastrado em {formatDate(user.criado_em)}</span></div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Dialog onOpenChange={(isOpen) => !isOpen && setEditingUser(null)}>
                      <DialogTrigger asChild><Button variant="outline" size="sm" onClick={() => setEditingUser(user)}><Edit className="w-4 h-4" /></Button></DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Editar Usuário</DialogTitle></DialogHeader>
                        {editingUser && (
                          <div className="space-y-4 py-4">
                            <div>
                              <Label htmlFor="edit-name">Nome</Label>
                              <Input id="edit-name" value={editingUser.nome} onChange={(e) => setEditingUser({ ...editingUser, nome: e.target.value })}/>
                            </div>
                            <div>
                              <Label htmlFor="edit-phone">Telefone</Label>
                              <Input id="edit-phone" value={editingUser.telefone || ''} onChange={(e) => setEditingUser({ ...editingUser, telefone: e.target.value })}/>
                            </div>
                          </div>
                        )}
                        <DialogFooter>
                          <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
                          <Button onClick={handleUpdateUser}>Salvar Alterações</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                    <Dialog onOpenChange={(isOpen) => !isOpen && setUserToDelete(null)}>
                      <DialogTrigger asChild><Button variant="destructive" size="sm" onClick={() => setUserToDelete(user)}><Trash2 className="w-4 h-4" /></Button></DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Confirmar Exclusão</DialogTitle>
                          <DialogDescription>Tem certeza que deseja excluir o usuário {userToDelete?.nome}? Essa ação é permanente e removerá também o acesso de login.</DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                          <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
                          <DialogClose asChild>
                            <Button variant="destructive" onClick={handleDeleteUser} disabled={isDeleting}>
                              {isDeleting ? 'Excluindo...' : 'Sim, Excluir'}
                            </Button>
                          </DialogClose>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
          {users.length === 0 && (
            <Card className="p-12 glass-effect text-center">
              <Users className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold mb-2">Nenhum usuário cadastrado</h3>
              <p className="text-gray-600">Os usuários aparecerão aqui quando se cadastrarem.</p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
};

export default UserManagement;