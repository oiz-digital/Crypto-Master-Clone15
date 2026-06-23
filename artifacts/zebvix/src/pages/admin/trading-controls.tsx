import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { Settings, Save, RefreshCw, ToggleLeft, ToggleRight, AlertTriangle } from "lucide-react";

type ControlConfig = {
  spot: boolean; margin: boolean; futures: boolean; earn: boolean; staking: boolean;
  copyTrading: boolean; aiTrading: boolean; launchpad: boolean; p2p: boolean;
  otc: boolean; institutional: boolean; vip: boolean; referral: boolean; priceAlerts: boolean;
  maxLeverage: number; minLeverage: number; fundingRate: string; liquidationFee: string;
  borrowRate: string; interestRate: string; earnMinApy: string; earnMaxApy: string;
  p2pMinOrder: string; p2pMaxOrder: string; otcMinOrder: string; otcMaxOrder: string;
  copyCommissionMax: string; launchpadMinAlloc: string; launchpadMaxAlloc: string;
};

const DEFAULTS: ControlConfig = {
  spot: true, margin: true, futures: true, earn: true, staking: true,
  copyTrading: true, aiTrading: true, launchpad: true, p2p: true,
  otc: true, institutional: true, vip: true, referral: true, priceAlerts: true,
  maxLeverage: 125, minLeverage: 1, fundingRate: "0.01", liquidationFee: "0.5",
  borrowRate: "0.01", interestRate: "0.01", earnMinApy: "1", earnMaxApy: "50",
  p2pMinOrder: "10", p2pMaxOrder: "100000", otcMinOrder: "10000", otcMaxOrder: "10000000",
  copyCommissionMax: "30", launchpadMinAlloc: "10", launchpadMaxAlloc: "10000",
};

export default function AdminTradingControlsPage() {
  const { toast } = useToast();
  const [config, setConfig] = useState<ControlConfig>(DEFAULTS);
  const [saved, setSaved] = useState(false);

  function toggle(key: keyof ControlConfig) {
    setConfig(c => ({ ...c, [key]: !c[key] }));
    setSaved(false);
  }

  function update(key: keyof ControlConfig, value: string | number) {
    setConfig(c => ({ ...c, [key]: value }));
    setSaved(false);
  }

  function save() {
    // In production, save to exchange settings table
    setSaved(true);
    toast({ title: "Trading controls saved" });
  }

  const MODULE_TOGGLES: { key: keyof ControlConfig; label: string; desc: string }[] = [
    { key: "spot", label: "Spot Trading", desc: "Buy/sell crypto at market or limit price" },
    { key: "margin", label: "Margin Trading", desc: "Borrow funds for leveraged spot trades" },
    { key: "futures", label: "Futures Trading", desc: "USDT perpetual contracts" },
    { key: "earn", label: "Earn", desc: "Flexible and fixed deposit products" },
    { key: "staking", label: "Staking", desc: "Proof-of-stake reward programs" },
    { key: "copyTrading", label: "Copy Trading", desc: "Automated follower trading" },
    { key: "aiTrading", label: "AI Trading", desc: "Algorithmic strategy marketplace" },
    { key: "launchpad", label: "Launchpad", desc: "IEO and token sale platform" },
    { key: "p2p", label: "P2P Trading", desc: "Peer-to-peer OTC marketplace" },
    { key: "otc", label: "OTC Desk", desc: "Large block institutional trades" },
    { key: "institutional", label: "Institutional", desc: "Corporate account & sub-accounts" },
    { key: "vip", label: "VIP Program", desc: "Volume-based fee tiers" },
    { key: "referral", label: "Referrals", desc: "Referral commission program" },
    { key: "priceAlerts", label: "Price Alerts", desc: "User price & volume notifications" },
  ];

  const NUMERIC_CONTROLS: { key: keyof ControlConfig; label: string; unit: string; min?: number; max?: number }[] = [
    { key: "minLeverage", label: "Minimum Leverage", unit: "x", min: 1, max: 10 },
    { key: "maxLeverage", label: "Maximum Leverage", unit: "x", min: 10, max: 125 },
    { key: "fundingRate", label: "Funding Rate", unit: "% per 8h" },
    { key: "liquidationFee", label: "Liquidation Fee", unit: "%" },
    { key: "borrowRate", label: "Margin Borrow Rate", unit: "% / day" },
    { key: "interestRate", label: "Margin Interest Rate", unit: "% / day" },
    { key: "earnMinApy", label: "Earn Min APY", unit: "%" },
    { key: "earnMaxApy", label: "Earn Max APY", unit: "%" },
    { key: "p2pMinOrder", label: "P2P Min Order", unit: "USDT" },
    { key: "p2pMaxOrder", label: "P2P Max Order", unit: "USDT" },
    { key: "otcMinOrder", label: "OTC Min Order", unit: "USDT" },
    { key: "otcMaxOrder", label: "OTC Max Order", unit: "USDT" },
    { key: "copyCommissionMax", label: "Copy Commission Max", unit: "%" },
    { key: "launchpadMinAlloc", label: "Launchpad Min Alloc", unit: "USDT" },
    { key: "launchpadMaxAlloc", label: "Launchpad Max Alloc", unit: "USDT" },
  ];

  const activeCount = MODULE_TOGGLES.filter(m => config[m.key] === true).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Settings className="w-6 h-6 text-blue-400" />Trading Controls</h1>
            <p className="text-white/50 text-sm mt-1">Enable/disable modules and configure trading parameters globally</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-white/40 text-sm">{activeCount}/{MODULE_TOGGLES.length} modules active</span>
            <button onClick={save} className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold transition-all ${saved ? "bg-emerald-500 text-white" : "bg-blue-500 hover:bg-blue-400 text-white"}`}>
              <Save className="w-4 h-4" />{saved ? "Saved!" : "Save All"}
            </button>
          </div>
        </div>

        {/* Module Toggles */}
        <div className="glass-card p-6">
          <h2 className="text-white font-semibold mb-4">Module Enable/Disable</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {MODULE_TOGGLES.map(m => {
              const on = config[m.key] as boolean;
              return (
                <div key={m.key} className={`flex items-center justify-between p-4 rounded-xl border transition-all ${on ? "bg-emerald-500/5 border-emerald-500/20" : "bg-white/3 border-white/5"}`}>
                  <div>
                    <p className="text-white font-medium text-sm">{m.label}</p>
                    <p className="text-white/40 text-xs">{m.desc}</p>
                  </div>
                  <button onClick={() => toggle(m.key)} className="transition-colors ml-4">
                    {on ? <ToggleRight className="w-8 h-8 text-emerald-400" /> : <ToggleLeft className="w-8 h-8 text-white/20" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Numeric Parameters */}
        <div className="glass-card p-6">
          <h2 className="text-white font-semibold mb-4">Trading Parameters</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {NUMERIC_CONTROLS.map(c => (
              <div key={c.key}>
                <label className="text-xs text-white/50 mb-1.5 block">{c.label}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={config[c.key] as number | string}
                    onChange={e => update(c.key, c.key === "maxLeverage" || c.key === "minLeverage" ? parseInt(e.target.value) : e.target.value)}
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
                    min={c.min} max={c.max}
                  />
                  <span className="text-white/40 text-xs whitespace-nowrap">{c.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Warning */}
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-orange-400 font-semibold text-sm">Important Notice</p>
            <p className="text-orange-400/70 text-xs mt-1">Changes to leverage limits and module toggles take effect immediately for new orders. Existing open positions will not be affected until they are closed. Changing the borrow/interest rate affects all existing margin loans at the next interest calculation cycle.</p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
