import { useState } from "react";
import { useTradeStore, PriceAlert } from "@/hooks/useTradeStore";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Bell, Plus, Trash2, TrendingUp, TrendingDown, BellOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props {
  symbol: string;
  currentPrice?: number;
}

export function PriceAlertsDialog({ symbol, currentPrice }: Props) {
  const { priceAlerts, addAlert, removeAlert } = useTradeStore();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [price, setPrice] = useState(currentPrice?.toFixed(2) ?? "");
  const [condition, setCondition] = useState<"above" | "below">("above");
  const [label, setLabel] = useState("");
  const [notifyPopup, setNotifyPopup] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState(false);

  const symbolAlerts = priceAlerts.filter((a) => a.symbol === symbol);

  function handleCreate() {
    if (!price || isNaN(parseFloat(price))) {
      toast({ variant: "destructive", title: "Enter a valid price" });
      return;
    }
    addAlert({
      symbol,
      price: parseFloat(price),
      condition,
      label: label || undefined,
      notifyEmail,
      notifyPopup,
    });
    setPrice("");
    setLabel("");
    toast({ title: "Price alert created", description: `Alert set for ${symbol} ${condition} $${price}` });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className={`relative h-7 w-7 flex items-center justify-center rounded-lg transition-all ${
          symbolAlerts.length > 0 ? "text-amber-400 bg-amber-400/10 hover:bg-amber-400/20" : "text-muted-foreground hover:text-foreground hover:bg-muted"
        }`}>
          <Bell className="h-3.5 w-3.5" />
          {symbolAlerts.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 flex items-center justify-center bg-amber-400 text-[8px] font-black text-black rounded-full">
              {symbolAlerts.length}
            </span>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            Price Alerts — {symbol}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-border/50 bg-muted/10 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Create Alert</p>

            <div className="flex gap-2">
              <button
                onClick={() => setCondition("above")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold border transition-all ${
                  condition === "above" ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400" : "border-border/50 text-muted-foreground hover:border-emerald-500/20"
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" /> Above
              </button>
              <button
                onClick={() => setCondition("below")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold border transition-all ${
                  condition === "below" ? "bg-red-500/15 border-red-500/40 text-red-400" : "border-border/50 text-muted-foreground hover:border-red-500/20"
                }`}
              >
                <TrendingDown className="h-3.5 w-3.5" /> Below
              </button>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Target Price (USDT)</Label>
              <div className="relative">
                <Input
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={currentPrice?.toFixed(2) ?? "0.00"}
                  className="pr-14 font-mono text-sm"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">USDT</span>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Label (optional)</Label>
              <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Take profit level" className="text-sm" />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Switch checked={notifyPopup} onCheckedChange={setNotifyPopup} id="alert-popup" />
                <Label htmlFor="alert-popup" className="text-xs cursor-pointer">Popup</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={notifyEmail} onCheckedChange={setNotifyEmail} id="alert-email" />
                <Label htmlFor="alert-email" className="text-xs cursor-pointer">Email</Label>
              </div>
            </div>

            <Button onClick={handleCreate} className="w-full" size="sm">
              <Plus className="h-3.5 w-3.5 mr-1.5" /> Create Alert
            </Button>
          </div>

          {symbolAlerts.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Active Alerts ({symbolAlerts.length})</p>
              {symbolAlerts.map((alert) => (
                <div key={alert.id} className={`flex items-center gap-3 p-3 rounded-lg border ${
                  alert.triggered ? "border-muted bg-muted/10 opacity-50" : "border-border/50 bg-muted/5"
                }`}>
                  {alert.condition === "above"
                    ? <TrendingUp className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    : <TrendingDown className="h-3.5 w-3.5 text-red-400 shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-mono font-bold">{alert.condition} ${alert.price.toFixed(2)}</div>
                    {alert.label && <div className="text-[10px] text-muted-foreground truncate">{alert.label}</div>}
                    <div className="flex gap-2 mt-0.5">
                      {alert.notifyPopup && <span className="text-[9px] text-primary">Popup</span>}
                      {alert.notifyEmail && <span className="text-[9px] text-primary">Email</span>}
                    </div>
                  </div>
                  {alert.triggered && <BellOff className="h-3 w-3 text-muted-foreground shrink-0" />}
                  <button
                    onClick={() => removeAlert(alert.id)}
                    className="text-muted-foreground hover:text-red-400 p-1 rounded transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {symbolAlerts.length === 0 && (
            <div className="text-center py-4 text-muted-foreground">
              <BellOff className="h-6 w-6 mx-auto mb-1.5 opacity-30" />
              <p className="text-xs">No alerts for {symbol}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
