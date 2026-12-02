import { Download, KeyRound, Plus, Shield, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { adminFetch } from '../../lib/adminFetch';
import type { AdminMember, AdminRole } from '../../types/store';
import type { AdminDashboardState } from './adminTypes';

const BACKUP_SECTIONS = [
  { id: 'settings', label: 'إعدادات المتجر والتصميم' },
  { id: 'products', label: 'المنتجات' },
  { id: 'orders', label: 'الطلبات' },
  { id: 'customPages', label: 'الصفحات المخصصة' },
  { id: 'notifications', label: 'قنوات التنبيهات' },
  { id: 'sheetsConfig', label: 'إعدادات Google Sheets' },
  { id: 'admins', label: 'قائمة المشرفين' },
  { id: 'uploadedAssets', label: 'الصور المرفوعة' },
] as const;

export function TabSecurityBackup({
  data,
  onUpdate,
  onReloadAll,
}: {
  data: AdminDashboardState;
  onUpdate: (patch: Partial<AdminDashboardState>) => void;
  onReloadAll: () => Promise<void>;
}) {
  const [admins, setAdmins] = useState<AdminMember[]>(data.admins);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<AdminRole>('manager');
  const [rotatedCode, setRotatedCode] = useState<string | null>(null);
  const [restoreSections, setRestoreSections] = useState<string[]>(
    BACKUP_SECTIONS.map((s) => s.id)
  );
  const [notice, setNotice] = useState<string | null>(null);

  const saveAdmins = async (next: AdminMember[]) => {
    setAdmins(next);
    const res = await adminFetch('/api/admin/admins', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ admins: next }),
    });
    const json = (await res.json()) as { admins?: AdminMember[] };
    if (res.ok && json.admins) {
      onUpdate({ admins: json.admins });
      setNotice('تم حفظ قائمة المشرفين وصلاحياتهم.');
    }
  };

  const addAdmin = () => {
    if (!newName.trim() || !newEmail.trim()) return;
    const now = new Date().toISOString();
    const member: AdminMember = {
      id: `adm-${Date.now()}`,
      name: newName.trim(),
      email: newEmail.trim().toLowerCase(),
      role: newRole,
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    void saveAdmins([...admins, member]);
    setNewName('');
    setNewEmail('');
  };

  const handleRotateRecovery = async () => {
    const res = await adminFetch('/api/admin/security/rotate-recovery', { method: 'POST' });
    const json = (await res.json()) as { recoveryCode?: string };
    if (res.ok && json.recoveryCode) {
      setRotatedCode(json.recoveryCode);
    }
  };

  const handleExportBackup = async () => {
    const res = await adminFetch('/api/admin/backup/export');
    const json = await res.json();
    const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lilac-maroc-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const backup = JSON.parse(text) as Record<string, unknown>;
      const res = await adminFetch('/api/admin/backup/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backup, sections: restoreSections }),
      });
      if (!res.ok) throw new Error('فشل استيراد النسخة الاحتياطية.');
      setNotice('تم استيراد الأقسام المحددة من النسخة الاحتياطية بنجاح.');
      await onReloadAll();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'ملف JSON غير صالح.');
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="border border-[#D8C29E] bg-[#F4EBD9] px-4 py-2.5 text-xs font-semibold">
          {notice}
        </div>
      )}

      {/* Admins & Roles */}
      <section className="border border-[#E5DDD0] bg-white p-5 text-xs">
        <div className="flex items-center gap-2 border-b border-[#E5DDD0] pb-3">
          <Shield className="h-4 w-4 text-[#8B6E43]" />
          <h2 className="font-heading text-sm font-bold">إدارة المشرفين وصلاحيات الوصول (RBAC)</h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
          <input
            type="text"
            placeholder="اسم المشرف"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="border border-[#E5DDD0] px-3 py-2"
          />
          <input
            type="email"
            dir="ltr"
            placeholder="email@domain.com"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="border border-[#E5DDD0] px-3 py-2 text-left"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as AdminRole)}
            className="border border-[#E5DDD0] bg-[#FAF6EE] px-3 py-2"
          >
            <option value="super_admin">super_admin (كامل الصلاحيات)</option>
            <option value="manager">manager (الطلبات والمنتجات)</option>
            <option value="editor">editor (التصاميم والصفحات)</option>
          </select>
          <button
            type="button"
            onClick={addAdmin}
            className="inline-flex items-center justify-center gap-1 bg-[#1E1C1A] px-4 py-2 font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            إضافة مشرف
          </button>
        </div>

        <div className="mt-4 divide-y divide-[#E5DDD0] border border-[#E5DDD0]">
          {admins.map((adm) => (
            <div key={adm.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div>
                <p className="font-bold">{adm.name}</p>
                <p className="text-[#6C645B]" dir="ltr">
                  {adm.email}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={adm.role}
                  onChange={(e) =>
                    void saveAdmins(
                      admins.map((x) =>
                        x.id === adm.id ? { ...x, role: e.target.value as AdminRole } : x
                      )
                    )
                  }
                  className="border border-[#E5DDD0] bg-[#FAF6EE] px-2.5 py-1"
                >
                  <option value="super_admin">super_admin</option>
                  <option value="manager">manager</option>
                  <option value="editor">editor</option>
                </select>
                <button
                  type="button"
                  onClick={() => void saveAdmins(admins.filter((x) => x.id !== adm.id))}
                  className="border border-[#E5DDD0] p-1.5 text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recovery Code & Full Backup */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="border border-[#E5DDD0] bg-white p-5 text-xs">
          <div className="flex items-center gap-2 border-b border-[#E5DDD0] pb-3">
            <KeyRound className="h-4 w-4 text-[#8B6E43]" />
            <h2 className="font-heading text-sm font-bold">رمز الاسترداد الاحتياطي</h2>
          </div>
          <p className="mt-3 text-[#6C645B]">
            ولّدي رمز طوارئ جديداً لإبطال الرمز السابق وتأمين استرداد كلمة المرور.
          </p>
          <button
            type="button"
            onClick={handleRotateRecovery}
            className="mt-4 bg-[#1E1C1A] px-4 py-2 font-semibold text-white"
          >
            توليد رمز استرداد جديد
          </button>
          {rotatedCode && (
            <div
              dir="ltr"
              className="mt-3 border border-[#D8C29E] bg-[#F4EBD9] p-3 text-center font-mono text-sm font-bold"
            >
              {rotatedCode}
            </div>
          )}
        </section>

        <section className="border border-[#E5DDD0] bg-white p-5 text-xs">
          <h2 className="font-heading border-b border-[#E5DDD0] pb-3 text-sm font-bold">
            النسخ الاحتياطي الكامل والاسترجاع الانتقائي (JSON)
          </h2>
          <button
            type="button"
            onClick={handleExportBackup}
            className="mt-4 inline-flex items-center gap-2 bg-[#8B6E43] px-4 py-2 font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            تصدير نسخة احتياطية كاملة (تشمل الصور)
          </button>

          <div className="mt-4 border-t border-[#E5DDD0] pt-4">
            <p className="mb-2 font-semibold">اختاري الأقسام المراد استعادتها عند الاستيراد:</p>
            <div className="grid grid-cols-2 gap-1.5">
              {BACKUP_SECTIONS.map((sec) => (
                <label key={sec.id} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={restoreSections.includes(sec.id)}
                    onChange={(e) =>
                      setRestoreSections(
                        e.target.checked
                          ? [...restoreSections, sec.id]
                          : restoreSections.filter((x) => x !== sec.id)
                      )
                    }
                  />
                  <span>{sec.label}</span>
                </label>
              ))}
            </div>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 border border-[#1E1C1A] bg-[#FAF6EE] px-4 py-2 font-semibold">
              <Upload className="h-3.5 w-3.5" />
              استيراد ملف النسخة الاحتياطية JSON
              <input type="file" accept=".json,application/json" className="hidden" onChange={handleImportBackup} />
            </label>
          </div>
        </section>
      </div>

      {/* Audit Logs */}
      <section className="border border-[#E5DDD0] bg-white p-5 text-xs">
        <h2 className="font-heading mb-3 text-sm font-bold">
          سجل التدقيق الإداري (آخر {data.auditLogs.length} إجراء)
        </h2>
        <div className="max-h-72 overflow-y-auto border border-[#E5DDD0]">
          <table className="w-full text-right">
            <thead className="border-b border-[#E5DDD0] bg-[#FAF6EE] text-[#6C645B]">
              <tr>
                <th className="p-2.5">التوقيت</th>
                <th className="p-2.5">المشرف</th>
                <th className="p-2.5">الإجراء</th>
                <th className="p-2.5">التفاصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DDD0]">
              {data.auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="p-2.5 text-[#6C645B]">
                    {new Date(log.createdAt).toLocaleString('ar-MA')}
                  </td>
                  <td className="p-2.5 font-semibold">
                    {log.actor} ({log.role})
                  </td>
                  <td className="p-2.5 font-bold">{log.action}</td>
                  <td className="p-2.5 text-[#6C645B]">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
