import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Coins, Plus, Edit, Trash2, Search, Power, Globe, Network } from "lucide-react";

const COINS_DATA = [
  { id: 1, symbol: "BTC", name: "Bitcoin", network: "Bitcoin", precision: 8, status: "active", deposit: true, withdraw: true, price: 67420.00, pairs: 12 },
  { id: 2, symbol: "ETH", name: "Ethereum", network: "Ethereum", precision: 18, status: "active", deposit: true, withdraw: true, price: 3842.50, pairs: 9 },
  { id: 3, symbol: "USDT", name: "Tether USD", network: "Ethereum", precision: 6, status: "active", deposit: true, withdraw: true, price: 1.00, pairs: 24 },
  { id: 4, symbol: "BNB", name: "BNB", network: "BSC", precision: 18, status: "active", deposit: true, withdraw: true, price: 422.10, pairs: 8 },
  { id: 5, symbol: "SOL", name: "Solana", network: "Solana", precision: 9, status: "active", deposit: true, withdraw: true, price: 178.34, pairs: 6 },
  { id: 6, symbol: "MATIC", name: "Polygon", network: "Polygon", precision: 18, status: "active", deposit: true, withdraw: false, price: 0.78, pairs: 4 },
  { id: 7, symbol: "AVAX", name: "Avalanche", network: "Avalanche", precision: 18, status: "active", deposit: true, withdraw: true, price: 39.21, pairs: 3 },
  { id: 8, symbol: "DOT", name: "Polkadot", network: "Polkadot", precision: 10, status: "inactive", deposit: false, withdraw: false, price: 7.82, pairs: 2 },
  { id: 9, symbol: "LINK", name: "Chainlink", network: "Ethereum", precision: 18, status: "active", deposit: true, withdraw: true, price: 18.94, pairs: 3 },
  { id: 10, symbol: "UNI", name: "Uniswap", network: "Ethereum", precision: 18, status: "maintenance", deposit: false, withdraw: false, price: 11.23, pairs: 2 },
];

const networkColors: Record<string, string> = {
  Bitcoin: "bg-orange-500/10 text-orange-400",
  Ethereum: "bg-blue-500/10 text-blue-400",
  BSC: "bg-yellow-500/10 text-yellow-400",
  Solana: "bg-violet-500/10 text-violet-400",
  Polygon: "bg-purple-500/10 text-purple-400",
  Avalanche: "bg-red-500/10 text-red-400",
  Polkadot: "bg-pink-500/10 text-pink-400",
};

