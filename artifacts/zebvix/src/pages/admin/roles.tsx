import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Shield, Plus, Edit, Trash2, Users, Lock, Check, ChevronDown, ChevronRight, Search } from "lucide-react";

const ROLES = [
  { id: 1, name: "Super Admin", description: "Full system access", color: "text-red-400 bg-red-500/10 border-red-500/20", users: 1, permissions: 128 },
  { id: 2, name: "Admin", description: "General admin access", color: "text-orange-400 bg-orange-500/10 border-orange-500/20", users: 3, permissions: 89 },
  { id: 3, name: "Finance Admin", description: "Finance & treasury access", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20", users: 2, permissions: 34 },
  { id: 4, name: "KYC Agent", description: "KYC review and approval", color: "text-blue-400 bg-blue-500/10 border-blue-500/20", users: 5, permissions: 12 },
  { id: 5, name: "Support Agent", description: "Customer support access", color: "text-violet-400 bg-violet-500/10 border-violet-500/20", users: 8, permissions: 8 },
  { id: 6, name: "Risk Analyst", description: "Risk & compliance monitoring", color: "text-amber-400 bg-amber-500/10 border-amber-500/20", users: 2, permissions: 18 },
  { id: 7, name: "Market Manager", description: "Market configuration", color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20", users: 1, permissions: 22 },
  { id: 8, name: "Read Only", description: "View-only access", color: "text-muted-foreground bg-muted border-border/50", users: 4, permissions: 6 },
];

const PERMISSION_GROUPS = [
  {
    group: "Users",
    permissions: ["view:users", "edit:users", "delete:users", "suspend:users", "freeze:users", "reset:password", "reset:2fa", "force:logout", "download:user-report"],
  },
  {
    group: "Trading",
    permissions: ["view:orders", "cancel:orders", "modify:orders", "view:trades", "pause:trading", "resume:trading", "emergency:stop"],
  },
  {
    group: "Finance",
    permissions: ["view:finance", "approve:deposits", "reject:deposits", "approve:withdrawals", "reject:withdrawals", "credit:wallet", "debit:wallet", "freeze:wallet"],
  },
  {
    group: "KYC",
    permissions: ["view:kyc", "approve:kyc", "reject:kyc", "request:resubmission", "manual:review"],
  },
  {
    group: "Markets",
    permissions: ["view:markets", "create:coin", "edit:coin", "delete:coin", "create:pair", "edit:pair", "halt:market", "resume:market"],
  },
  {
    group: "Admin",
    permissions: ["view:admin-panel", "manage:roles", "manage:permissions", "view:audit-logs", "manage:settings", "manage:feature-flags"],
  },
  {
    group: "System",
    permissions: ["view:health", "manage:system", "manage:backups", "view:monitoring", "emergency:shutdown", "emergency:restart"],
  },
];

export default function AdminRoles() {
  const [selectedRole, setSelectedRole] = useState<any>(ROLES[0]);
  const [showNewRole, setShowNewRole] = useState(false);
  const [searchPerm, setSearchPerm] = useState("");
  const [openGroups, setOpenGroups] = useState<string[]>(PERMISSION_GROUPS.map(g => g.group));

  const toggleGroup = (g: string) =>
    setOpenGroups(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);

  const filteredGroups = PERMISSION_GROUPS.map(g => ({
    ...g,
    permissions: g.permissions.filter(p => p.includes(searchPerm.toLowerCase())),
  })).filter(g => g.permissions.length > 0);

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Roles & Permissions</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Role-Based Access Control (RBAC)</p>
          </div>
          <button
            onClick={() => setShowNewRole(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Role
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Roles List */}
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 px-1">Roles ({ROLES.length})</p>
            {ROLES.map(role => (
              <button
                key={role.id}
                onClick={() => setSelectedRole(role)}
                className={`w-full text-left p-4 rounded-xl border transition-all ${
                  selectedRole?.id === role.id
                    ? "border-primary/40 bg-primary/5"
                    : "border-border/50 bg-card/30 hover:border-border hover:bg-muted/30"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded border ${role.color}`}>
                    {role.name}
                  </span>
                  {selectedRole?.id === role.id && <ChevronRight className="h-4 w-4 text-primary" />}
                </div>
                <p className="text-xs text-muted-foreground mb-2">{role.description}</p>
                <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" />{role.users} users</span>
                  <span className="flex items-center gap-1"><Lock className="h-3 w-3" />{role.permissions} perms</span>
                </div>
              </button>
            ))}
          </div>

          {/* Permissions Matrix */}
          <div className="lg:col-span-2">
            <Card className="glass-card">
              <CardHeader className="py-4 px-5 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    {selectedRole?.name} — Permissions
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                      <input
                        value={searchPerm}
                        onChange={e => setSearchPerm(e.target.value)}
                        placeholder="Search permissions..."
                        className="bg-muted/50 text-xs pl-7 pr-3 py-1.5 rounded-md border border-border/50 w-40 focus:outline-none focus:border-primary/50"
                      />
                    </div>
                    <button className="px-3 py-1.5 text-xs font-semibold bg-primary/10 text-primary border border-primary/20 rounded-lg hover:bg-primary/20 transition-colors">
                      <Edit className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                <div className="space-y-3">
                  {filteredGroups.map(({ group, permissions }) => (
                    <div key={group} className="border border-border/50 rounded-lg overflow-hidden">
                      <button
                        onClick={() => toggleGroup(group)}
                        className="w-full flex items-center justify-between px-4 py-2.5 bg-muted/30 hover:bg-muted/50 transition-colors"
                      >
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{group}</span>
                        <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${openGroups.includes(group) ? "rotate-180" : ""}`} />
                      </button>
                      {openGroups.includes(group) && (
                        <div className="p-3 grid grid-cols-2 gap-2">
                          {permissions.map(perm => (
                            <label key={perm} className="flex items-center gap-2 cursor-pointer group">
                              <div className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                Math.random() > 0.3
                                  ? "border-primary bg-primary/10"
                                  : "border-border/50 bg-transparent"
                              }`}>
                                {Math.random() > 0.3 && <Check className="h-2.5 w-2.5 text-primary" />}
                              </div>
                              <span className="text-[11px] font-mono text-muted-foreground group-hover:text-foreground transition-colors">
                                {perm}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Role Users Table */}
        <Card className="glass-card">
          <CardHeader className="py-4 px-5 border-b border-border/50">
            <CardTitle className="text-sm font-bold">Users with role: {selectedRole?.name}</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">User</th>
                  <th className="px-5 py-3 text-left font-semibold">Email</th>
                  <th className="px-5 py-3 text-left font-semibold">Assigned</th>
                  <th className="px-5 py-3 text-left font-semibold">Department</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {[
                  { name: "Alice Chen", email: "alice@zebvix.com", dept: "Operations", date: "2024-01-15" },
                  { name: "Bob Martinez", email: "bob@zebvix.com", dept: "Finance", date: "2024-02-20" },
                ].map((u, i) => (
                  <tr key={i} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                          {u.name[0]}
                        </div>
                        <span className="text-xs font-medium">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">{u.email}</td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">{u.date}</td>
                    <td className="px-5 py-3">
                      <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded">{u.dept}</span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button className="text-xs text-red-400 hover:text-red-300 transition-colors">Revoke</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
