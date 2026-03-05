import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  Building,
  BarChart3,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  AlertTriangle,
} from "lucide-react";
import type { Transaction, Store, Investment } from "@shared/schema";

export default function Dashboard() {
  const { user } = useAuth();

  const { data: stats, isLoading: statsLoading } = useQuery<{
    balance: number;
    totalIncome: number;
    totalExpenses: number;
    storesOwned: number;
    activeInvestments: number;
  }>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: transactions, isLoading: txLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions", "recent"],
  });

  const { data: stores, isLoading: storesLoading } = useQuery<Store[]>({
    queryKey: ["/api/stores/owned"],
  });

  const formatMGS = (amount: number) => {
    return new Intl.NumberFormat("pl-PL", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "deposit":
      case "transfer_in":
      case "store_income":
        return <ArrowDownLeft className="h-4 w-4 text-chart-2" />;
      case "withdrawal":
      case "transfer_out":
      case "investment":
        return <ArrowUpRight className="h-4 w-4 text-destructive" />;
      default:
        return <ArrowRightLeft className="h-4 w-4" />;
    }
  };

  const getTransactionLabel = (type: string) => {
    switch (type) {
      case "deposit":
        return "Wpłata";
      case "withdrawal":
        return "Wypłata";
      case "transfer_in":
        return "Przelew przychodzący";
      case "transfer_out":
        return "Przelew wychodzący";
      case "investment":
        return "Inwestycja";
      case "store_income":
        return "Przychód ze sklepu";
      default:
        return type;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold">Witaj, {user?.username}!</h1>
          <p className="text-muted-foreground">Twój przegląd finansowy</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link href="/transfers">
            <Button data-testid="button-quick-transfer">
              <ArrowRightLeft className="mr-2 h-4 w-4" />
              Nowy przelew
            </Button>
          </Link>
          <Link href="/investments">
            <Button variant="outline" data-testid="button-quick-invest">
              <TrendingUp className="mr-2 h-4 w-4" />
              Inwestuj
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Saldo</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold font-mono" data-testid="text-balance">
                {formatMGS(stats?.balance || 0)} MGS
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">Dostępne środki</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Przychody</CardTitle>
            <TrendingUp className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold font-mono text-chart-2" data-testid="text-income">
                +{formatMGS(stats?.totalIncome || 0)} MGS
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">W tym miesiącu</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Wydatki</CardTitle>
            <TrendingDown className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold font-mono text-destructive" data-testid="text-expenses">
                -{formatMGS(stats?.totalExpenses || 0)} MGS
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">W tym miesiącu</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Aktywa</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold" data-testid="text-assets">
                {stats?.storesOwned || 0} sklepów
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {stats?.activeInvestments || 0} aktywnych inwestycji
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Ostatnie transakcje</CardTitle>
            <Link href="/transactions">
              <Button variant="ghost" size="sm" data-testid="link-all-transactions">
                Zobacz wszystkie
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {txLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : transactions && transactions.length > 0 ? (
              <div className="space-y-3">
                {transactions.slice(0, 5).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-accent/30 hover-elevate"
                    data-testid={`transaction-${tx.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center">
                        {getTransactionIcon(tx.type)}
                      </div>
                      <div>
                        <p className="font-medium">{getTransactionLabel(tx.type)}</p>
                        <p className="text-sm text-muted-foreground">
                          {tx.description || "Brak opisu"}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-mono font-semibold ${
                          tx.type.includes("in") || tx.type === "deposit" || tx.type === "store_income"
                            ? "text-chart-2"
                            : "text-destructive"
                        }`}
                      >
                        {tx.type.includes("in") || tx.type === "deposit" || tx.type === "store_income"
                          ? "+"
                          : "-"}
                        {formatMGS(tx.amount)} MGS
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <BarChart3 className="mx-auto h-12 w-12 mb-3 opacity-50" />
                <p>Brak transakcji</p>
                <p className="text-sm">Twoje transakcje pojawią się tutaj</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* My Stores */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Moje sklepy</CardTitle>
            <Link href="/stores">
              <Button variant="ghost" size="sm" data-testid="link-all-stores">
                Zarządzaj
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {storesLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : stores && stores.length > 0 ? (
              <div className="space-y-3">
                {stores.slice(0, 4).map((store) => (
                  <div
                    key={store.id}
                    className={`p-3 rounded-lg ${store.isBlocked ? "bg-destructive/10 border border-destructive/30" : "bg-accent/30"}`}
                    data-testid={`store-${store.id}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="font-medium truncate">{store.name}</p>
                      {store.isBlocked ? (
                        <Badge variant="destructive" className="shrink-0">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Zablokowany
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="shrink-0">
                          {store.category}
                        </Badge>
                      )}
                    </div>
                    {store.isBlocked ? (
                      <p className="text-sm text-destructive font-mono line-through">
                        0,00 MGS/dzień
                      </p>
                    ) : (
                      <p className="text-sm text-chart-2 font-mono">
                        +{formatMGS(store.dailyIncome)} MGS/dzień
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Building className="mx-auto h-12 w-12 mb-3 opacity-50" />
                <p>Brak sklepów</p>
                <Link href="/stores">
                  <Button variant="outline" size="sm" className="mt-2" data-testid="button-buy-store">
                    <Plus className="mr-2 h-4 w-4" />
                    Kup sklep
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