export default function AdminCoins() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [editCoin, setEditCoin] = useState<any>(null);

  const filtered = COINS_DATA.filter(c => {
    const matchSearch = c.symbol.toLowerCase().includes(search.toLowerCase()) || c.name.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || c.status === filter;
    return matchSearch && matchFilter;
  });

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black tracking-tight">Coins Management</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Configure supported cryptocurrencies</p>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Coin
          </button>
        </div>

        {/* Stats */}
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          {[
            { label: "Total Coins", value: COINS_DATA.length },
            { label: "Active", value: COINS_DATA.filter(c => c.status === "active").length },
            { label: "Deposits On", value: COINS_DATA.filter(c => c.deposit).length },
            { label: "Withdrawals On", value: COINS_DATA.filter(c => c.withdraw).length },
          ].map(s => (
            <Card key={s.label} className="glass-card">
              <CardContent className="p-4">
                <div className="text-xl font-black">{s.value}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{s.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search coins..."
              className="w-full bg-muted/50 pl-9 pr-4 py-2 text-sm rounded-lg border border-border/50 focus:outline-none focus:border-primary/50"
            />
          </div>
          <div className="flex gap-2">
            {["all", "active", "inactive", "maintenance"].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors border ${
                  filter === f ? "border-primary/40 bg-primary/10 text-primary" : "border-border/50 bg-muted/30 text-muted-foreground hover:text-foreground"
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <Card className="glass-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[10px] text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">Coin</th>
                  <th className="px-5 py-3 text-left font-semibold">Network</th>
                  <th className="px-5 py-3 text-right font-semibold">Precision</th>
                  <th className="px-5 py-3 text-right font-semibold">Price</th>
                  <th className="px-5 py-3 text-right font-semibold">Pairs</th>
                  <th className="px-5 py-3 text-center font-semibold">Deposit</th>
                  <th className="px-5 py-3 text-center font-semibold">Withdraw</th>
                  <th className="px-5 py-3 text-center font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filtered.map(coin => (
                  <tr key={coin.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-black text-primary shrink-0">
                          {coin.symbol.slice(0, 2)}
                        </div>
                        <div>
                          <div className="text-sm font-bold">{coin.symbol}</div>
                          <div className="text-[10px] text-muted-foreground">{coin.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${networkColors[coin.network] || "bg-muted text-muted-foreground"}`}>
                        {coin.network}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs">{coin.precision}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs">${coin.price.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right text-xs">{coin.pairs}</td>
                    <td className="px-5 py-3 text-center">
                      <div className={`inline-flex h-4 w-4 rounded-full items-center justify-center mx-auto ${coin.deposit ? "bg-emerald-500/20 text-emerald-400" : "bg-muted text-muted-foreground"}`}>
                        <div className={`h-2 w-2 rounded-full ${coin.deposit ? "bg-emerald-400" : "bg-muted-foreground/30"}`} />
                      </div>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <div className={`inline-flex h-4 w-4 rounded-full items-center justify-center mx-auto ${coin.withdraw ? "bg-emerald-500/20 text-emerald-400" : "bg-muted text-muted-foreground"}`}>
                        <div className={`h-2 w-2 rounded-full ${coin.withdraw ? "bg-emerald-400" : "bg-muted-foreground/30"}`} />
                      </div>
                    </td>
                    <td className="px-5 py-3 text-center">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        coin.status === "active" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                        coin.status === "maintenance" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                        "bg-muted text-muted-foreground border-border/50"
                      }`}>
                        {coin.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setEditCoin(coin)} className="p-1.5 hover:bg-muted rounded transition-colors text-muted-foreground hover:text-foreground">
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button className="p-1.5 hover:bg-red-500/10 rounded transition-colors text-muted-foreground hover:text-red-400">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Edit/Add Modal */}
      {(showAdd || editCoin) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => { setShowAdd(false); setEditCoin(null); }} />
          <Card className="relative z-10 w-full max-w-lg glass-card border-border/50">
            <CardHeader className="py-4 px-5 border-b border-border/50">
              <CardTitle className="text-sm font-bold">{editCoin ? `Edit ${editCoin.symbol}` : "Add New Coin"}</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Symbol", placeholder: "BTC", value: editCoin?.symbol },
                  { label: "Name", placeholder: "Bitcoin", value: editCoin?.name },
                  { label: "Network", placeholder: "Bitcoin", value: editCoin?.network },
                  { label: "Precision", placeholder: "8", value: editCoin?.precision },
                ].map(f => (
                  <div key={f.label}>
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">{f.label}</label>
                    <input
                      defaultValue={f.value ?? ""}
                      placeholder={f.placeholder}
                      className="w-full bg-muted/50 text-sm px-3 py-2 rounded-lg border border-border/50 focus:outline-none focus:border-primary/50"
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: "Enable Deposit", defaultChecked: editCoin?.deposit ?? true },
                  { label: "Enable Withdrawal", defaultChecked: editCoin?.withdraw ?? true },
                  { label: "Active Status", defaultChecked: editCoin?.status === "active" },
                ].map(f => (
                  <label key={f.label} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked={f.defaultChecked} className="accent-primary" />
                    <span className="text-xs text-muted-foreground">{f.label}</span>
                  </label>
                ))}
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setShowAdd(false); setEditCoin(null); }}
                  className="flex-1 py-2 text-sm font-semibold bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border/50"
                >
                  Cancel
                </button>
                <button className="flex-1 py-2 text-sm font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                  {editCoin ? "Save Changes" : "Add Coin"}
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AdminLayout>
  );
}
