'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/metadata/StatusBadge';

interface UserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  country?: string | null;
  status: string;
  lastLoginAt?: string | null;
  roles: Array<{ id: string; code: string; name: string }>;
}

interface RoleRow {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  permissions: Array<{ id: string; code: string; moduleKey: string }>;
}

interface PermRow {
  id: string;
  code: string;
  moduleKey: string;
  action: string;
}

export default function AdminUsersRolesPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [permissions, setPermissions] = useState<PermRow[]>([]);

  const [userForm, setUserForm] = useState({ firstName: '', lastName: '', email: '', password: 'TripLanka@2026!', roleCode: 'TRAVEL_COORDINATOR', country: 'Sri Lanka' });
  const [roleForm, setRoleForm] = useState({ code: '', name: '', description: '', permissionCodes: [] as string[] });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [u, r, p] = await Promise.all([
      apiFetch<UserRow[]>('/users'),
      apiFetch<RoleRow[]>('/roles'),
      apiFetch<PermRow[]>('/roles/permissions'),
    ]);
    setUsers(u.data ?? []);
    setRoles(r.data ?? []);
    setPermissions(p.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/users', {
        method: 'POST',
        body: JSON.stringify({ ...userForm, roleCodes: [userForm.roleCode] }),
      });
      setMsg(`User ${userForm.email} created.`);
      setUserForm({ ...userForm, firstName: '', lastName: '', email: '' });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const toggleUserStatus = async (u: UserRow) => {
    const nextStatus = u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await apiFetch(`/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
    await load();
  };

  const createRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/roles', { method: 'POST', body: JSON.stringify(roleForm) });
      setMsg(`Role ${roleForm.name} created with ${roleForm.permissionCodes.length} permissions.`);
      setRoleForm({ code: '', name: '', description: '', permissionCodes: [] });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users, Roles & Granular Permissions</h1>
        <p className="text-sm text-slate-600">Create staff & traveler accounts, toggle activation, and configure RBAC permission matrices.</p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={createUser} className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Create User</h2>
          <div className="grid grid-cols-2 gap-3">
            <Input required placeholder="First Name" value={userForm.firstName} onChange={(e) => setUserForm({ ...userForm, firstName: e.target.value })} />
            <Input required placeholder="Last Name" value={userForm.lastName} onChange={(e) => setUserForm({ ...userForm, lastName: e.target.value })} />
            <Input required type="email" placeholder="Email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
            <Input required type="password" placeholder="Initial Password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
          </div>
          <select value={userForm.roleCode} onChange={(e) => setUserForm({ ...userForm, roleCode: e.target.value })} className="w-full h-10 rounded-md border px-3 text-sm">
            {roles.map((r) => <option key={r.code} value={r.code}>{r.name} ({r.code})</option>)}
          </select>
          <Button type="submit" className="rounded-xl">Create User Account</Button>
        </form>

        <form onSubmit={createRole} className="bg-white rounded-3xl border p-6 space-y-3">
          <h2 className="font-bold text-lg">Create Custom Role</h2>
          <div className="grid grid-cols-2 gap-3">
            <Input required placeholder="Role Code (e.g. FLEET_CLERK)" value={roleForm.code} onChange={(e) => setRoleForm({ ...roleForm, code: e.target.value })} />
            <Input required placeholder="Display Name" value={roleForm.name} onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })} />
          </div>
          <div className="max-h-32 overflow-y-auto border rounded-xl p-3 flex flex-wrap gap-1.5">
            {permissions.map((p) => {
              const checked = roleForm.permissionCodes.includes(p.code);
              return (
                <button
                  type="button"
                  key={p.code}
                  onClick={() =>
                    setRoleForm({
                      ...roleForm,
                      permissionCodes: checked
                        ? roleForm.permissionCodes.filter((c) => c !== p.code)
                        : [...roleForm.permissionCodes, p.code],
                    })
                  }
                  className={`px-2 py-1 rounded-md text-[11px] font-medium border ${
                    checked ? 'bg-primary text-white border-primary' : 'bg-slate-50 text-slate-700'
                  }`}
                >
                  {p.code}
                </button>
              );
            })}
          </div>
          <Button type="submit" variant="secondary" className="rounded-xl">Create Role</Button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase text-slate-400 border-b bg-slate-50">
              <th className="p-3.5">User</th>
              <th className="p-3.5">Roles</th>
              <th className="p-3.5">Last Login</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-slate-100">
                <td className="p-3.5">
                  <p className="font-bold text-slate-900">{u.firstName} {u.lastName}</p>
                  <p className="text-xs text-slate-500">{u.email}</p>
                </td>
                <td className="p-3.5 text-xs font-semibold text-primary">{u.roles.map((r) => r.name).join(', ')}</td>
                <td className="p-3.5 text-xs text-slate-500">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}</td>
                <td className="p-3.5"><StatusBadge status={u.status} /></td>
                <td className="p-3.5 text-right">
                  <Button size="sm" variant="outline" onClick={() => toggleUserStatus(u)} className="rounded-xl text-xs">
                    {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
