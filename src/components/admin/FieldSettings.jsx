import React, { useState, useEffect } from 'react';
import { Settings, Save, Image, MapPin, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';

const FieldSettings = () => {
  const [settings, setSettings] = useState({
    fieldName: 'Golden Goal',
    logo: 'https://horizons-cdn.hostinger.com/db7d4642-76f0-4042-8dd4-c364c461fef5/da33be1b2f82a0e8c4681842072df944.jpg',
    images: ['', ''],
    location: '',
    contactUrl: '',
    locationUrl: '',
  });

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase.from('settings').select('settings').eq('id', 'field').single();
      if (data && data.settings) {
        const fetchedSettings = data.settings;
        // Keep existing colors but remove from UI editing
        setSettings({
          fieldName: fetchedSettings.fieldName || 'Golden Goal',
          logo: fetchedSettings.logo || '',
          images: fetchedSettings.images || ['', ''],
          location: fetchedSettings.location || '',
          contactUrl: fetchedSettings.contactUrl || '',
          locationUrl: fetchedSettings.locationUrl || '',
          primaryColor: fetchedSettings.primaryColor || '#16a34a', // Keep value
          secondaryColor: fetchedSettings.secondaryColor || '#059669', // Keep value
        });
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    const { error } = await supabase.from('settings').upsert({ id: 'field', settings });
    if (error) {
      toast({ title: "Erro ao salvar", description: "Não foi possível salvar as configurações.", variant: "destructive" });
    } else {
      toast({ title: "Configurações salvas! ✅", description: "As alterações foram aplicadas com sucesso." });
    }
  };

  const updateImage = (index, value) => {
    const newImages = [...(settings.images || ['', ''])];
    newImages[index] = value;
    setSettings({ ...settings, images: newImages });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold gradient-text flex items-center gap-2"><Settings className="w-6 h-6" />Configurações do Campo</h2>

      <Card className="p-6 glass-effect">
        <div className="space-y-6">
          <div>
            <Label htmlFor="fieldName">Nome do Campo</Label>
            <Input id="fieldName" value={settings.fieldName} onChange={(e) => setSettings({ ...settings, fieldName: e.target.value })} placeholder="Arena Futebol Premium"/>
          </div>

          <div>
            <Label htmlFor="logo" className="flex items-center gap-2"><Image className="w-4 h-4" />URL do Logo</Label>
            <Input id="logo" value={settings.logo} onChange={(e) => setSettings({ ...settings, logo: e.target.value })} placeholder="https://exemplo.com/logo.png"/>
            {settings.logo && <img src={settings.logo} alt="Logo preview" className="mt-2 w-20 h-20 rounded-xl object-contain bg-white p-1" />}
          </div>

          <div>
            <Label className="flex items-center gap-2 mb-2"><Image className="w-4 h-4" />Imagens do Campo</Label>
            {(settings.images || ['', '']).map((img, idx) => (
              <div key={idx} className="mb-3">
                <Input value={img} onChange={(e) => updateImage(idx, e.target.value)} placeholder={`URL da imagem ${idx + 1}`}/>
                {img && <img src={img} alt={`Preview ${idx + 1}`} className="mt-2 w-full h-32 rounded-xl object-cover" />}
              </div>
            ))}
          </div>
          
          <div>
            <Label htmlFor="contactUrl" className="flex items-center gap-2"><MessageSquare className="w-4 h-4" />Link de Contato (WhatsApp)</Label>
            <Input id="contactUrl" value={settings.contactUrl} onChange={(e) => setSettings({ ...settings, contactUrl: e.target.value })} placeholder="https://wa.me/55119..."/>
          </div>

          <div>
            <Label htmlFor="locationText" className="flex items-center gap-2"><MapPin className="w-4 h-4" />Texto do Endereço</Label>
            <Input id="locationText" value={settings.location} onChange={(e) => setSettings({ ...settings, location: e.target.value })} placeholder="Rua do Futebol, 123 - Centro"/>
          </div>

          <div>
            <Label htmlFor="locationUrl">URL da Localização (Google Maps)</Label>
            <Input id="locationUrl" value={settings.locationUrl} onChange={(e) => setSettings({ ...settings, locationUrl: e.target.value })} placeholder="https://maps.app.goo.gl/..."/>
          </div>

          <Button onClick={handleSave} size="lg" className="w-full">
            <Save className="w-5 h-5 mr-2" />
            Salvar Configurações
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default FieldSettings;