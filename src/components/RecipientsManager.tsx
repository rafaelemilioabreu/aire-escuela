import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface Recipient { id: number; name: string; email: string; role: string; phone: string }

interface RecipientsManagerProps {
  recipients: Recipient[];
  onChange: (list: Recipient[]) => void;
}

export function RecipientsManager({ recipients, onChange }: RecipientsManagerProps) {
  const [form, setForm] = useState<Partial<Recipient>>({});
  const [editingId, setEditingId] = useState<number | null>(null);

  const startEdit = (r: Recipient) => {
    setForm(r);
    setEditingId(r.id);
  };

  const clearForm = () => { setForm({}); setEditingId(null); };

  const saveLocal = () => {
    if (!form.name || !form.email || !form.role || !form.phone) {
      // Keep UX minimal, validation only
      return;
    }
    if (editingId) {
      onChange(recipients.map(r => r.id === editingId ? { ...(r as Recipient), ...(form as Recipient) } : r));
    } else {
      const id = Math.max(0, ...recipients.map(r => r.id)) + 1;
      onChange([...recipients, { id, ...(form as Recipient) }]);
    }
    clearForm();
  };

  const removeLocal = (id: number) => {
    onChange(recipients.filter(r => r.id !== id));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Destinatarios de Alertas</CardTitle>
        <p className="text-sm text-gray-600">Gestiona quién recibe las notificaciones (se guardará al pulsar "Guardar Configuración").</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recipients.map(r => (
            <div key={r.id} className="p-4 border rounded-lg space-y-1">
              <p className="font-medium">{r.name}</p>
              <p className="text-sm text-gray-500">{r.email}</p>
              <p className="text-xs text-gray-400">{r.role} • {r.phone}</p>
              <div className="flex gap-2 mt-2">
                <Button variant="outline" size="sm" onClick={() => startEdit(r)}>Editar</Button>
                <Button variant="outline" size="sm" onClick={() => removeLocal(r.id)}>Eliminar</Button>
              </div>
            </div>
          ))}
        </div>

        <div className="border rounded-lg p-4 space-y-3">
          <p className="font-medium">{editingId ? 'Editar Destinatario' : 'Agregar Destinatario'}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Nombre</Label>
              <Input value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" value={form.email ?? ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <Label>Rol</Label>
              <Input value={form.role ?? ''} onChange={(e) => setForm({ ...form, role: e.target.value })} />
            </div>
            <div>
              <Label>Teléfono</Label>
              <Input value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={saveLocal}>Guardar en borrador</Button>
            <Button variant="outline" onClick={clearForm}>Limpiar</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
