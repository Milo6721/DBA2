import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  TrendingUp,
  Plus,
  Wallet,
  BarChart3,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react";
import type { Investment } from "@shared/schema";

const investmentOptions = [
  {
    id: "safe",
    name: "Bezpieczna lokata",
    description: "Niski zwrot, minimalne ryzyko",
    returnRate: 5,
    minAmount: 10,
    duration: "30 dni",
    risk: "Niskie",
    color: "text-chart-2",
  },
  {
    id: "balanced",
    name: "Zrównoważony portfel",
    description: "Średni zwrot, umiarkowane ryzyko",
    returnRate: 15,
    minAmount: 50,
    duration: "60 dni",
    risk: "Średnie",
    color: "text-chart-4",
  },
  {
    id: "aggressive",
    name: "Agresywny wzrost",
    description: "Wysoki zwrot, wysokie ryzyko",
    returnRate: 30,
    minAmount: 100,
    duration: "90 dni",
    risk: "Wysokie",
    color: "text-destructive",
  },
];

export default function Investments() {
  const { toast } = useToast();
  const [selectedOption, setSelectedOption] = useState<typeof investmentOptions[0] | null>(null);
  const [amount, setAmount] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: balance, isLoading: balanceLoading } = useQuery<{ balance: number }>({
    queryKey: ["/api/account/balance"],
  });

  const { data: investments, isLoading: investmentsLoading } = useQuery<Investment[]>({
    queryKey: ["/api/investments"],
  });

  const investMutation = useMutation({
    mutationFn: async (data: { name: string; amount: number; returnRate: number }) => {
      const response = await apiRequest("POST", "/api/investments", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Inwestycja utworzona",
        description: `Zainwestowano ${amount} MGS w "${selectedOption?.name}"`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/investments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/account/balance"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setDialogOpen(false);
      setAmount("");
      setSelectedOption(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się utworzyć inwestycji",
        variant: "destructive",
      });
    },
  });

  const formatMGS = (val: number) => {
    return new Intl.NumberFormat("pl-PL", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val);
  };

  const handleInvest = () => {
    if (!selectedOption || !amount) return;

    const amountNum = parseFloat(amount);
    if (amountNum < selectedOption.minAmount) {
      toast({
        title: "Za mała kwota",
        description: `Minimalna inwestycja to ${selectedOption.minAmount} MGS`,
        variant: "destructive",
      });
      return;
    }

    if (balance && amountNum > balance.balance) {
      toast({
        title: "Niewystarczające środki",
        description: "Nie masz wystarczających środków",
        variant: "destructive",
      });
      return;
    }

    investMutation.mutate({
      name: selectedOption.name,
      amount: amountNum,
      returnRate: selectedOption.returnRate,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="default"><Clock className="mr-1 h-3 w-3" /> Aktywna</Badge>;
      case "completed":
        return <Badge variant="secondary" className="bg-chart-2/20 text-chart-2"><CheckCircle className="mr-1 h-3 w-3" /> Zakończona</Badge>;
      case "cancelled":
        return <Badge variant="destructive"><XCircle className="mr-1 h-3 w-3" /> Anulowana</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const activeInvestments = investments?.filter((i) => i.status === "active") || [];
  const totalInvested = activeInvestments.reduce((sum, i) => sum + i.amount, 0);
  const expectedReturn = activeInvestments.reduce(
    (sum, i) => sum + i.amount * (1 + i.returnRate / 100),
    0
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold">Inwestycje</h1>
          <p className="text-muted-foreground">Pomnażaj swoje MGS</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-new-investment">
              <Plus className="mr-2 h-4 w-4" />
              Nowa inwestycja
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Nowa inwestycja</DialogTitle>
              <DialogDescription>
                Wybierz rodzaj inwestycji i kwotę
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid gap-3">
                {investmentOptions.map((option) => (
                  <div
                    key={option.id}
                    className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                      selectedOption?.id === option.id
                        ? "border-primary bg-primary/5"
                        : "hover-elevate"
                    }`}
                    onClick={() => setSelectedOption(option)}
                    data-testid={`option-${option.id}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-semibold">{option.name}</span>
                      <Badge variant="outline" className={option.color}>
                        +{option.returnRate}%
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {option.description}
                    </p>
                    <div className="flex gap-4 text-xs text-muted-foreground">
                      <span>Min: {option.minAmount} MGS</span>
                      <span>Czas: {option.duration}</span>
                      <span>Ryzyko: {option.risk}</span>
                    </div>
                  </div>
                ))}
              </div>

              {selectedOption && (
                <div className="space-y-2">
                  <Label htmlFor="invest-amount">Kwota inwestycji (MGS)</Label>
                  <div className="relative">
                    <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="invest-amount"
                      type="number"
                      step="0.01"
                      min={selectedOption.minAmount}
                      placeholder={`Min. ${selectedOption.minAmount}`}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="pl-10 font-mono"
                      data-testid="input-invest-amount"
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Dostępne: {formatMGS(balance?.balance || 0)} MGS
                  </p>
                  {amount && parseFloat(amount) > 0 && (
                    <div className="p-3 rounded-lg bg-chart-2/10 text-chart-2">
                      <p className="text-sm font-medium">
                        Oczekiwany zwrot: {formatMGS(parseFloat(amount) * (1 + selectedOption.returnRate / 100))} MGS
                      </p>
                      <p className="text-xs opacity-80">
                        Zysk: +{formatMGS(parseFloat(amount) * selectedOption.returnRate / 100)} MGS ({selectedOption.returnRate}%)
                      </p>
                    </div>
                  )}
                </div>
              )}

              <Button
                className="w-full"
                onClick={handleInvest}
                disabled={!selectedOption || !amount || parseFloat(amount) < (selectedOption?.minAmount || 0) || investMutation.isPending}
                data-testid="button-confirm-investment"
              >
                {investMutation.isPending ? "Przetwarzanie..." : "Zainwestuj"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Dostępne środki</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {balanceLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold font-mono" data-testid="text-balance">
                {formatMGS(balance?.balance || 0)} MGS
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Zainwestowano</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {investmentsLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold font-mono" data-testid="text-invested">
                {formatMGS(totalInvested)} MGS
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {activeInvestments.length} aktywnych inwestycji
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Oczekiwany zwrot</CardTitle>
            <BarChart3 className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            {investmentsLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold font-mono text-chart-2" data-testid="text-expected-return">
                {formatMGS(expectedReturn)} MGS
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              +{formatMGS(expectedReturn - totalInvested)} MGS zysku
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Active Investments */}
      <Card>
        <CardHeader>
          <CardTitle>Moje inwestycje</CardTitle>
          <CardDescription>Lista wszystkich Twoich inwestycji</CardDescription>
        </CardHeader>
        <CardContent>
          {investmentsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : investments && investments.length > 0 ? (
            <div className="space-y-4">
              {investments.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 rounded-lg bg-accent/30"
                  data-testid={`investment-${inv.id}`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div>
                      <p className="font-semibold">{inv.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Zwrot: +{inv.returnRate}%
                      </p>
                    </div>
                    {getStatusBadge(inv.status || "active")}
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Zainwestowano</p>
                      <p className="font-mono font-semibold">{formatMGS(inv.amount)} MGS</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Oczekiwany zwrot</p>
                      <p className="font-mono font-semibold text-chart-2">
                        {formatMGS(inv.amount * (1 + inv.returnRate / 100))} MGS
                      </p>
                    </div>
                  </div>
                  {inv.status === "active" && (
                    <div className="mt-3">
                      <Progress value={65} className="h-2" />
                      <p className="text-xs text-muted-foreground mt-1">W trakcie</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <TrendingUp className="mx-auto h-12 w-12 mb-3 opacity-50" />
              <p>Brak inwestycji</p>
              <p className="text-sm">Rozpocznij inwestowanie już teraz</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
